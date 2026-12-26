import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { productFiles } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { deleteObject } from "@/lib/storage";
import { isUuid, jsonError } from "@/lib/utils";

type Ctx = { params: Promise<{ id: string; fileId: string }> };

export async function DELETE(_req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const { id, fileId } = await params;
  if (!isUuid(id) || !isUuid(fileId)) return jsonError("معرّف غير صالح", 400);

  const [file] = await db
    .select({ storageKey: productFiles.storageKey })
    .from(productFiles)
    .where(and(eq(productFiles.id, fileId), eq(productFiles.productId, id)))
    .limit(1);
  if (!file) return jsonError("الملف غير موجود", 404);

  await db.delete(productFiles).where(eq(productFiles.id, fileId));
  await deleteObject(file.storageKey).catch(() => undefined);
  return Response.json({ ok: true });
}
