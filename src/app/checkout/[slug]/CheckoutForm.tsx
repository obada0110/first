"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Lock } from "lucide-react";
import { checkoutAction, type CheckoutState } from "./actions";
import { Notice } from "@/components/ui/Toast";

export function CheckoutForm({ slug, paymentsEnabled, providerName, priceLabel }: { slug: string; paymentsEnabled: boolean; providerName: string; priceLabel: string }) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(checkoutAction, undefined);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="slug" value={slug} />
      <div className="hidden" aria-hidden="true">
        <label>
          الموقع <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div>
        <label htmlFor="email" className="label">بريدك الإلكتروني</label>
        <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" dir="ltr" placeholder="name@example.com" className="input text-left" />
        <p className="help">سيصلك على هذا البريد تأكيد الشراء ورابط التحميل. تأكد من كتابته بدقة.</p>
      </div>
      <label className="flex items-start gap-3 text-sm leading-relaxed text-ink-muted">
        <input type="checkbox" name="agree" className="mt-1 h-4 w-4 rounded border-paper-line accent-brand-600" />
        <span>
          أوافق على <Link href="/terms" className="font-semibold text-brand-700 underline" target="_blank">شروط الاستخدام</Link> و
          <Link href="/refund" className="font-semibold text-brand-700 underline" target="_blank">سياسة الاسترداد</Link>، وأفهم أن هذا منتج رقمي.
        </span>
      </label>
      {state?.error && <Notice kind="error">{state.error}</Notice>}
      {paymentsEnabled ? (
        <button type="submit" disabled={pending} className="btn-brand w-full !py-4 text-lg">
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-5 w-5" />}
          {pending ? "جارٍ التحويل إلى صفحة الدفع…" : `متابعة الدفع · ${priceLabel}`}
        </button>
      ) : (
        <button type="submit" disabled={pending} className="btn-primary w-full !py-4 text-lg">
          {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowLeft className="h-5 w-5" />}
          {pending ? "جارٍ التسجيل…" : "سجّل طلبك وأبلغني عند توفر الدفع"}
        </button>
      )}
      <p className="text-center text-xs text-ink-muted">
        {paymentsEnabled ? `ستُحوَّل إلى صفحة دفع آمنة لدى ${providerName}. لا نخزّن بيانات بطاقتك.` : "لن يُطلب منك أي دفع الآن."}
      </p>
    </form>
  );
}
