import type { Order, Product } from "../db/schema";

/**
 * واجهة مزوّد الدفع. لإضافة بوابة جديدة:
 *   1) أنشئ ملفًا في src/lib/payments/providers/<name>.ts ينفّذ هذه الواجهة.
 *   2) سجّله في src/lib/payments/index.ts داخل PROVIDERS.
 *   3) اضبط PAYMENT_PROVIDER=<name> ومتغيرات البيئة الخاصة به.
 * لا يلزم تعديل أي صفحة أو جدول.
 */
export interface CheckoutSession {
  /** الرابط الذي يُحوَّل إليه المشتري لإتمام الدفع لدى البوابة */
  redirectUrl: string;
  /** معرّف الجلسة لدى البوابة (يُخزَّن في الطلب للمطابقة لاحقًا) */
  providerCheckoutId: string;
}

export type WebhookOutcome =
  | { kind: "paid"; providerCheckoutId: string | null; providerPaymentId: string | null; amountCents: number | null; currency: string | null; eventId: string; eventType: string; raw: unknown }
  | { kind: "failed"; providerCheckoutId: string | null; eventId: string; eventType: string; raw: unknown }
  | { kind: "refunded"; providerPaymentId: string | null; eventId: string; eventType: string; raw: unknown }
  | { kind: "ignored"; eventId: string; eventType: string };

export interface PaymentProvider {
  readonly id: string;
  readonly displayName: string;
  /** هل المفاتيح اللازمة موجودة؟ (لا تعني أن المزوّد اختُبر فعليًا) */
  isConfigured(): boolean;
  /** متطلبات الإعداد لعرضها في لوحة التحكم */
  setupNotes(): string[];
  createCheckout(args: { order: Order; product: Product; successUrl: string; cancelUrl: string }): Promise<CheckoutSession>;
  /** يتحقق من توقيع الطلب الوارد ويترجمه إلى نتيجة موحّدة؛ يرمي خطأ إن كان التوقيع غير صالح */
  parseWebhook(args: { rawBody: string; headers: Headers }): Promise<WebhookOutcome>;
}
