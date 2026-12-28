import { PageHeader } from "@/components/admin/ui";
import { listReservations } from "@/lib/reservations";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ReservationsPage() {
  const rows = await listReservations();

  return (
    <div className="space-y-8">
      <PageHeader
        title="الحجوزات"
        description="البريد الذي سجّله الزوار لحجز نسخة من منتج لم يُفعَّل شراؤه بعد. لا تمثل هذه القائمة مبيعات."
        actions={
          <a
            href="/api/admin/reservations/export"
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white"
          >
            تصدير CSV
          </a>
        }
      />

      <p className="text-sm text-muted">
        عدد الحجوزات: <strong className="text-ink">{rows.length}</strong>
      </p>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line p-10 text-center text-muted">
          لا توجد حجوزات بعد. تظهر هنا عندما يحجز الزوار بريدهم من صفحة المنتج.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-line bg-surface">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-paper text-start text-xs text-muted">
              <tr>
                <th className="px-5 py-3 text-start font-semibold">البريد الإلكتروني</th>
                <th className="px-5 py-3 text-start font-semibold">المنتج</th>
                <th className="px-5 py-3 text-start font-semibold">تاريخ الحجز</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-5 py-3" dir="ltr">{row.email}</td>
                  <td className="px-5 py-3">
                    <Link href={`/reserve/${row.productSlug}`} className="hover:text-brand">
                      {row.productTitle}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-muted">{formatDate(row.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
