import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { downloadLinks, orders, payments, productFiles, products } from "@/db/schema";
import { buildDeliveryEmail, sendEmail } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import type { PaymentEvent } from "@/lib/payments";
import { getAppUrl, randomToken, sha256Hex } from "@/lib/utils";

const DOWNLOAD_TTL_DAYS = Number(process.env.DOWNLOAD_LINK_TTL_DAYS ?? 7) || 7;
const DOWNLOAD_MAX_PER_LINK = Number(process.env.DOWNLOAD_MAX_PER_LINK ?? 20) || 20;

export type DeliveryStatus = "sent" | "failed" | "not_configured";

export interface DeliveryResult {
  status: DeliveryStatus;
  /** رابط التحميل الخام - يُعرض للمدير فقط عند تعذر الإرسال التلقائي للنسخ اليدوي */
  downloadUrl: string | null;
  error: string | null;
}

/** إنشاء طلب جديد بحالة "معلّق" قبل التوجه لبوابة الدفع */
export async function createPendingOrder(input: {
  productId: string;
  productTitle: string;
  buyerEmail: string;
  amountCents: number;
  currency: string;
}): Promise<string> {
  const [row] = await db
    .insert(orders)
    .values({
      productId: input.productId,
      productTitle: input.productTitle,
      buyerEmail: input.buyerEmail.toLowerCase(),
      amountCents: input.amountCents,
      currency: input.currency,
      status: "pending",
    })
    .returning({ id: orders.id });
  return row.id;
}

/** إصدار رابط تحميل جديد وإلغاء الروابط السابقة لنفس الطلب */
export async function issueDownloadLink(orderId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + DOWNLOAD_TTL_DAYS * 24 * 60 * 60 * 1000);
  await db.transaction(async (tx) => {
    await tx
      .update(downloadLinks)
      .set({ revokedAt: new Date() })
      .where(and(eq(downloadLinks.orderId, orderId), isNull(downloadLinks.revokedAt)));
    await tx.insert(downloadLinks).values({
      orderId,
      tokenHash: sha256Hex(token),
      expiresAt,
      maxDownloads: DOWNLOAD_MAX_PER_LINK,
    });
  });
  return { token, expiresAt };
}

/**
 * تسليم الطلب: إصدار رابط جديد وإرسال البريد.
 * لا يتم الإرسال إلا إذا كان الطلب مدفوعاً (تحقق مزدوج).
 */
export async function deliverOrder(orderId: string): Promise<DeliveryResult> {
  const [order] = await db
    .select({
      id: orders.id,
      status: orders.status,
      buyerEmail: orders.buyerEmail,
      productId: orders.productId,
      productTitle: orders.productTitle,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order) return { status: "failed", downloadUrl: null, error: "الطلب غير موجود" };
  if (order.status !== "paid") {
    return { status: "failed", downloadUrl: null, error: "لا يمكن التسليم قبل تأكيد الدفع" };
  }

  const files = await db
    .select({ id: productFiles.id })
    .from(productFiles)
    .where(eq(productFiles.productId, order.productId));
  if (files.length === 0) {
    const error = "لا توجد ملفات مرفوعة لهذا المنتج بعد";
    await db
      .update(orders)
      .set({ deliveryStatus: "failed", deliveryError: error, updatedAt: new Date() })
      .where(eq(orders.id, orderId));
    return { status: "failed", downloadUrl: null, error };
  }

  const { token, expiresAt } = await issueDownloadLink(orderId);
  const downloadUrl = `${getAppUrl()}/download/${token}`;
  const settings = await getSettings();
  const email = buildDeliveryEmail({
    projectName: settings["brand.name"],
    productTitle: order.productTitle,
    downloadUrl,
    expiresAt,
    supportEmail: settings["brand.supportEmail"],
  });

  const result = await sendEmail({ to: order.buyerEmail, ...email });
  if (result.ok) {
    await db
      .update(orders)
      .set({ deliveryStatus: "sent", deliveredAt: new Date(), deliveryError: null, updatedAt: new Date() })
      .where(eq(orders.id, orderId));
    return { status: "sent", downloadUrl, error: null };
  }

  const status: DeliveryStatus = result.reason === "not_configured" ? "not_configured" : "failed";
  await db
    .update(orders)
    .set({ deliveryStatus: status, deliveryError: result.error, updatedAt: new Date() })
    .where(eq(orders.id, orderId));
  return { status, downloadUrl, error: result.error };
}

export type ApplyEventResult =
  | { handled: false; reason: string }
  | { handled: true; orderStatus: "pending" | "paid" | "failed"; note?: string };

/**
 * تطبيق حدث دفع موثّق على الطلب. المصدر الوحيد للحقيقة هو هذا الحدث الموقّع من المزود.
 * عند نجاح الدفع يتم تسجيل الحالة ثم التسليم التلقائي.
 */
export async function applyPaymentEvent(providerId: string, event: PaymentEvent): Promise<ApplyEventResult> {
  const [payment] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.provider, providerId), eq(payments.providerSessionId, event.providerSessionId)))
    .limit(1);
  if (!payment) return { handled: false, reason: "unknown_session" };

  const [order] = await db.select().from(orders).where(eq(orders.id, payment.orderId)).limit(1);
  if (!order) return { handled: false, reason: "unknown_order" };

  if (event.status === "pending") {
    await db
      .update(payments)
      .set({ providerEventId: event.providerEventId, rawEvent: event.raw as object, updatedAt: new Date() })
      .where(eq(payments.id, payment.id));
    return { handled: true, orderStatus: order.status };
  }

  if (event.status === "failed") {
    await db.transaction(async (tx) => {
      await tx
        .update(payments)
        .set({
          status: "failed",
          providerEventId: event.providerEventId,
          rawEvent: event.raw as object,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, payment.id));
      if (order.status === "pending") {
        await tx.update(orders).set({ status: "failed", updatedAt: new Date() }).where(eq(orders.id, order.id));
      }
    });
    return { handled: true, orderStatus: order.status === "paid" ? "paid" : "failed" };
  }

  // paid: تحقق من المبلغ والعملة قبل اعتماد الطلب
  const amountMatches = event.amountCents === order.amountCents && event.currency === order.currency;
  if (!amountMatches) {
    await db.transaction(async (tx) => {
      await tx
        .update(payments)
        .set({
          status: "failed",
          providerEventId: event.providerEventId,
          rawEvent: event.raw as object,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, payment.id));
      await tx
        .update(orders)
        .set({ status: "failed", deliveryError: "عدم تطابق المبلغ المدفوع مع سعر الطلب", updatedAt: new Date() })
        .where(and(eq(orders.id, order.id), sql`${orders.status} <> 'paid'`));
    });
    return { handled: true, orderStatus: "failed", note: "amount_mismatch" };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(payments)
      .set({
        status: "succeeded",
        providerEventId: event.providerEventId,
        rawEvent: event.raw as object,
        updatedAt: new Date(),
      })
      .where(eq(payments.id, payment.id));
    await tx
      .update(orders)
      .set({ status: "paid", paidAt: order.paidAt ?? new Date(), updatedAt: new Date() })
      .where(eq(orders.id, order.id));
  });

  const [fresh] = await db
    .select({ deliveryStatus: orders.deliveryStatus })
    .from(orders)
    .where(eq(orders.id, order.id))
    .limit(1);
  if (fresh && fresh.deliveryStatus !== "sent") {
    await deliverOrder(order.id);
  }
  return { handled: true, orderStatus: "paid" };
}
