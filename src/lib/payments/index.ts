import { stripeProvider } from "./stripe";
import type { PaymentProvider } from "./types";

export type { PaymentEvent, CheckoutInput, CheckoutResult, PaymentProvider } from "./types";

/** سجل مزودي الدفع المتاحين. أضف أي مزود جديد هنا. */
const providers: PaymentProvider[] = [stripeProvider];

export function getProviderById(id: string): PaymentProvider | undefined {
  return providers.find((p) => p.id === id);
}

/** المزود المختار في PAYMENT_PROVIDER (إن كان مُعدّاً بالكامل) */
export function getActiveProvider(): PaymentProvider | null {
  const id = (process.env.PAYMENT_PROVIDER ?? "").trim().toLowerCase();
  const provider = getProviderById(id);
  if (!provider) return null;
  return provider.missingConfig().length === 0 ? provider : null;
}

export interface PaymentStatus {
  enabled: boolean;
  providerId: string | null;
  label: string;
  missing: string[];
}

/** حالة الدفع لعرضها في لوحة التحكم */
export function getPaymentStatus(): PaymentStatus {
  const id = (process.env.PAYMENT_PROVIDER ?? "").trim().toLowerCase();
  if (!id) {
    return {
      enabled: false,
      providerId: null,
      label: "الدفع غير مفعّل - لم يتم اختيار مزود دفع بعد",
      missing: ["PAYMENT_PROVIDER"],
    };
  }
  const provider = getProviderById(id);
  if (!provider) {
    return {
      enabled: false,
      providerId: id,
      label: `مزود دفع غير معروف: ${id}`,
      missing: [],
    };
  }
  const missing = provider.missingConfig();
  return {
    enabled: missing.length === 0,
    providerId: provider.id,
    label: missing.length === 0 ? `مفعّل عبر ${provider.label}` : `${provider.label} غير مكتمل الإعداد`,
    missing,
  };
}
