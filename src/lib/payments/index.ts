import "server-only";
import { env } from "../env";
import type { PaymentProvider } from "./types";
import { noneProvider } from "./providers/none";
import { stripeProvider } from "./providers/stripe";

/** سجلّ المزوّدين. أضف مزوّدك الجديد هنا فقط. */
const PROVIDERS: Record<string, PaymentProvider> = {
  none: noneProvider,
  stripe: stripeProvider,
};

export function getPaymentProvider(id = env.paymentProvider): PaymentProvider {
  return PROVIDERS[id] ?? noneProvider;
}

export function listPaymentProviders() {
  return Object.values(PROVIDERS);
}

/** هل يمكن قبول الدفع فعليًا الآن؟ */
export function paymentsEnabled() {
  const p = getPaymentProvider();
  return p.id !== "none" && p.isConfigured();
}

export type { PaymentProvider, WebhookOutcome, CheckoutSession } from "./types";
