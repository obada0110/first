import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../../env";
import type { PaymentProvider, WebhookOutcome } from "../types";

/**
 * تنفيذ مرجعي لـ Stripe Checkout عبر REST API مباشرة (بدون SDK).
 * ⚠️ لم يُختبر بمفاتيح حقيقية في هذا المشروع. فعّله فقط بعد:
 *   - التأكد من أن Stripe يدعم بلد حسابك البنكي.
 *   - ضبط STRIPE_SECRET_KEY و STRIPE_WEBHOOK_SECRET.
 *   - إضافة Webhook في لوحة Stripe يشير إلى  <APP_URL>/api/webhooks/stripe  بالحدث checkout.session.completed
 *     (و charge.refunded اختياريًا).
 */
const API = "https://api.stripe.com/v1";

async function stripeFetch(path: string, body: URLSearchParams) {
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.stripe.secretKey}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) throw new Error(`Stripe: ${(json.error as { message?: string })?.message ?? res.statusText}`);
  return json;
}

/** التحقق من توقيع Stripe (v1): HMAC-SHA256 على "timestamp.rawBody" */
export function verifyStripeSignature(rawBody: string, header: string | null, secret: string, toleranceSec = 300, nowSec = Math.floor(Date.now() / 1000)) {
  if (!header) return false;
  const parts = Object.fromEntries(
    header.split(",").map((kv) => {
      const [k, ...v] = kv.split("=");
      return [k.trim(), v.join("=")];
    }),
  ) as Record<string, string>;
  const t = Number(parts.t);
  const v1 = parts.v1;
  if (!t || !v1) return false;
  if (Math.abs(nowSec - t) > toleranceSec) return false;
  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const stripeProvider: PaymentProvider = {
  id: "stripe",
  displayName: "Stripe Checkout",
  isConfigured: () => Boolean(env.stripe.secretKey && env.stripe.webhookSecret),
  setupNotes: () => [
    "اضبط STRIPE_SECRET_KEY و STRIPE_WEBHOOK_SECRET في ملف البيئة.",
    "أضف Webhook في لوحة Stripe إلى: <APP_URL>/api/webhooks/stripe مع الأحداث checkout.session.completed و checkout.session.expired و charge.refunded.",
    "تأكد أن Stripe يدعم بلد حسابك البنكي قبل الاعتماد عليه.",
  ],
  async createCheckout({ order, product, successUrl, cancelUrl }) {
    const body = new URLSearchParams({
      mode: "payment",
      success_url: successUrl,
      cancel_url: cancelUrl,
      customer_email: order.email,
      client_reference_id: order.id,
      "metadata[order_id]": order.id,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": order.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(order.amountCents),
      "line_items[0][price_data][product_data][name]": product.name,
    });
    if (product.tagline) body.set("line_items[0][price_data][product_data][description]", product.tagline.slice(0, 500));
    const session = await stripeFetch("/checkout/sessions", body);
    return { redirectUrl: String(session.url), providerCheckoutId: String(session.id) };
  },
  async parseWebhook({ rawBody, headers }): Promise<WebhookOutcome> {
    if (!verifyStripeSignature(rawBody, headers.get("stripe-signature"), env.stripe.webhookSecret)) throw new Error("توقيع Webhook غير صالح");
    const event = JSON.parse(rawBody) as { id: string; type: string; data: { object: Record<string, unknown> } };
    const obj = event.data.object;
    if (event.type === "checkout.session.completed" && obj.payment_status === "paid") {
      return {
        kind: "paid",
        providerCheckoutId: String(obj.id),
        providerPaymentId: obj.payment_intent ? String(obj.payment_intent) : null,
        amountCents: typeof obj.amount_total === "number" ? obj.amount_total : null,
        currency: typeof obj.currency === "string" ? obj.currency.toUpperCase() : null,
        eventId: event.id,
        eventType: event.type,
        raw: event,
      };
    }
    if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
      return { kind: "failed", providerCheckoutId: String(obj.id), eventId: event.id, eventType: event.type, raw: event };
    }
    if (event.type === "charge.refunded") {
      return { kind: "refunded", providerPaymentId: obj.payment_intent ? String(obj.payment_intent) : null, eventId: event.id, eventType: event.type, raw: event };
    }
    return { kind: "ignored", eventId: event.id, eventType: event.type };
  },
};
