/**
 * اختبار شامل عبر HTTP حقيقي ضد خادم يعمل (افتراضيًا http://localhost:3000).
 * يشغّل: إعداد المدير ← الدخول ← رفع ملفات ← الشراء ← التأكيد اليدوي ← التحميل الآمن ← الحماية.
 *   node tests/e2e.mjs
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const cookies = new Map();
const results = [];

function cookieHeader() {
  return [...cookies.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
}
function storeCookies(res) {
  const set = res.headers.getSetCookie?.() ?? [];
  for (const c of set) {
    const [pair, ...attrs] = c.split(";");
    const [k, v] = pair.split("=");
    if (attrs.some((a) => /max-age=0/i.test(a)) || v === "") cookies.delete(k.trim());
    else cookies.set(k.trim(), v);
  }
}
async function req(path, init = {}) {
  const res = await fetch(BASE + path, { redirect: "manual", ...init, headers: { cookie: cookieHeader(), ...(init.headers || {}) } });
  storeCookies(res);
  return res;
}
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'");

/** استخراج النماذج وحقولها المخفية من HTML */
function forms(html) {
  const out = [];
  const re = /<form\b[^>]*>([\s\S]*?)<\/form>/g;
  let m;
  while ((m = re.exec(html))) {
    const body = m[1];
    const hidden = {};
    const names = new Set();
    const ire = /<(input|textarea|select)\b([^>]*)>/g;
    let im;
    while ((im = ire.exec(body))) {
      const attrs = im[2];
      const name = /name="([^"]*)"/.exec(attrs)?.[1];
      if (!name) continue;
      names.add(name);
      const type = /type="([^"]*)"/.exec(attrs)?.[1];
      const value = /value="([^"]*)"/.exec(attrs)?.[1];
      if (type === "hidden") hidden[decode(name)] = decode(value ?? "");
    }
    out.push({ hidden, names, html: body });
  }
  return out;
}
async function submitForm(path, pick, fields, opts = {}) {
  const page = await req(path);
  assert.equal(page.status, 200, `GET ${path} -> ${page.status}`);
  const html = await page.text();
  const f = forms(html).find(pick);
  assert.ok(f, `form not found on ${path}`);
  const fd = new FormData();
  for (const [k, v] of Object.entries(f.hidden)) fd.append(k, v);
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  const res = await req(path, { method: "POST", body: fd, headers: { origin: BASE, ...(opts.headers || {}) } });
  return res;
}
function step(name, fn) {
  return (async () => {
    try {
      await fn();
      results.push(["✓", name]);
    } catch (e) {
      results.push(["✗", `${name} — ${e.message.split("\n")[0].slice(0, 300)}`]);
    }
  })();
}

const adminEmail = `admin-${randomBytes(3).toString("hex")}@example.com`;
const adminPass = "Test-Pass-12345";
const buyerEmail = `buyer-${randomBytes(3).toString("hex")}@example.com`;
let productId, productSlug = "ai-video-kit", fileId, orderId, accessToken, downloadUrl, downloadToken, coverKey;
const fileBytes = Buffer.from(`hello-product-file-${randomBytes(8).toString("hex")}`);

await step("الصفحة الرئيسية تعمل بالعربية RTL", async () => {
  const r = await req("/");
  assert.equal(r.status, 200);
  const h = await r.text();
  assert.match(h, /<html lang="ar" dir="rtl"/);
  assert.match(h, /id="pricing"/);
  assert.match(h, /id="faq"/);
});

await step("حماية لوحة التحكم قبل الدخول", async () => {
  assert.equal((await req("/admin")).status, 307);
  assert.equal((await req("/api/admin/upload?productId=x&kind=file", { method: "POST", body: "x" })).status, 401);
});

await step("إعداد أول حساب مدير", async () => {
  const r = await submitForm("/admin/setup", (f) => f.names.has("password"), { name: "مدير الاختبار", email: adminEmail, password: adminPass });
  assert.equal(r.status, 303, `setup -> ${r.status}`);
  assert.ok(cookies.has("ds_admin"), "session cookie missing");
});

await step("صفحة الإعداد تُغلق بعد إنشاء المدير", async () => {
  const r = await req("/admin/setup");
  assert.equal(r.status, 307);
});

await step("لوحة التحكم تعمل بعد الدخول", async () => {
  const r = await req("/admin");
  assert.equal(r.status, 200);
  assert.match(await r.text(), /نظرة عامة/);
});

