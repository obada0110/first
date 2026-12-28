import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { downloadLinks, orders, productFiles, products } from "@/db/schema";
import { sha256Hex } from "@/lib/utils";

export type LinkCheck =
  | { ok: true; linkId: string; orderId: string; productTitle: string; expiresAt: Date; productId: string }
  | { ok: false; reason: "invalid" | "expired" | "revoked" | "limit_reached" | "not_paid" };

/** التحقق من صلاحية رابط التحميل: الدفع مؤكد، الرابط غير منتهٍ وغير ملغى وضمن عدد التحميلات */
export async function checkDownloadToken(token: string): Promise<LinkCheck> {
  if (!token || token.length > 200) return { ok: false, reason: "invalid" };
  const [row] = await db
    .select({
      linkId: downloadLinks.id,
      expiresAt: downloadLinks.expiresAt,
      revokedAt: downloadLinks.revokedAt,
      maxDownloads: downloadLinks.maxDownloads,
      downloadCount: downloadLinks.downloadCount,
      orderId: orders.id,
      orderStatus: orders.status,
      productId: orders.productId,
      productTitle: products.title,
    })
    .from(downloadLinks)
    .innerJoin(orders, eq(orders.id, downloadLinks.orderId))
    .innerJoin(products, eq(products.id, orders.productId))
    .where(eq(downloadLinks.tokenHash, sha256Hex(token)))
    .limit(1);

  if (!row) return { ok: false, reason: "invalid" };
  if (row.revokedAt) return { ok: false, reason: "revoked" };
  if (row.expiresAt.getTime() < Date.now()) return { ok: false, reason: "expired" };
  if (row.orderStatus !== "paid") return { ok: false, reason: "not_paid" };
  if (row.downloadCount >= row.maxDownloads) return { ok: false, reason: "limit_reached" };
  return {
    ok: true,
    linkId: row.linkId,
    orderId: row.orderId,
    productId: row.productId,
    productTitle: row.productTitle,
    expiresAt: row.expiresAt,
  };
}

/** استهلاك محاولة تحميل بشكل ذرّي (يمنع تجاوز الحد بالطلبات المتزامنة) */
export async function consumeDownload(linkId: string): Promise<boolean> {
  const updated = await db
    .update(downloadLinks)
    .set({ downloadCount: sql`${downloadLinks.downloadCount} + 1` })
    .where(
      and(
        eq(downloadLinks.id, linkId),
        isNull(downloadLinks.revokedAt),
        gt(downloadLinks.expiresAt, new Date()),
        sql`${downloadLinks.downloadCount} < ${downloadLinks.maxDownloads}`,
      ),
    )
    .returning({ id: downloadLinks.id });
  return updated.length > 0;
}

/** ملفات المنتج الخاصة بالطلب (أسماء الملفات تُعرض للمشتري الموثّق فقط) */
export async function getFilesForProduct(productId: string) {
  return db
    .select({
      id: productFiles.id,
      originalName: productFiles.originalName,
      sizeBytes: productFiles.sizeBytes,
      mimeType: productFiles.mimeType,
      storageKey: productFiles.storageKey,
    })
    .from(productFiles)
    .where(eq(productFiles.productId, productId));
}
