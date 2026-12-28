import { requireAdminApi } from "@/lib/auth";
import { listReservations, reservationsToCsv } from "@/lib/reservations";

/** تصدير الحجوزات كملف CSV. للمدير المصرح له فقط. */
export async function GET() {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;

  const rows = await listReservations();
  const date = new Date().toISOString().slice(0, 10);
  return new Response(reservationsToCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reservations-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
