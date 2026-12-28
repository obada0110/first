import { createHmac, timingSafeEqual } from "node:crypto";
import type { CheckoutInput, CheckoutResult, PaymentEvent, PaymentProvider } from "./types";

const STRIPE_API = "https://api.stripe.com/v1";
const TOLERANCE_SECONDS = 300;

function verifyStripeSignature(rawBody: string, header: string, secret: string): boolean {
  const parts = header.split(",").map((p) => p.trim());
  const timestamp = parts.find((p) => p.startsWith("t="))?.slice(2);
  const signatures = parts.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!timestamp || signatures.length === 0) return false;

  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > TOLERANCE_SECONDS) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const expectedBuf = Buffer.from(expected);
  return signatures.some((sig) => {
    const buf = Buffer.from(sig);
    return buf.length === expectedBuf.length && timingSafeEqual(buf, expectedBuf);
  });
}

/**
 * Stripe Checkout (وضع الدفع لمرة واحدة). الأموال تُستلم وتُسوّى في حساب Stripe الخاص بالمشروع.
 * يتطلب: STRIPE_SECRET_KEY و STRIPE_WEBHOOK_SECRET و PAYMENT_PROVIDER=stripe
 */
export const stripeProvider: PaymentProvider = {
  id: "stripe",
  label: "Stripe Checkout",

  missingConfig() {
    const missing: string[] = [];
    if (!process.env.STRIPE_SECRET_KEY?.trim()) missing.push("STRIPE_SECRET_KEY");
    if (!process.env.STRIPE_WEBHOOK_SECRET?.trim()) missing.push("STRIPE_WEBHOOK_SECRET");
    return missing;
  },

  async createCheckout(input: CheckoutInput): Promise<CheckoutResult> {
    const body = new URLSearchParams();
    body.set("mode", "payment");
    body.set("success_url", input.successUrl);
    body.set("cancel_url", input.cancelUrl);
    body.set("customer_email", input.buyerEmail);
    body.set("client_reference_id", input.orderId);
    body.set("metadata[order_id]", input.orderId);
    body.set("line_items[0][quantity]", "1");
    body.set("line_items[0][price_data][currency]", input.currency.toLowerCase());
    body.set("line_items[0][price_data][unit_amount]", String(input.amountCents));
    body.set("line_items[0][price_data][product_data][name]", input.productTitle);

    const response = await fetch(`${STRIPE_API}/checkout/sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };
    if (!response.ok || !data.id || !data.url) {
      throw new Error(data.error?.message ?? `Stripe responded with ${response.status}`);
    }
    return { providerSessionId: data.id, redirectUrl: data.url };
  },

  async parseWebhook(request: Request): Promise<PaymentEvent | null> {
    const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    const signature = request.headers.get("stripe-signature");
    const rawBody = await request.text();
    if (!secret || !signature || !verifyStripeSignature(rawBody, signature, secret)) {
      throw new Error("Invalid Stripe signature");
    }

    const event = JSON.parse(rawBody) as {
      id: string;
      type: string;
      data: { object: Record<string, unknown> };
    };
    const obj = event.data.object;
    const sessionId = typeof obj.id === "string" ? obj.id : "";
    const amount = typeof obj.amount_total === "number" ? obj.amount_total : null;
    const currency = typeof obj.currency === "string" ? obj.currency.toLowerCase() : null;

    let status: PaymentEvent["status"];
    switch (event.type) {
      case "checkout.session.completed":
        status = obj.payment_status === "paid" ? "paid" : "pending";
        break;
      case "checkout.session.async_payment_succeeded":
        status = "paid";
        break;
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired":
        status = "failed";
        break;
      default:
        return null;
    }

    if (!sessionId) return null;
    return {
      providerEventId: event.id,
      providerSessionId: sessionId,
      status,
      amountCents: amount,
      currency,
      raw: { type: event.type, id: sessionId, payment_status: obj.payment_status },
    };
  },
};
