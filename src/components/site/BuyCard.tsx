"use client";

import { useState } from "react";
import Link from "next/link";
import { apiJson } from "@/lib/client-api";
import { Check, Download, Lock, ShieldCheck } from "lucide-react";

interface BuyCardProps {
  productSlug: string;
  productTitle: string;
  priceLabel: string;
  paymentsEnabled: boolean;
  hasFiles: boolean;
  paymentStatusLabel: string;
  canceled?: boolean;
}

/** بطاقة الشراء: تجمع البريد وتبدأ جلسة دفع حقيقية عبر API. لا تعرض نجاحاً قبل تأكيد المزود. */
export function BuyCard({
  productSlug,
  productTitle,
  priceLabel,
  paymentsEnabled,
  hasFiles,
  paymentStatusLabel,
  canceled,
}: BuyCardProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canBuy = paymentsEnabled && hasFiles;

  async function startCheckout(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canBuy || loading) return;
    setError(null);
    setLoading(true);
    const result = await apiJson<{ url?: string }>("/api/checkout", "POST", { productSlug, email });
    if (result.ok && result.data.url) {
      window.location.href = result.data.url;
      return;
    }
    setError(result.error || "تعذّر بدء الدفع");
    setLoading(false);
  }

  return (
    <div id="buy-card" className="box-pop card-glow rounded-[28px] border border-line bg-surface p-7 md:p-8">
      <p className="text-sm font-medium text-brand">منتج رقمي</p>
      <h3 className="mt-2 text-xl font-bold leading-snug">{productTitle}</h3>
      <div className="mt-5 flex items-end gap-2">
        <span className="text-5xl font-bold tracking-tight">{priceLabel}</span>
        <span className="pb-2 text-sm text-muted">دولار أمريكي · مرة واحدة</span>
      </div>

      {canceled && (
        <div className="box-pop mt-5 rounded-2xl bg-gold/15 px-4 py-3 text-sm text-ink">
          تم إلغاء عملية الدفع. يمكنك المحاولة مرة أخرى متى شئت.
        </div>
      )}

      <ul className="mt-6 space-y-3 text-sm text-ink/80">
        {[
          "وصول فوري لرابط تحميل آمن بعد تأكيد الدفع",
          "برومبتات وقوالب وملفات عمل قابلة للتعديل",
          "دليل استخدام يشرح سير العمل خطوة بخطوة",
        ].map((item) => (
          <li key={item} className="flex items-start gap-3">
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-mint/15 text-mint">
              <Check size={13} strokeWidth={3} />
            </span>
            {item}
          </li>
        ))}
      </ul>

      {canBuy ? (
        <form onSubmit={startCheckout} className="mt-7 space-y-3" noValidate>
          <label htmlFor="buyer-email" className="block text-sm font-medium">
            بريدك الإلكتروني لاستلام رابط التحميل
          </label>
          <input
            id="buyer-email"
            type="email"
            dir="ltr"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={!canBuy || loading}
            placeholder="name@example.com"
            className="focus-ring w-full rounded-2xl border border-line bg-paper px-4 py-3.5 text-start outline-none transition focus:border-brand disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!canBuy || loading}
            className="icon-pop btn-primary focus-ring flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-semibold text-white"
          >
            {loading ? "جارٍ تحويلك إلى الدفع..." : `اشترِ الآن · ${priceLabel}`}
          </button>
          {error && (
            <p role="alert" className="box-pop rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
        </form>
      ) : (
        <div className="mt-7 space-y-3">
          <Link
            href={`/reserve/${productSlug}`}
            className="btn-primary focus-ring icon-pop flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-semibold text-white"
          >
            احجز نسختك · {priceLabel}
          </Link>
          <p className="text-center text-xs leading-6 text-muted">
            الحجز يحفظ بريدك فقط، ولا يُخصم أي مبلغ.
          </p>
        </div>
      )}

      {!paymentsEnabled && (
        <div role="status" className="box-pop mt-5 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm leading-7">
          <p className="font-semibold">الشراء غير متاح حالياً</p>
          <p className="text-ink/75">{paymentStatusLabel}. لن تُنفَّذ أي عملية دفع قبل ربط مزود دفع حقيقي.</p>
        </div>
      )}
      {paymentsEnabled && !hasFiles && (
        <div role="status" className="box-pop mt-5 rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-ink/75">
          ملفات هذا المنتج قيد الإعداد، وسيُفتح الشراء فور رفعها.
        </div>
      )}

      <div className="mt-7 grid gap-3 border-t border-line pt-6 text-xs text-muted">
        <p className="flex items-center gap-2">
          <Download size={14} className="text-brand" /> التسليم: رابط تحميل يصلك على البريد بعد تأكيد الدفع
        </p>
        <p className="flex items-center gap-2">
          <Lock size={14} className="text-brand" /> الروابط شخصية ومحمية وذات صلاحية محددة
        </p>
        <p className="flex items-center gap-2">
          <ShieldCheck size={14} className="text-brand" /> منتج رقمي: لا يُشحن شيء مادياً
        </p>
      </div>
    </div>
  );
}
