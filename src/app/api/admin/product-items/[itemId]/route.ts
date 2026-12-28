import { eq } from "drizzle-orm";
import { db } from "@/db";
import { productItems } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { isUuid, jsonError } from "@/lib/utils";
import { normalizeItemInput } from "@/lib/validation";

type Ctx = { params: Promise<{ itemId: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const { itemId } = await params;
  if (!isUuid(itemId)) return jsonError("معرّف غير صالح", 400);

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("بيانات غير صالحة");
  const item = normalizeItemInput(body);
  if (!item.title) return jsonError("عنوان العنصر مطلوب");

  const updated = await db
    .update(productItems)
    .set(item)
    .where(eq(productItems.id, itemId))
    .returning({ id: productItems.id });
  if (updated.length === 0) return jsonError("العنصر غير موجود", 404);
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const { itemId } = await params;
  if (!isUuid(itemId)) return jsonError("معرّف غير صالح", 400);
  await db.delete(productItems).where(eq(productItems.id, itemId));
  return Response.json({ ok: true });
}
