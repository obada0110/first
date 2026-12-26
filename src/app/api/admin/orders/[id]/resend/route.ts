import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { deliverOrder } from "@/lib/orders";
import { isUuid, jsonError } from "@/lib/utils";

type Ctx = { params: Promise<{ id: string }> };

/** إعادة إرسال رابط التحميل (يلغي الروابط السابقة ويُصدر رابطاً جديداً) */
export async function POST(_req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!isUuid(id)) return jsonError("معرّف غير صالح", 400);

  const [order] = await db.select({ status: orders.status }).from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) return jsonError("الطلب غير موجود", 404);
  if (order.status !== "paid") return jsonError("لا يمكن إرسال رابط تحميل لطلب غير مدفوع", 409);

  const result = await deliverOrder(id);
  return Response.json({
    ok: result.status === "sent",
    status: result.status,
    error: result.error,
    downloadUrl: result.downloadUrl,
  });
}
