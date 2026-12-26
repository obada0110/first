import "server-only";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { db, schema } from "./db";
import type { Order, OrderStatus } from "./db/schema";
import { env } from "./env";
import { resolveAppUrl } from "./app-url";
import { getSetting } from "./settings";
import { getProductById } from "./products";
import { decryptSecret, encryptSecret, newId, newOrderNumber, randomToken, sha256 } from "./utils";
import { sendEmail } from "./email";
import { purchaseEmail } from "./email/templates";

/* ---------- إنشاء الطلب ---------- */
export async function createOrder(args: { productId: string; email: string; provider: string }) {
  const d = await db();
  const product = await getProductById(args.productId);
  if (!product || product.status !== "published") throw new Error("المنتج غير متاح");
  const email = args.email.trim().toLowerCase();

  let customer = await d.select().from(schema.customers).where(eq(schema.customers.email, email)).get();
  if (!customer) {
    const id = newId();
    await d.insert(schema.customers).values({ id, email });
    customer = (await d.select().from(schema.customers).where(eq(schema.customers.id, id)).get())!;
  }

  const id = newId();
  const accessToken = randomToken(24);
  let orderNumber = newOrderNumber();
  for (let i = 0; i < 5; i++) {
    const exists = await d.select({ id: schema.orders.id }).from(schema.orders).where(eq(schema.orders.orderNumber, orderNumber)).get();
    if (!exists) break;
    orderNumber = newOrderNumber();
  }
  await d.insert(schema.orders).values({
    id,
    orderNumber,
    productId: product.id,
    customerId: customer.id,
    email,
    productNameSnapshot: product.name,
    amountCents: product.priceCents,
    currency: product.currency,
    status: "pending",
    paymentProvider: args.provider,
    accessTokenHash: sha256(accessToken),
  });
  const order = (await d.select().from(schema.orders).where(eq(schema.orders.id, id)).get())!;
  return { order, accessToken };
}

export async function setOrderCheckout(orderId: string, providerCheckoutId: string) {
  const d = await db();
  await d.update(schema.orders).set({ providerCheckoutId, updatedAt: new Date() }).where(eq(schema.orders.id, orderId));
}

/* ---------- الاستعلام ---------- */
export async function getOrder(id: string) {
  const d = await db();
  return d.select().from(schema.orders).where(eq(schema.orders.id, id)).get() ?? null;
}

export async function getOrderByAccessToken(id: string, token: string | null | undefined) {
  if (!token) return null;
  const d = await db();
  const o = await d
    .select()
    .from(schema.orders)
    .where(and(eq(schema.orders.id, id), eq(schema.orders.accessTokenHash, sha256(token))))
    .get();
  return o ?? null;
}

export async function findOrderByCheckoutId(provider: string, checkoutId: string) {
  const d = await db();
  return (
    (await d
      .select()
      .from(schema.orders)
      .where(and(eq(schema.orders.paymentProvider, provider), eq(schema.orders.providerCheckoutId, checkoutId)))
      .get()) ?? null
  );
}

export async function findOrderByPaymentId(provider: string, paymentId: string) {
  const d = await db();
  return (
    (await d
      .select()
      .from(schema.orders)
      .where(and(eq(schema.orders.paymentProvider, provider), eq(schema.orders.providerPaymentId, paymentId)))
      .get()) ?? null
  );
}

export async function listOrders(opts: { status?: OrderStatus | "all"; q?: string; limit?: number } = {}) {
  const d = await db();
  const conds = [];
  if (opts.status && opts.status !== "all") conds.push(eq(schema.orders.status, opts.status));
  if (opts.q) {
    const q = `%${opts.q.trim().toLowerCase()}%`;
    conds.push(sql`(lower(${schema.orders.email}) like ${q} or lower(${schema.orders.orderNumber}) like ${q})`);
  }
  return d
    .select()
    .from(schema.orders)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(schema.orders.createdAt))
    .limit(opts.limit ?? 200);
}

export async function orderDetails(id: string) {
  const d = await db();
  const order = await getOrder(id);
  if (!order) return null;
  const [paymentsRows, links, emails, product] = await Promise.all([
    d.select().from(schema.payments).where(eq(schema.payments.orderId, id)).orderBy(desc(schema.payments.createdAt)),
    d.select().from(schema.downloadLinks).where(eq(schema.downloadLinks.orderId, id)).orderBy(desc(schema.downloadLinks.createdAt)),
    d.select().from(schema.emailLog).where(eq(schema.emailLog.orderId, id)).orderBy(desc(schema.emailLog.createdAt)),
    getProductById(order.productId),
  ]);
  return { order, payments: paymentsRows, links, emails, product };
}