await step("تسجيل الخروج ثم الدخول بكلمة المرور", async () => {
  const out = await submitForm("/admin", (f) => f.html.includes("تسجيل الخروج"), {});
  assert.equal(out.status, 303);
  assert.ok(!cookies.has("ds_admin"));
  const bad = await submitForm("/admin/login", (f) => f.names.has("password"), { email: adminEmail, password: "wrong-password-1" });
  assert.equal(bad.status, 200, "wrong password should re-render");
  assert.match(await bad.text(), /غير صحيحة/);
  const ok = await submitForm("/admin/login", (f) => f.names.has("password"), { email: adminEmail, password: adminPass });
  assert.equal(ok.status, 303);
  assert.ok(cookies.has("ds_admin"));
});

await step("قائمة المنتجات تحتوي المنتج الأول", async () => {
  const r = await req("/admin/products");
  const h = await r.text();
  productId = /\/admin\/products\/([0-9a-f-]{36})/.exec(h)?.[1];
  assert.ok(productId, "product id not found");
});

await step("رفع ملف منتج خاص عبر API (بالبث)", async () => {
  const r = await req(`/api/admin/upload?productId=${productId}&kind=file&name=${encodeURIComponent("الحزمة.zip")}&type=application/zip`, {
    method: "POST",
    body: fileBytes,
    headers: { "sec-fetch-site": "same-origin", "content-type": "application/octet-stream" },
  });
  const txt = await r.text();
  assert.equal(r.status, 200, txt);
  const j = JSON.parse(txt);
  fileId = j.id;
  assert.equal(j.size, fileBytes.length);
});

await step("رفض رفع من أصل خارجي (CSRF)", async () => {
  const r = await req(`/api/admin/upload?productId=${productId}&kind=file&name=x.zip`, { method: "POST", body: "x", headers: { "sec-fetch-site": "cross-site" } });
  assert.equal(r.status, 403);
});

await step("رفع صورة غلاف عامة وعرضها عبر /media", async () => {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
  const r = await req(`/api/admin/upload?productId=${productId}&kind=cover&name=cover.png&type=image/png`, { method: "POST", body: png, headers: { "sec-fetch-site": "same-origin" } });
  const txt = await r.text();
  assert.equal(r.status, 200, txt);
  coverKey = JSON.parse(txt).key;
  const m = await req(`/media/${coverKey}`);
  assert.equal(m.status, 200);
  assert.equal(m.headers.get("content-type"), "image/png");
  const bad = await req(`/api/admin/upload?productId=${productId}&kind=cover&name=x.exe&type=application/x-msdownload`, { method: "POST", body: "x", headers: { "sec-fetch-site": "same-origin" } });
  assert.equal(bad.status, 400);
});

await step("ملفات المنتجات الخاصة لا تُقدَّم من /media", async () => {
  const r = await req(`/admin/products/${productId}`);
  const h = await r.text();
  assert.match(h, /الحزمة\.zip/);
  // المفتاح الخاص لا يظهر في الواجهة أصلًا؛ ونتأكد أن مجلد private غير قابل للوصول عبر /media
  const probe = await req(`/media/products/${productId}/x.zip`);
  assert.equal(probe.status, 404);
  const trav = await req(`/media/..%2F..%2Fpackage.json`);
  assert.ok([400, 404].includes(trav.status));
});

await step("بدء الشراء بدون بوابة دفع يسجّل طلبًا معلّقًا (لا نجاح وهمي)", async () => {
  const r = await submitForm(`/checkout/${productSlug}`, (f) => f.names.has("email") && f.names.has("agree"), { email: buyerEmail, agree: "on" });
  assert.equal(r.status, 303, `checkout -> ${r.status}`);
  const loc = r.headers.get("location");
  const m = /\/order\/([0-9a-f-]{36})\?t=([^&]+)/.exec(loc);
  assert.ok(m, `unexpected redirect ${loc}`);
  orderId = m[1];
  accessToken = decodeURIComponent(m[2]);
  const page = await req(`/order/${orderId}?t=${accessToken}`);
  const h = await page.text();
  assert.match(h, /سجّلنا طلبك/);
  assert.match(h, /لم يُخصم منك أي مبلغ/);
  assert.doesNotMatch(h, /تم تأكيد الدفع/);
});

