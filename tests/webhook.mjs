/**
 * اختبار مسار البوابة: إشعارات Stripe موقّعة فعليًا (HMAC) ضد خادم يعمل بـ PAYMENT_PROVIDER=stripe.
 *   PAYMENT_PROVIDER=stripe STRIPE_SECRET_KEY=sk_test_x STRIPE_WEBHOOK_SECRET=whsec_test \
 *   DATABASE_URL=file:./data/test-webhook.db npm start   ← ثم:
 *   DATABASE_URL=file:./data/test-webhook.db STRIPE_WEBHOOK_SECRET=whsec_test node tests/webhook.mjs
 */
import assert from "node:assert/strict";
import { createHmac, randomUUID, createHash } from "node:crypto";
import { createClient } from "@libsql/client";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const SECRET = process.env.STRIPE_WEBHOOK_SECRET || "whsec_test";
const db = createClient({ url: process.env.DATABASE_URL || "file:./data/test-webhook.db" });
const results = [];
const step = async (name, fn) => {
  try {
    await fn();
    results.push(["✓", name]);
  } catch (e) {
    results.push(["✗", `${name} — ${String(e.message).split("\n")[0].slice(0, 300)}`]);
  }
};

function sign(body, secret = SECRET, t = Math.floor(Date.now() / 1000)) {
  const sig = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return `t=${t},v1=${sig}`;
}
async function post(body, header) {
  const r = await fetch(`${BASE}/api/webhooks/stripe`, { method: "POST", body, headers: { "content-type": "application/json", ...(header ? { "stripe-signature": header } : {}) } });
  return { status: r.status, text: await r.text() };
}
const event = (type, object, id = `evt_${randomUUID().slice(0, 8)}`) => JSON.stringify({ id, type, data: { object } });

async function seedOrder({ checkoutId, amount = 1000 }) {
  const product = (await db.execute("select id, name from products limit 1")).rows[0];
  assert.ok(product, "no product in db");
  const email = `wh-${randomUUID().slice(0, 6)}@example.com`;
  const customerId = randomUUID();
  await db.execute({ sql: "insert into customers (id, email, created_at) values (?, ?, ?)", args: [customerId, email, Date.now()] });
  const orderId = randomUUID();
  const now = Date.now();
  await db.execute({
    sql: `insert into orders (id, order_number, product_id, customer_id, email, product_name_snapshot, amount_cents, currency, status, payment_provider, provider_checkout_id, access_token_hash, created_at, updated_at)
          values (?, ?, ?, ?, ?, ?, ?, 'USD', 'pending', 'stripe', ?, ?, ?, ?)`,
    args: [orderId, `ORD-WH-${orderId.slice(0, 4).toUpperCase()}`, product.id, customerId, email, product.name, amount, checkoutId, createHash("sha256").update("x").digest("hex"), now, now],
  });
  return orderId;
}
const orderStatus = async (id) => (await db.execute({ sql: "select status, provider_payment_id from orders where id = ?", args: [id] })).rows[0];

const cs1 = `cs_test_${randomUUID().slice(0, 8)}`;
const pi1 = `pi_${randomUUID().slice(0, 8)}`;
let order1;

await step("إشعار بلا توقيع يُرفض 400", async () => {
  const r = await post(event("checkout.session.completed", { id: cs1, payment_status: "paid" }));
  assert.equal(r.status, 400);
});

await step("إشعار بتوقيع خاطئ يُرفض 400", async () => {
  const body = event("checkout.session.completed", { id: cs1, payment_status: "paid" });
  const r = await post(body, sign(body, "whsec_wrong"));
  assert.equal(r.status, 400);
});

await step("توقيع صحيح لكن قديم (أكثر من 5 دقائق) يُرفض", async () => {
  const body = event("checkout.session.completed", { id: cs1, payment_status: "paid" });
  const r = await post(body, sign(body, SECRET, Math.floor(Date.now() / 1000) - 3600));
  assert.equal(r.status, 400);
});