/* ---------- الإحصائيات (من قاعدة البيانات مباشرة) ---------- */
export async function getStats() {
  const d = await db();
  const row = await d
    .select({
      orders: sql<number>`count(*)`,
      paid: sql<number>`sum(case when status = 'paid' then 1 else 0 end)`,
      pending: sql<number>`sum(case when status = 'pending' then 1 else 0 end)`,
      failed: sql<number>`sum(case when status in ('failed','cancelled') then 1 else 0 end)`,
      refunded: sql<number>`sum(case when status = 'refunded' then 1 else 0 end)`,
      revenueCents: sql<number>`coalesce(sum(case when status = 'paid' then amount_cents else 0 end), 0)`,
      refundedCents: sql<number>`coalesce(sum(case when status = 'refunded' then amount_cents else 0 end), 0)`,
    })
    .from(schema.orders)
    .get();
  const productsRow = await d
    .select({ total: sql<number>`count(*)`, published: sql<number>`sum(case when status = 'published' then 1 else 0 end)` })
    .from(schema.products)
    .get();
  const customersRow = await d.select({ n: sql<number>`count(*)` }).from(schema.customers).get();
  const recent = await d.select().from(schema.orders).orderBy(desc(schema.orders.createdAt)).limit(8);
  return {
    orders: row?.orders ?? 0,
    paid: row?.paid ?? 0,
    pending: row?.pending ?? 0,
    failed: row?.failed ?? 0,
    refunded: row?.refunded ?? 0,
    revenueCents: row?.revenueCents ?? 0,
    refundedCents: row?.refundedCents ?? 0,
    products: productsRow?.total ?? 0,
    publishedProducts: productsRow?.published ?? 0,
    customers: customersRow?.n ?? 0,
    recent,
  };
}

/* ---------- تأكيد الدفع والتسليم ---------- */
export type PaidSource =
  | { type: "webhook"; provider: string; providerPaymentId: string | null; amountCents: number | null; currency: string | null; raw: unknown }
  | { type: "manual"; adminId: string; note: string };

/**
 * تعليم الطلب مدفوعًا ثم التسليم (رابط تحميل + بريد). آمن ضد التكرار:
 * إن كان الطلب مدفوعًا من قبل لا يُنشأ رابط جديد ولا يُرسل بريد آخر.
 */
export async function markOrderPaid(orderId: string, source: PaidSource) {
  const d = await db();
  const order = await getOrder(orderId);
  if (!order) throw new Error("الطلب غير موجود");
  if (order.status === "paid") return { alreadyPaid: true as const, order };
  if (order.status === "refunded") throw new Error("الطلب مسترد ولا يمكن تعليمه مدفوعًا");

  if (source.type === "webhook") {
    if (source.amountCents != null && source.amountCents !== order.amountCents) throw new Error(`المبلغ المدفوع (${source.amountCents}) لا يطابق مبلغ الطلب (${order.amountCents})`);
    if (source.currency && source.currency.toUpperCase() !== order.currency.toUpperCase()) throw new Error("عملة الدفع لا تطابق عملة الطلب");
  }

  const paidAt = new Date();
  await d
    .update(schema.orders)
    .set({
      status: "paid",
      paidAt,
      updatedAt: paidAt,
      providerPaymentId: source.type === "webhook" ? source.providerPaymentId : order.providerPaymentId,
      paymentProvider: source.type === "manual" ? "manual" : order.paymentProvider,
      notes: source.type === "manual" ? [order.notes, `تأكيد يدوي: ${source.note}`].filter(Boolean).join("\n") : order.notes,
    })
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.status, order.status)));

  await d.insert(schema.payments).values({
    id: newId(),
    orderId,
    provider: source.type === "manual" ? "manual" : source.provider,
    providerRef: source.type === "webhook" ? source.providerPaymentId : null,
    status: "succeeded",
    amountCents: order.amountCents,
    currency: order.currency,
    payloadJson: JSON.stringify(source.type === "manual" ? { note: source.note } : source.raw).slice(0, 20000),
    confirmedByAdminId: source.type === "manual" ? source.adminId : null,
  });

  const delivered = await deliverOrder(orderId);
  return { alreadyPaid: false as const, order: (await getOrder(orderId))!, ...delivered };
}

