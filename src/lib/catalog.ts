import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { productFiles, productItems, products } from "@/db/schema";

/** المنتجات المنشورة فقط، مع عدد ملفاتها (دون كشف أسماء الملفات أو مساراتها) */
export async function getPublishedProducts() {
  const rows = await db
    .select()
    .from(products)
    .where(eq(products.status, "published"))
    .orderBy(asc(products.sortOrder), asc(products.createdAt));

  const counts = await db
    .select({
      productId: productFiles.productId,
      count: sql<number>`count(*)::int`,
    })
    .from(productFiles)
    .groupBy(productFiles.productId);
  const countMap = new Map(counts.map((c) => [c.productId, c.count]));

  return rows.map((product) => ({ ...product, fileCount: countMap.get(product.id) ?? 0 }));
}

export async function getPublishedProductBySlug(slug: string) {
  const [product] = await db
    .select()
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.status, "published")))
    .limit(1);
  if (!product) return null;
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productFiles)
    .where(eq(productFiles.productId, product.id));
  return { ...product, fileCount: count };
}

export async function getProductItems(productId: string) {
  return db
    .select()
    .from(productItems)
    .where(eq(productItems.productId, productId))
    .orderBy(asc(productItems.sortOrder), asc(productItems.createdAt));
}

export async function getProductFiles(productId: string) {
  return db
    .select()
    .from(productFiles)
    .where(eq(productFiles.productId, productId))
    .orderBy(asc(productFiles.createdAt));
}

export const ITEM_KIND_LABELS: Record<string, string> = {
  prompt: "برومبت جاهز",
  template: "قالب قابل للتعديل",
  workfile: "ملف عمل",
  guide: "دليل استخدام",
  example: "مثال تطبيقي",
};
