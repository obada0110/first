import Link from "next/link";
import { listOrders } from "@/lib/orders";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/db/schema";
import { formatDate, formatUsd } from "@/lib/utils";
import { PageHeader } from "@/components/admin/PageHeader";
import { Flash } from "@/components/admin/Flash";
import { ORDER_STATUS_LABEL, StatusPill } from "@/components/admin/StatusPill";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const status = (ORDER_STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as OrderStatus) : "all";
  const orders = await listOrders({ status, q: sp.q });
  return (
    <>
      <PageHeader title="الطلبات" description="كل طلب يسجَّل لحظة ضغط «شراء»، وتتغير حالته حسب تأكيد بوابة الدفع أو تأكيدك اليدوي." />
      <Flash sp={sp} />
      <form className="mb-4 flex flex-wrap items-center gap-2">
        <input name="q" defaultValue={sp.q ?? ""} placeholder="بحث بالبريد أو رقم الطلب" className="input max-w-xs !py-2 text-sm" />
        <select name="status" defaultValue={status} className="input w-auto !py-2 text-sm">
          <option value="all">كل الحالات</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
        </select>
        <button className="btn-secondary btn-sm">تصفية</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="admin-table">
          <thead><tr><th>رقم الطلب</th><th>البريد</th><th>المنتج</th><th>المبلغ</th><th>الحالة</th><th>المزوّد</th><th>التاريخ</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/admin/orders/${o.id}`} className="num font-bold text-brand-700 hover:underline">{o.orderNumber}</Link></td>
                <td dir="ltr" className="text-start">{o.email}</td>
                <td className="max-w-[220px] truncate">{o.productNameSnapshot}</td>
                <td className="num font-bold">{formatUsd(o.amountCents)}</td>
                <td><StatusPill status={o.status} /></td>
                <td className="text-xs text-ink-muted">{o.paymentProvider}</td>
                <td className="whitespace-nowrap text-xs text-ink-muted">{formatDate(o.createdAt)}</td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-ink-muted">لا توجد طلبات مطابقة.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