export async function markOrderStatus(orderId: string, status: Extract<OrderStatus, "failed" | "cancelled" | "refunded">, note?: string) {
  const d = await db();
  const order = await getOrder(orderId);
  if (!order) throw new Error("الطلب غير موجود");
  if (order.status === "paid" && status !== "refunded") throw new Error("طلب مدفوع لا يمكن تعليمه فاشلًا");
  await d
    .update(schema.orders)
    .set({ status, updatedAt: new Date(), notes: note ? [order.notes, note].filter(Boolean).join("\n") : order.notes })
    .where(eq(schema.orders.id, orderId));
  if (status === "refunded") {
    await d.update(schema.downloadLinks).set({ revokedAt: new Date() }).where(and(eq(schema.downloadLinks.orderId, orderId), isNull(schema.downloadLinks.revokedAt)));
  }
}

/** إنشاء رابط تحميل جديد (يُلغي الروابط السابقة) وإرسال بريد التأكيد */
export async function deliverOrder(orderId: string) {
  const d = await db();
  const order = await getOrder(orderId);
  if (!order || order.status !== "paid") throw new Error("لا يمكن التسليم قبل تأكيد الدفع");
  const site = await getSetting("site");

  await d
    .update(schema.downloadLinks)
    .set({ revokedAt: new Date() })
    .where(and(eq(schema.downloadLinks.orderId, orderId), isNull(schema.downloadLinks.revokedAt)));

  const token = randomToken(32);
  const linkId = newId();
  const expiresAt = new Date(Date.now() + (site.downloadTtlHours || env.downloadTtlHours) * 3600_000);
  const maxUses = site.downloadMaxUses || env.downloadMaxUses;
  await d.insert(schema.downloadLinks).values({
    id: linkId,
    orderId,
    tokenHash: sha256(token),
    tokenEnc: encryptSecret(token, env.authSecret),
    expiresAt,
    maxUses,
  });

  const appUrl = await resolveAppUrl();
  const downloadUrl = `${appUrl}/download/${token}`;
  const orderUrl = `${appUrl}/order/${order.id}`;
  const msg = purchaseEmail({
    siteName: site.name,
    supportEmail: site.supportEmail,
    productName: order.productNameSnapshot,
    orderNumber: order.orderNumber,
    amountCents: order.amountCents,
    paidAt: order.paidAt ?? new Date(),
    downloadUrl,
    orderUrl,
    expiresAt,
    maxUses,
  });
  const emailResult = await sendEmail({ to: order.email, ...msg }, { template: "purchase", orderId });
  return { downloadToken: token, downloadUrl, emailResult };
}

/** أحدث رابط تحميل صالح للطلب مع الرابط الكامل (فكّ تشفير الرمز) */
export async function activeDownloadLink(orderId: string) {
  const d = await db();
  const link = await d
    .select()
    .from(schema.downloadLinks)
    .where(and(eq(schema.downloadLinks.orderId, orderId), isNull(schema.downloadLinks.revokedAt), gt(schema.downloadLinks.expiresAt, new Date())))
    .orderBy(desc(schema.downloadLinks.createdAt))
    .get();
  if (!link) return null;
  const token = decryptSecret(link.tokenEnc, env.authSecret);
  const appUrl = await resolveAppUrl();
  return { link, url: token ? `${appUrl}/download/${token}` : null, remaining: Math.max(0, link.maxUses - link.useCount) };
}

/* ---------- التحقق من رابط التحميل ---------- */
export async function resolveDownloadToken(token: string) {
  const d = await db();
  const link = await d.select().from(schema.downloadLinks).where(eq(schema.downloadLinks.tokenHash, sha256(token))).get();
  if (!link) return { ok: false as const, reason: "invalid" as const };
  if (link.revokedAt) return { ok: false as const, reason: "revoked" as const };
  if (link.expiresAt.getTime() < Date.now()) return { ok: false as const, reason: "expired" as const };
  if (link.useCount >= link.maxUses) return { ok: false as const, reason: "exhausted" as const };
  const order = await getOrder(link.orderId);
  if (!order || order.status !== "paid") return { ok: false as const, reason: "unpaid" as const };
  return { ok: true as const, link, order };
}

export async function recordDownload(linkId: string, fileId: string, ip: string | null, userAgent: string | null) {
  const d = await db();
  await d
    .update(schema.downloadLinks)
    .set({ useCount: sql`${schema.downloadLinks.useCount} + 1`, lastUsedAt: new Date() })
    .where(eq(schema.downloadLinks.id, linkId));
  await d.insert(schema.downloadEvents).values({ id: newId(), linkId, fileId, ip, userAgent: userAgent?.slice(0, 255) ?? null });
}

export type { Order };
