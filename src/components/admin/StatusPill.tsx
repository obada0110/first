import type { OrderStatus } from "@/lib/db/schema";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "معلّق",
  paid: "مدفوع",
  failed: "فاشل",
  refunded: "مسترد",
  cancelled: "ملغى",
};

export function StatusPill({ status }: { status: OrderStatus }) {
  const cls: Record<OrderStatus, string> = {
    pending: "bg-amber-100 text-amber-800",
    paid: "bg-emerald-100 text-emerald-800",
    failed: "bg-red-100 text-red-800",
    refunded: "bg-slate-200 text-slate-800",
    cancelled: "bg-slate-100 text-slate-600",
  };
  return <span className={`status-pill ${cls[status]}`}>{ORDER_STATUS_LABEL[status]}</span>;
}

export function Pill({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <span className={`status-pill ${ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{children}</span>;
}