await step("رفض الشراء بدون الموافقة على الشروط وببريد غير صالح", async () => {
  const r1 = await submitForm(`/checkout/${productSlug}`, (f) => f.names.has("email") && f.names.has("agree"), { email: buyerEmail });
  assert.equal(r1.status, 200);
  assert.match(await r1.text(), /يجب الموافقة/);
  const r2 = await submitForm(`/checkout/${productSlug}`, (f) => f.names.has("email") && f.names.has("agree"), { email: "not-an-email", agree: "on" });
  assert.equal(r2.status, 200);
  assert.match(await r2.text(), /بريدًا إلكترونيًا صحيحًا/);
});

await step("صفحة الطلب محمية برمز الوصول", async () => {
  assert.equal((await req(`/order/${orderId}?t=wrong`)).status, 404);
  assert.equal((await req(`/order/${orderId}`)).status, 404);
  const st = await req(`/api/orders/${orderId}/status?t=${accessToken}`);
  assert.deepEqual(await st.json(), { status: "pending" });
});

await step("لا يوجد رابط تحميل قبل الدفع", async () => {
  const r = await req(`/admin/orders/${orderId}`);
  const h = await r.text();
  assert.match(h, /لا يُنشأ رابط تحميل إلا بعد تأكيد الدفع/);
  const bogus = await req(`/download/${randomBytes(32).toString("base64url")}`);
  assert.match(await bogus.text(), /غير صالح/);
  assert.equal((await req(`/download/${randomBytes(32).toString("base64url")}/${fileId}`)).status, 403);
});

await step("التأكيد اليدوي يرفض ملاحظة قصيرة", async () => {
  const r = await submitForm(`/admin/orders/${orderId}`, (f) => f.names.has("note"), { note: "x" });
  assert.equal(r.status, 303);
  assert.match(decodeURIComponent(r.headers.get("location")), /ملاحظة/);
});

