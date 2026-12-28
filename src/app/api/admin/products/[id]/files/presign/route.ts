import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import {
  createPresignedUploadUrl,
  getStorageStatus,
  storageNotConfiguredMessage,
} from "@/lib/storage";
import { isUuid, jsonError, safeExtension } from "@/lib/utils";

/** الحد الأقصى لملف المنتج الواحد (500 ميجابايت) */
const MAX_PRODUCT_FILE_BYTES = 500 * 1024 * 1024;

type Ctx = { params: Promise<{ id: string }> };

/** الخطوة 1: إصدار رابط رفع مؤقت وموقّع مباشرة إلى Cloudflare R2 */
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
    fileName?: unknown;
    contentType?: unknown;
    sizeBytes?: unknown;
  } | null;

  const fileName = typeof body?.fileName === "string" ? body.fileName.trim() : "";
  const contentType =
    typeof body?.contentType === "string" && body.contentType.trim()
      ? body.contentType.trim().slice(0, 150)
      : "application/octet-stream";
  const sizeBytes = Number(body?.sizeBytes);

  if (!fileName) return jsonError("اسم الملف مطلوب");
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) return jsonError("حجم الملف غير صالح");
  if (sizeBytes > MAX_PRODUCT_FILE_BYTES) {
    return jsonError("حجم الملف يتجاوز 500 ميجابايت", 413);
  }

  const storageKey = `products/${id}/${randomUUID()}${safeExtension(fileName)}`;
  try {
    const uploadUrl = await createPresignedUploadUrl(storageKey, contentType, 900);
    return Response.json({ ok: true, uploadUrl, storageKey, contentType });
  } catch (error) {
    console.error("[r2] presign product file error", error);
    return jsonError("تعذّر تجهيز رابط الرفع إلى Cloudflare R2. تحقّق من الإعدادات.", 502);
  }
}
