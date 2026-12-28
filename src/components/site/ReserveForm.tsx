"use client";

import { useState } from "react";
import { apiJson } from "@/lib/client-api";
import { Check, Lock } from "lucide-react";

/** نموذج تسجيل البريد لحين تفعيل الدفع. يعرض نجاحاً فقط بعد أن يحفظ الخادم البريد ويُرسل رسالة التأكيد. */
export function ReserveForm({ productSlug, productTitle }: { productSlug: string; productTitle: string }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    const result = await apiJson<{ message?: string; emailSent?: boolean }>("/api/reservations", "POST", {
      productSlug,
      email,
    });
    setLoading(false);
    if (result.ok && result.data.emailSent) {
      setSaved(result.data.message ?? "تم تسجيل بريدك.");
      return;
    }
    if (result.ok) {
      // الحجز محفوظ لكن الرسالة لم تُرسل: نبقي النموذج ليُعاد الإرسال
      setError(result.data.message ?? "تعذّر إرسال رسالة التأكيد. أعد المحاولة.");
      return;
    }
    setError(result.error || "تعذّر تسجيل البريد. حاول مرة أخرى.");
  }

  if (saved) {
    return (
      <div role="status" className="box-pop rounded-3xl border border-mint/40 bg-mint/10 p-6">
        <p className="flex items-center gap-2 text-base font-bold">
          <Check size={18} className="icon-pop text-mint" /> تم تسجيل بريدك
        </p>
        <p className="mt-3 text-sm leading-7 text-ink/80">{saved}</p>
        <p className="mt-3 text-sm leading-7 text-ink/80">
          المنتج: {productTitle}. لم يكتمل الشراء بعد، ولن يتم إلا بعد تفعيل وسيلة دفع حقيقية.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <label htmlFor="reserve-email" className="block text-sm font-medium">
        بريدك الإلكتروني
      </label>
      <input
        id="reserve-email"
        type="email"
        dir="ltr"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={loading}
        placeholder="name@example.com"
        className="focus-ring w-full rounded-2xl border border-line bg-paper px-4 py-3.5 text-start outline-none transition focus:border-brand disabled:opacity-60"
      />
      <button
        type="submit"
        disabled={loading}
        className="btn-primary focus-ring gold-edge flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-semibold text-white disabled:opacity-60"
      >
        {loading ? "جارٍ التسجيل..." : "تأكيد بريدي"}
      </button>
      {error && (
        <p role="alert" className="box-pop rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <p className="flex items-start gap-2 text-xs leading-6 text-muted">
        <Lock size={14} className="mt-1 shrink-0 text-brand" />
        لن يُخصم أي مبلغ الآن. يُستخدم بريدك فقط لتسجيل اهتمامك بالشراء، ولا نشاركه مع أي طرف.
      </p>
    </form>
  );
}
