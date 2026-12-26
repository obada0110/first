import { db } from "@/db";
import { productItems } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { isUuid, jsonError } from "@/lib/utils";
import { normalizeItemInput } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

/** إضافة عنصر لمحتويات الحزمة */
export async function POST(req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!isUuid(id)) return jsonError("معرّف غير صالح", 400);

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("بيانات غير صالحة");
  const item = normalizeItemInput(body);
  if (!item.title) return jsonError("عنوان العنصر مطلوب");

  const [row] = await db
    .insert(productItems)
    .values({ productId: id, ...item })
    .returning({ id: productItems.id });
  return Response.json({ ok: true, id: row.id });
}