await step("تأكيد الدفع يدويًا ← الطلب مدفوع ورابط تحميل أُنشئ", async () => {
  const r = await submitForm(`/admin/orders/${orderId}`, (f) => f.names.has("note"), { note: "اختبار: استلمت تحويلًا مرجع TEST-123" });
  assert.equal(r.status, 303);
  const page = await req(`/admin/orders/${orderId}`);
  const h = await page.text();
  assert.match(h, /مدفوع/);
  downloadUrl = /(https?:\/\/[^<"\s]+\/download\/[A-Za-z0-9_-]+)/.exec(h)?.[1];
  assert.ok(downloadUrl, "download url not shown in admin");
  downloadToken = downloadUrl.split("/download/")[1];
  assert.match(h, /لم تُرسل \(البريد غير مفعّل\)/, "email should be logged as skipped");
  const st = await req(`/api/orders/${orderId}/status?t=${accessToken}`);
  assert.deepEqual(await st.json(), { status: "paid" });
});

await step("صفحة الطلب للمشتري تعرض النجاح والرابط", async () => {
  const page = await req(`/order/${orderId}?t=${accessToken}`);
  const h = await page.text();
  assert.match(h, /تم تأكيد الدفع/);
  assert.ok(h.includes(downloadToken), "download token not shown to buyer");
});

await step("التحميل الآمن يعمل ويعيد الملف الأصلي", async () => {
  const page = await req(`/download/${downloadToken}`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /الحزمة\.zip/);
  const f = await req(`/download/${downloadToken}/${fileId}`);
  assert.equal(f.status, 200);
  assert.match(f.headers.get("content-disposition") || "", /attachment/);
  const body = Buffer.from(await f.arrayBuffer());
  assert.ok(body.equals(fileBytes), "downloaded bytes differ");
  const r = await req(`/download/${downloadToken}/${fileId}`, { headers: { range: "bytes=0-4" } });
  assert.equal(r.status, 206);
  assert.equal((await r.text()).length, 5);
});

await step("إعادة الإرسال تُلغي الرابط القديم وتُنشئ جديدًا", async () => {
  const r = await submitForm(`/admin/orders/${orderId}`, (f) => f.hidden.orderId === orderId && !f.names.has("note") && !f.names.has("status"), {});
  assert.equal(r.status, 303);
  const old = await req(`/download/${downloadToken}`);
  assert.match(await old.text(), /أُلغي هذا الرابط/);
  assert.equal((await req(`/download/${downloadToken}/${fileId}`)).status, 403);
  const page = await req(`/admin/orders/${orderId}`);
  const h = await page.text();
  const newUrl = /(https?:\/\/[^<"\s]+\/download\/[A-Za-z0-9_-]+)/.exec(h)?.[1];
  assert.ok(newUrl && newUrl !== downloadUrl);
  downloadToken = newUrl.split("/download/")[1];
  assert.equal((await req(`/download/${downloadToken}/${fileId}`)).status, 200);
});

await step("الإحصائيات تعكس البيع الحقيقي", async () => {
  const h = await (await req("/admin")).text();
  assert.match(h, /\$10/);
});

await step("إضافة منتج ثانٍ من اللوحة يظهر في الموقع بلا تعديل كود", async () => {
  const r = await submitForm("/admin/products/new", (f) => f.names.has("name") && f.names.has("price"), {
    name: "منتج تجريبي ثانٍ",
    tagline: "وصف قصير",
    description: "وصف كامل",
    price: "19.5",
    status: "published",
    slug: "second-kit",
    sortOrder: "5",
    included: JSON.stringify([{ title: "عنصر", description: "", icon: "check" }]),
    requirements: JSON.stringify([{ title: "حساب Claude", description: "" }]),
  });
  assert.equal(r.status, 303, `create -> ${r.status} ${r.headers.get("location")}`);
  const home = await (await req("/")).text();
  assert.match(home, /منتج تجريبي ثانٍ/);
  assert.match(home, /\$19\.50/);
  const p = await req("/p/second-kit");
  assert.equal(p.status, 200);
  assert.equal((await req("/checkout/second-kit")).status, 200);
});

await step("إخفاء المنتج يزيله من الموقع ويمنع شراءه", async () => {
  const list = await (await req("/admin/products")).text();
  const ids = [...list.matchAll(/\/admin\/products\/([0-9a-f-]{36})/g)].map((m) => m[1]);
  const secondId = ids.find((i) => i !== productId);
  const page = await (await req(`/admin/products/${secondId}`)).text();
  const f = forms(page).find((x) => x.names.has("name") && x.names.has("price"));
  const fd = new FormData();
  for (const [k, v] of Object.entries(f.hidden)) fd.append(k, v);
  fd.set("name", "منتج تجريبي ثانٍ");
  fd.set("price", "19.50");
  fd.set("status", "draft");
  fd.set("slug", "second-kit");
  const r = await req(`/admin/products/${secondId}`, { method: "POST", body: fd, headers: { origin: BASE } });
  assert.equal(r.status, 303);
  assert.equal((await req("/p/second-kit")).status, 404);
  assert.equal((await req("/checkout/second-kit")).status, 404);
  const del = await submitForm(`/admin/products/${secondId}`, (x) => x.hidden.id === secondId && Object.keys(x.hidden).length <= 3 && !x.names.has("name"), {});
  assert.equal(del.status, 303);
  assert.doesNotMatch(await (await req("/admin/products")).text(), /منتج تجريبي ثانٍ/);
});

await step("تغيير اسم المشروع من الإعدادات ينعكس على الموقع", async () => {
  const r = await submitForm("/admin/settings", (f) => f.names.has("supportEmail"), { name: "متجر الاختبار", supportEmail: "support@example.com", downloadTtlHours: "168", downloadMaxUses: "20" });
  assert.equal(r.status, 303);
  const home = await (await req("/")).text();
  assert.match(home, /متجر الاختبار/);
  assert.match(home, /support@example\.com/);
});

await step("تعديل محتوى الصفحة (الأسئلة الشائعة)", async () => {
  const r = await submitForm("/admin/content", (f) => f.hidden.section === "faq", { title: "أسئلة", items: JSON.stringify([{ q: "سؤال اختبار؟", a: "جواب اختبار." }]) });
  assert.equal(r.status, 303);
  assert.match(await (await req("/")).text(), /سؤال اختبار؟/);
});

await step("Webhook: مزوّد غير مهيأ أو غير معروف يُرفض", async () => {
  assert.equal((await req("/api/webhooks/stripe", { method: "POST", body: "{}" })).status, 503);
  assert.equal((await req("/api/webhooks/none", { method: "POST", body: "{}" })).status, 404);
  assert.equal((await req("/api/webhooks/whatever", { method: "POST", body: "{}" })).status, 404);
});

await step("الصفحات القانونية والتواصل و404", async () => {
  for (const p of ["/privacy", "/terms", "/refund", "/contact"]) assert.equal((await req(p)).status, 200, p);
  assert.equal((await req("/p/does-not-exist")).status, 404);
});

console.log("\n=== نتائج الاختبار ===");
for (const [s, n] of results) console.log(s, n);
const failed = results.filter(([s]) => s === "✗").length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
