import { checkDownloadToken, consumeDownload, getFilesForProduct } from "@/lib/downloads";
import {
  createPresignedDownloadUrl,
  getStorageStatus,
  headObject,
  storageNotConfiguredMessage,
} from "@/lib/storage";
import { isUuid } from "@/lib/utils";

type Ctx = { params: Promise<{ token: string; fileId: string }> };

/**
 * تحميل ملف منتج عبر رابط آمن:
 * - يتحقق من رمز الرابط (المخزّن كـ hash) وصلاحيته وعدد التحميلات.
 * - يتحقق من أن الطلب مدفوع قبل أي تحميل.
 * - يحوّل المشتري إلى رابط تحميل مؤقت وموقّع من Cloudflare R2 (5 دقائق) دون كشف مفاتيح أو مسارات دائمة.
 */
export async function GET(_req: Request, { params }: Ctx) {
  const { token, fileId } = await params;
  if (!isUuid(fileId)) return new Response("Not found", { status: 404 });

  const check = await checkDownloadToken(token);
  if (!check.ok) {
    const messages: Record<string, string> = {
      invalid: "رابط التحميل غير صالح",
      expired: "انتهت صلاحية رابط التحميل",
      revoked: "تم إلغاء رابط التحميل. استخدم أحدث رابط وصلك بالبريد",
      limit_reached: "تم استنفاد عدد التحميلات المسموح بها لهذا الرابط",
      not_paid: "لم يتم تأكيد الدفع لهذا الطلب بعد",
    };
    return new Response(messages[check.reason] ?? "غير متاح", { status: 403 });
  }

  const files = await getFilesForProduct(check.productId);
  const file = files.find((f) => f.id === fileId);
  if (!file) return new Response("Not found", { status: 404 });

  if (!getStorageStatus().enabled) {
    return new Response(storageNotConfiguredMessage(), { status: 503 });
  }

  let exists;
  try {
    exists = await headObject(file.storageKey);
  } catch (error) {
    console.error("[r2] headObject download error", error);
    return new Response("تعذّر الوصول إلى ملف المنتج حالياً. حاول مرة أخرى لاحقاً.", { status: 502 });
  }
  if (!exists) return new Response("الملف غير متوفر حالياً. تواصل مع الدعم.", { status: 404 });

  const allowed = await consumeDownload(check.linkId);
  if (!allowed) return new Response("تم استنفاد عدد التحميلات أو انتهت الصلاحية", { status: 403 });

  const asciiName = file.originalName.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "");
  const disposition = `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(file.originalName)}`;

  try {
    const signedUrl = await createPresignedDownloadUrl(file.storageKey, {
      expiresSeconds: 300,
      contentType: file.mimeType || "application/octet-stream",
      contentDisposition: disposition,
    });

    return new Response(null, {
      status: 302,
      headers: {
        Location: signedUrl,
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[r2] presign download error", error);
    return new Response("تعذّر إنشاء رابط التحميل. تواصل مع الدعم.", { status: 502 });
  }
}
