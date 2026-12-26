import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, productFiles, products } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { deleteObject } from "@/lib/storage";
import { isUniqueViolation, isUuid, jsonError } from "@/lib/utils";
import { validateProductInput } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!isUuid(id)) return jsonError("معرّف غير صالح", 400);

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("بيانات غير صالحة");
  const parsed = validateProductInput(body);
  if (!parsed.ok) return jsonError(parsed.error);

  try {
    const updated = await db
      .update(products)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning({ id: products.id });
    if (updated.length === 0) return jsonError("المنتج غير موجود", 404);
    return Response.json({ ok: true });
  } catch (error) {
    if (isUniqueViolation(error)) return jsonError("الرابط المختصر (slug) مستخدم بالفعل", 409);
    throw error;
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!isUuid(id)) return jsonError("معرّف غير صالح", 400);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(eq(orders.productId, id));
  if (count > 0) {
    return jsonError("لا يمكن حذف منتج له طلبات محفوظة. أخفِ المنتج بدلاً من حذفه للحفاظ على السجلات.", 409);
  }

  const files = await db
    .select({ storageKey: productFiles.storageKey })
    .from(productFiles)
    .where(eq(productFiles.productId, id));

  const deleted = await db.delete(products).where(eq(products.id, id)).returning({ id: products.id });
  if (deleted.length === 0) return jsonError("المنتج غير موجود", 404);

  for (const file of files) {
    await deleteObject(file.storageKey).catch(() => undefined);
  }
  return Response.json({ ok: true });
}
