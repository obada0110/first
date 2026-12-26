import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "../db";
import { newId } from "../utils";
import { getPaymentProvider } from "./index";
import { findOrderByCheckoutId, findOrderByPaymentId, markOrderPaid, markOrderStatus } from "../orders";

/**
 * معالجة إشعار من بوابة الدفع:
 * التحقق من التوقيع ← منع التكرار ← تحديث الطلب ← التسليم.
 */
export async function processWebhook(providerId: string, rawBody: string, headers: Headers) {
  const provider = getPaymentProvider(providerId);
  if (provider.id !== providerId || provider.id === "none") return { status: 404, body: "unknown provider" };
  if (!provider.isConfigured()) return { status: 503, body: "provider not configured" };

  const outcome = await provider.parseWebhook({ rawBody, headers }); // يرمي خطأ إذا كان التوقيع غير صالح
  const d = await db();

  const existing = await d
    .select()
    .from(schema.webhookEvents)
    .where(and(eq(schema.webhookEvents.provider, provider.id), eq(schema.webhookEvents.eventId, outcome.eventId)))
    .get();
  if (existing?.processedAt && existing.status === "processed") return { status: 200, body: "duplicate" };
  const eventRowId = existing?.id ?? newId();
  if (!existing) {
    await d.insert(schema.webhookEvents).values({ id: eventRowId, provider: provider.id, eventId: outcome.eventId, eventType: outcome.eventType });
  }

  try {
    let result = "ignored";
    if (outcome.kind === "paid") {
      const order = outcome.providerCheckoutId ? await findOrderByCheckoutId(provider.id, outcome.providerCheckoutId) : null;
      if (!order) throw new Error(`لا يوجد طلب مطابق لجلسة الدفع ${outcome.providerCheckoutId}`);
      await markOrderPaid(order.id, {
        type: "webhook",
        provider: provider.id,
        providerPaymentId: outcome.providerPaymentId,
        amountCents: outcome.amountCents,
        currency: outcome.currency,
        raw: outcome.raw,
      });
      result = "paid";
    } else if (outcome.kind === "failed") {
      const order = outcome.providerCheckoutId ? await findOrderByCheckoutId(provider.id, outcome.providerCheckoutId) : null;
      if (order && order.status === "pending") {
        await markOrderStatus(order.id, "failed", `فشل/انتهاء جلسة الدفع (${outcome.eventType})`);
        result = "failed";
      }
    } else if (outcome.kind === "refunded") {
      const order = outcome.providerPaymentId ? await findOrderByPaymentId(provider.id, outcome.providerPaymentId) : null;
      if (order && order.status === "paid") {
        await markOrderStatus(order.id, "refunded", `استرداد من البوابة (${outcome.eventType})`);
        result = "refunded";
      }
    }
    await d.update(schema.webhookEvents).set({ processedAt: new Date(), status: "processed", error: null }).where(eq(schema.webhookEvents.id, eventRowId));
    return { status: 200, body: result };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await d.update(schema.webhookEvents).set({ processedAt: new Date(), status: "error", error: msg }).where(eq(schema.webhookEvents.id, eventRowId));
    // 500 يجعل البوابة تعيد المحاولة لاحقًا
    return { status: 500, body: msg };
  }
}
