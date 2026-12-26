import { eq } from "drizzle-orm";
import { db } from "@/db";
import { productFiles, products } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import {
  deleteObject,
  getStorageStatus,
  headObject,
  isValidProductStorageKey,
  storageNotConfiguredMessage,
} from "@/lib/storage";
import { isUuid, jsonError } from "@/lib/utils";

const MAX_PRODUCT_FILE_BYTES = 500 * 1024 * 1024;

type Ctx = { params: Promise<{ id: string }> };

/** الخطوة 2: التحقق من وجود الملف فعلياً في R2 وحجمه الحقيقي ثم تسجيله في قاعدة البيانات */
export async function POST(req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;

  const { id } = await params;
  if (!isUuid(id)) return jsonError("معرّف غير صالح", 400);

  if (!getStorageStatus().enabled) {
    return jsonError(storageNotConfiguredMessage(), 503, { storageEnabled: false });
  }

  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!product) return jsonError("المنتج غير موجود", 404);

  const body = (await req.json().catch(() => null)) as {
    storageKey?: unknown;
    fileName?: unknown;
    contentType?: unknown;
  } | null;

  const storageKey = typeof body?.storageKey === "string" ? body.storageKey.trim() : "";
  const fileName = typeof body?.fileName === "string" ? body.fileName.trim().slice(0, 255) : "";
  const fallbackType =
    typeof body?.contentType === "string" && body.contentType.trim()
      ? body.contentType.trim().slice(0, 150)
      : "application/octet-stream";

  if (!fileName) return jsonError("اسم الملف مطلوب");
  if (!isValidProductStorageKey(id, storageKey)) return jsonError("مفتاح التخزين غير صالح", 400);

  let info;
  try {
    info = await headObject(storageKey);
  } catch (error) {
    console.error("[r2] headObject error", error);
    return jsonError("تعذّر التحقق من الملف في Cloudflare R2.", 502);
  }
  if (!info || info.sizeBytes <= 0) {
    return jsonError("لم يُعثر على الملف في التخزين السحابي. أعد المحاولة.", 400);
  }
  if (info.sizeBytes > MAX_PRODUCT_FILE_BYTES) {
    await deleteObject(storageKey).catch(() => undefined);
    return jsonError("حجم الملف يتجاوز 500 ميجابايت", 413);
  }

  try {
    const [row] = await db
      .insert(productFiles)
      .values({
        productId: id,
        originalName: fileName,
        storageKey,
        mimeType: info.contentType || fallbackType,
        sizeBytes: info.sizeBytes,
      })
      .returning({
        id: productFiles.id,
        originalName: productFiles.originalName,
        sizeBytes: productFiles.sizeBytes,
      });
    return Response.json({ ok: true, file: row });
  } catch (error) {
    await deleteObject(storageKey).catch(() => undefined);
    throw error;
  }
}