await step("دفع مؤكَّد موقّع ← الطلب مدفوع ورابط تحميل أُنشئ", async () => {
  order1 = await seedOrder({ checkoutId: cs1 });
  const body = event("checkout.session.completed", { id: cs1, payment_status: "paid", payment_intent: pi1, amount_total: 1000, currency: "usd" }, "evt_paid_1_" + cs1);
  const r = await post(body, sign(body));
  assert.equal(r.status, 200, r.text);
  assert.equal(r.text, "paid");
  const o = await orderStatus(order1);
  assert.equal(o.status, "paid");
  assert.equal(o.provider_payment_id, pi1);
  const links = (await db.execute({ sql: "select count(*) n from download_links where order_id = ? and revoked_at is null", args: [order1] })).rows[0].n;
  assert.equal(Number(links), 1);
  const mail = (await db.execute({ sql: "select status from email_log where order_id = ?", args: [order1] })).rows[0];
  assert.equal(mail.status, "skipped"); // البريد غير مفعّل في بيئة الاختبار
});

await step("الإشعار المكرر لا يُنشئ رابطًا ثانيًا (idempotent)", async () => {
  const body = event("checkout.session.completed", { id: cs1, payment_status: "paid", payment_intent: pi1, amount_total: 1000, currency: "usd" }, "evt_paid_1_" + cs1);
  const r = await post(body, sign(body));
  assert.equal(r.status, 200);
  assert.equal(r.text, "duplicate");
  const links = (await db.execute({ sql: "select count(*) n from download_links where order_id = ?", args: [order1] })).rows[0].n;
  assert.equal(Number(links), 1);
});

await step("إشعار بمبلغ مختلف عن الطلب يُرفض ولا يُعلَّم الطلب مدفوعًا", async () => {
  const cs = `cs_test_${randomUUID().slice(0, 8)}`;
  const id = await seedOrder({ checkoutId: cs });
  const body = event("checkout.session.completed", { id: cs, payment_status: "paid", payment_intent: "pi_x", amount_total: 500, currency: "usd" });
  const r = await post(body, sign(body));
  assert.equal(r.status, 500);
  assert.equal((await orderStatus(id)).status, "pending");
});

await step("جلسة منتهية ← الطلب فاشل", async () => {
  const cs = `cs_test_${randomUUID().slice(0, 8)}`;
  const id = await seedOrder({ checkoutId: cs });
  const body = event("checkout.session.expired", { id: cs });
  const r = await post(body, sign(body));
  assert.equal(r.status, 200);
  assert.equal((await orderStatus(id)).status, "failed");
});

await step("استرداد من البوابة ← الطلب مسترد وروابطه ملغاة", async () => {
  const body = event("charge.refunded", { id: "ch_1", payment_intent: pi1 });
  const r = await post(body, sign(body));
  assert.equal(r.status, 200);
  assert.equal(r.text, "refunded");
  assert.equal((await orderStatus(order1)).status, "refunded");
  const active = (await db.execute({ sql: "select count(*) n from download_links where order_id = ? and revoked_at is null", args: [order1] })).rows[0].n;
  assert.equal(Number(active), 0);
});

await step("إشعار لجلسة لا يقابلها طلب ← 500 (تعيد البوابة المحاولة) ويُسجَّل الخطأ", async () => {
  const body = event("checkout.session.completed", { id: "cs_unknown", payment_status: "paid", amount_total: 1000, currency: "usd" }, "evt_unknown");
  const r = await post(body, sign(body));
  assert.equal(r.status, 500);
  const row = (await db.execute("select status, error from webhook_events where event_id = 'evt_unknown'")).rows[0];
  assert.equal(row.status, "error");
});

await step("صفحة الشراء مع بوابة مهيّأة تعرض زر الدفع الحقيقي", async () => {
  const h = await (await fetch(`${BASE}/checkout/ai-video-kit`)).text();
  assert.match(h, /متابعة الدفع/);
  assert.doesNotMatch(h, /الدفع الإلكتروني غير متاح/);
});

console.log("\n=== اختبار مسار البوابة (Stripe webhook) ===");
for (const [s, n] of results) console.log(s, n);
const failed = results.filter(([s]) => s === "✗").length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
