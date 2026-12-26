import type { PaymentProvider } from "../types";

/** لا توجد بوابة دفع مهيّأة: لا يُنشأ أي دفع، وتظهر رسالة واضحة للزائر وللمدير. */
export const noneProvider: PaymentProvider = {
  id: "none",
  displayName: "غير مفعّل",
  isConfigured: () => false,
  setupNotes: () => [
    "لم تُربط أي بوابة دفع بعد. زر الشراء يجمع بريد المشتري ويعرض له أن الدفع غير متاح حاليًا.",
    "لتفعيل الدفع: اختر مزوّدًا يدعم استلام الأموال وتسويتها إلى حسابك في بلدك، ثم اضبط PAYMENT_PROVIDER ومفاتيحه في ملف البيئة.",
  ],
  async createCheckout() {
    throw new Error("PAYMENT_NOT_CONFIGURED");
  },
  async parseWebhook() {
    throw new Error("PAYMENT_NOT_CONFIGURED");
  },
};
