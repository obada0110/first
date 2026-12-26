"use client";

import { useState } from "react";
import { apiJson } from "@/lib/client-api";
import { btnGhost, Notice } from "./ui";

export interface OrderRowView {
  id: string;
  createdAt: string;
  buyerEmail: string;
  productTitle: string;
  amountLabel: string;
  status: "pending" | "paid" | "failed";
  deliveryStatus: "not_sent" | "sent" | "failed" | "not_configured";
  deliveryError: string | null;
}

const DELIVERY_LABEL: Record<OrderRowView["deliveryStatus"], string> = {
  not_sent: "لم يُرسل",
  sent: "أُرسل",
  failed: "فشل الإرسال",
  not_configured: "البريد غير مفعّل",
};

/** جدول الطلبات مع إعادة إرسال رابط التحميل ونسخه يدوياً عند تعذّر البريد */
export function OrdersTable({ rows }: { rows: OrderRowView[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error" | "warn"; text: string; link?: string } | null>(null);

  async function resend(id: string) {
    setBusyId(id);
    setNotice(null);
    const result = await apiJson<{ status?: string; downloadUrl?: string | null }>(`/api/admin/orders/${id}/resend`, "POST");
    setBusyId(null);
    const link = result.data.downloadUrl ?? undefined;
    if (result.ok) {
      setNotice({ tone: "ok", text: "تم إرسال رابط التحميل الجديد إلى البريد. الروابط السابقة أُلغيت.", link });
    } else if (result.data.status === "not_configured" || result.data.status === "failed") {
      setNotice({
        tone: "warn",
        text: `تم إصدار رابط جديد لكن لم يُرسل: ${result.error}. يمكنك نسخ الرابط وإرساله يدوياً.`,
        link,
      });
    } else {
      setNotice({ tone: "error", text: result.error });
    }
  }

  return (
    <div className="space-y-4">
      {notice && (
        <Notice tone={notice.tone === "error" ? "error" : notice.tone === "ok" ? "ok" : "warn"}>
          <p>{notice.text}</p>
          {notice.link && (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input readOnly dir="ltr" className="focus-ring w-full rounded-lg border border-line bg-surface px-3 py-2 text-xs" value={notice.link} onFocus={(e) => e.target.select()} />
              <button type="button" className={btnGhost} onClick={() => navigator.clipboard?.writeText(notice.link!)}>
                نسخ الرابط
              </button>
            </div>
          )}
        </Notice>
      )}

      <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
        <table className="w-full min-w-[860px] text-start text-sm">
          <thead className="bg-paper text-xs text-muted">
            <tr>
              <th className="px-4 py-3 text-start font-semibold">التاريخ</th>
              <th className="px-4 py-3 text-start font-semibold">البريد</th>
              <th className="px-4 py-3 text-start font-semibold">المنتج</th>
              <th className="px-4 py-3 text-start font-semibold">المبلغ</th>
              <th className="px-4 py-3 text-start font-semibold">حالة الدفع</th>
              <th className="px-4 py-3 text-start font-semibold">التسليم</th>
              <th className="px-4 py-3 text-start font-semibold">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted">لا توجد طلبات بعد.</td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-4 text-muted">{row.createdAt}</td>
                <td className="px-4 py-4" dir="ltr">{row.buyerEmail}</td>
                <td className="px-4 py-4">{row.productTitle}</td>
                <td className="whitespace-nowrap px-4 py-4 font-semibold" dir="ltr">{row.amountLabel}</td>
                <td className="px-4 py-4">
                  <PaymentBadge status={row.status} />
                </td>
                <td className="px-4 py-4">
                  <span className="text-xs">{DELIVERY_LABEL[row.deliveryStatus]}</span>
                  {row.deliveryError && <p className="mt-1 max-w-[220px] text-xs text-danger">{row.deliveryError}</p>}
                </td>
                <td className="px-4 py-4">
                  {row.status === "paid" ? (
                    <button type="button" className={btnGhost} disabled={busyId === row.id} onClick={() => resend(row.id)}>
                      {busyId === row.id ? "جارٍ..." : "إعادة إرسال الرابط"}
                    </button>
                  ) : (
                    <span className="text-xs text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PaymentBadge({ status }: { status: "pending" | "paid" | "failed" }) {
  const map = {
    paid: { label: "ناجح", cls: "bg-mint/15 text-emerald-700" },
    pending: { label: "معلّق", cls: "bg-gold/20 text-amber-800" },
    failed: { label: "فاشل", cls: "bg-danger/10 text-danger" },
  } as const;
  const item = map[status];
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${item.cls}`}>{item.label}</span>;
}
