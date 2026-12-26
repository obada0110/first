import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { recordDownload, resolveDownloadToken } from "@/lib/orders";
import { streamFileResponse } from "@/lib/http-stream";
import { clientIp } from "@/lib/utils";

/**
 * تحميل ملف منتج: يتحقق من الرمز (صلاحية/إلغاء/عدد مرات) ومن أن الطلب مدفوع،
 * ثم يبثّ الملف من المخزن الخاص دون كشف مساره.
 */
export async function GET(req: Request, { params }: { params: Promise<{ token: string; fileId: string }> }) {
  const { token, fileId } = await params;
  const res = await resolveDownloadToken(token);
  if (!res.ok) return new Response("رابط غير صالح أو منتهي", { status: 403 });

  const d = await db();
  const file = await d.select().from(schema.productFiles).where(eq(schema.productFiles.id, fileId)).get();
  if (!file || file.productId !== res.order.productId) return new Response("الملف غير موجود", { status: 404 });

  // طلبات Range اللاحقة (استئناف التحميل) لا تُحسب مرة جديدة
  const range = req.headers.get("range");
  const isContinuation = range && !/^bytes=0?-/.test(range);
  if (!isContinuation) await recordDownload(res.link.id, file.id, clientIp(req.headers), req.headers.get("user-agent"));

  return streamFileResponse({ bucket: "private", key: file.storageKey, mime: file.mimeType, rangeHeader: range, downloadName: file.fileName });
}
