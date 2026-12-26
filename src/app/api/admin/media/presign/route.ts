import { randomUUID } from "node:crypto";
import { requireAdminApi } from "@/lib/auth";
import {
  createPresignedUploadUrl,
  getStorageStatus,
  storageNotConfiguredMessage,
} from "@/lib/storage";
import { jsonError, safeExtension } from "@/lib/utils";

/** أنواع الوسائط المسموحة فقط (لا يُسمح برفع HTML أو SVG لتجنب XSS) */
const MEDIA_RULES = {
  image: {
    maxBytes: 10 * 1024 * 1024,
    extensions: [".jpg", ".jpeg", ".png", ".webp", ".gif"],
    mimePrefix: "image/",
    folder: "images",
  },
  video: {
    maxBytes: 300 * 1024 * 1024,
    extensions: [".mp4", ".webm", ".mov"],
    mimePrefix: "video/",
    folder: "videos",
  },
} as const;

/** إصدار رابط رفع مؤقت لصورة غلاف أو فيديو عرض مباشرة إلى Cloudflare R2 */
export async function POST(req: Request) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;

  if (!getStorageStatus().enabled) {
    return jsonError(storageNotConfiguredMessage(), 503, { storageEnabled: false });
  }

  const body = (await req.json().catch(() => null)) as {
    kind?: unknown;
    fileName?: unknown;
    contentType?: unknown;
    sizeBytes?: unknown;
  } | null;

  const kind = body?.kind === "video" ? "video" : "image";
  const fileName = typeof body?.fileName === "string" ? body.fileName.trim() : "";
  const contentType = typeof body?.contentType === "string" ? body.contentType.trim() : "";
  const sizeBytes = Number(body?.sizeBytes);

  if (!fileName) return jsonError("اختر ملفاً صالحاً للرفع");
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) return jsonError("حجم الملف غير صالح");

  const rule = MEDIA_RULES[kind];
  const ext = safeExtension(fileName);
  if (
    !(rule.extensions as readonly string[]).includes(ext) ||
    !contentType.startsWith(rule.mimePrefix)
  ) {
    return jsonError(
      kind === "image"
        ? "نوع الصورة غير مدعوم (JPG, PNG, WEBP, GIF)"
        : "نوع الفيديو غير مدعوم (MP4, WEBM, MOV)",
    );
  }
  if (sizeBytes > rule.maxBytes) return jsonError("حجم الملف يتجاوز الحد المسموح", 413);

  const filePart = `${randomUUID()}${ext}`;
  const storageKey = `media/${rule.folder}/${filePart}`;
  try {
    const uploadUrl = await createPresignedUploadUrl(storageKey, contentType, 900);
    return Response.json({
      ok: true,
      uploadUrl,
      contentType,
      url: `/uploads/${rule.folder}/${filePart}`,
    });
  } catch (error) {
    console.error("[r2] presign media error", error);
    return jsonError("تعذّر تجهيز رابط الرفع إلى Cloudflare R2. تحقّق من الإعدادات.", 502);
  }
}
