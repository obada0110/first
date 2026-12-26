/**
 * واجهة مزود الدفع. لإضافة مزود جديد (مثل PayPal أو Paddle أو Lemon Squeezy):
 * 1) أنشئ ملفاً يطبّق PaymentProvider.
 * 2) سجّله في src/lib/payments/index.ts.
 * لا حاجة لتعديل صفحات الموقع أو قاعدة البيانات.
 */

export type NormalizedPaymentStatus = "paid" | "pending" | "failed";

/** حدث دفع موحّد بعد التحقق من صحته من المزود */
export interface PaymentEvent {
  providerEventId: string;
  providerSessionId: string;
  status: NormalizedPaymentStatus;
  amountCents: number | null;
  currency: string | null;
  raw: unknown;
}

export interface CheckoutInput {
  orderId: string;
  productTitle: string;
  amountCents: number;
  currency: string;
  buyerEmail: string;
  successUrl: string;
  cancelUrl: string;
}

export interface CheckoutResult {
  providerSessionId: string;
  redirectUrl: string;
}

export interface PaymentProvider {
  id: string;
  label: string;
  /** قائمة متغيرات البيئة الناقصة. فارغة = المزود جاهز */
  missingConfig(): string[];
  createCheckout(input: CheckoutInput): Promise<CheckoutResult>;
  /** يتحقق من توقيع الـ webhook ويعيد حدثاً موحّداً، أو null للأحداث غير المهمة */
  parseWebhook(request: Request): Promise<PaymentEvent | null>;
}
