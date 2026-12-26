import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "./db";
import type { Product, ProductFile } from "./db/schema";
import { newId, parseJson, slugify } from "./utils";
import { includedItemSchema, requirementItemSchema, type ContentItem, type RequirementItem } from "./settings/schema";
import {
  DEFAULT_PRODUCT_DESCRIPTION,
  DEFAULT_PRODUCT_INCLUDED,
  DEFAULT_PRODUCT_REQUIREMENTS,
} from "./settings/defaults";
import { storage } from "./storage";

export type ProductView = Product & {
  included: ContentItem[];
  requirements: RequirementItem[];
  coverUrl: string | null;
  videoUrl: string | null; // رابط خارجي أو /media/<key>
};

export function toView(p: Product): ProductView {
  const included = parseJson<unknown[]>(p.includedJson, []).flatMap((x) => {
    const r = includedItemSchema.safeParse(x);
    return r.success ? [r.data] : [];
  });
  const requirements = parseJson<unknown[]>(p.requirementsJson, []).flatMap((x) => {
    const r = requirementItemSchema.safeParse(x);
    return r.success ? [r.data] : [];
  });
  return {
    ...p,
    included,
    requirements,
    coverUrl: p.coverImageKey ? `/media/${p.coverImageKey}` : null,
    videoUrl: p.demoVideoUrl || (p.demoVideoKey ? `/media/${p.demoVideoKey}` : null),
  };
}

export const listPublishedProducts = cache(async () => {
  const d = await db();
  const rows = await d
    .select()
    .from(schema.products)
    .where(eq(schema.products.status, "published"))
    .orderBy(asc(schema.products.sortOrder), asc(schema.products.createdAt));
  return rows.map(toView);
});

export const listAllProducts = cache(async () => {
  const d = await db();
  const rows = await d.select().from(schema.products).orderBy(asc(schema.products.sortOrder), asc(schema.products.createdAt));
  return rows.map(toView);
});

export const getProductBySlug = cache(async (slug: string, publishedOnly = true) => {
  const d = await db();
  const row = await d
    .select()
    .from(schema.products)
    .where(publishedOnly ? and(eq(schema.products.slug, slug), eq(schema.products.status, "published")) : eq(schema.products.slug, slug))
    .get();
  return row ? toView(row) : null;
});

export const getProductById = cache(async (id: string) => {
  const d = await db();
  const row = await d.select().from(schema.products).where(eq(schema.products.id, id)).get();
  return row ? toView(row) : null;
});

export const listProductFiles = cache(async (productId: string): Promise<ProductFile[]> => {
  const d = await db();
  return d
    .select()
    .from(schema.productFiles)
    .where(eq(schema.productFiles.productId, productId))
    .orderBy(asc(schema.productFiles.sortOrder), asc(schema.productFiles.createdAt));
});

export async function countProducts() {
  const d = await db();
  const r = await d.select({ n: sql<number>`count(*)` }).from(schema.products).get();
  return r?.n ?? 0;
}

export type ProductInput = {
  name: string;
  slug?: string;
  tagline: string;
  description: string;
  priceCents: number;
  status: "draft" | "published";
  demoVideoUrl: string | null;
  badge: string | null;
  sortOrder: number;
  included: ContentItem[];
  requirements: RequirementItem[];
};

export async function createProduct(input: ProductInput) {
  const d = await db();
  const id = newId();
  const slug = await uniqueSlug(input.slug?.trim() || input.name);
  await d.insert(schema.products).values({
    id,
    slug,
    name: input.name,
    tagline: input.tagline,
    description: input.description,
    priceCents: input.priceCents,
    status: input.status,
    demoVideoUrl: input.demoVideoUrl,
    badge: input.badge,
    sortOrder: input.sortOrder,
    includedJson: JSON.stringify(input.included),
    requirementsJson: JSON.stringify(input.requirements),
  });
  return id;
}

export async function updateProduct(id: string, input: ProductInput) {
  const d = await db();
  const current = await d.select().from(schema.products).where(eq(schema.products.id, id)).get();
  if (!current) throw new Error("المنتج غير موجود");
  const wanted = input.slug?.trim() ? slugify(input.slug) : current.slug;
  const slug = wanted === current.slug ? current.slug : await uniqueSlug(wanted);
  await d
    .update(schema.products)
    .set({
      slug,
      name: input.name,
      tagline: input.tagline,
      description: input.description,
      priceCents: input.priceCents,
      status: input.status,
      demoVideoUrl: input.demoVideoUrl,
      badge: input.badge,
      sortOrder: input.sortOrder,
      includedJson: JSON.stringify(input.included),
      requirementsJson: JSON.stringify(input.requirements),
      updatedAt: new Date(),
    })
    .where(eq(schema.products.id, id));
}

export async function deleteProduct(id: string) {
  const d = await db();
  const files = await listProductFiles(id);
  const p = await d.select().from(schema.products).where(eq(schema.products.id, id)).get();
  if (!p) return;
  // الطلبات تشير إلى المنتج؛ إن وُجدت طلبات نمنع الحذف ونقترح الإخفاء بدلًا منه
  const orderCount = await d.select({ n: sql<number>`count(*)` }).from(schema.orders).where(eq(schema.orders.productId, id)).get();
  if ((orderCount?.n ?? 0) > 0) throw new Error("لا يمكن حذف منتج له طلبات مسجّلة. غيّر حالته إلى «مخفي» بدلًا من ذلك.");
  await d.delete(schema.products).where(eq(schema.products.id, id));
  for (const f of files) await storage().delete("private", f.storageKey).catch(() => {});
  if (p.coverImageKey) await storage().delete("public", p.coverImageKey).catch(() => {});
  if (p.demoVideoKey) await storage().delete("public", p.demoVideoKey).catch(() => {});
}

export async function setProductMedia(id: string, patch: { coverImageKey?: string | null; demoVideoKey?: string | null }) {
  const d = await db();
  const p = await d.select().from(schema.products).where(eq(schema.products.id, id)).get();
  if (!p) throw new Error("المنتج غير موجود");
  if (patch.coverImageKey !== undefined && p.coverImageKey && p.coverImageKey !== patch.coverImageKey)
    await storage().delete("public", p.coverImageKey).catch(() => {});
  if (patch.demoVideoKey !== undefined && p.demoVideoKey && p.demoVideoKey !== patch.demoVideoKey)
    await storage().delete("public", p.demoVideoKey).catch(() => {});
  await d.update(schema.products).set({ ...patch, updatedAt: new Date() }).where(eq(schema.products.id, id));
}

export async function addProductFile(productId: string, f: { fileName: string; storageKey: string; sizeBytes: number; mimeType: string }) {
  const d = await db();
  const id = newId();
  const maxOrder = await d
    .select({ m: sql<number>`coalesce(max(sort_order), -1)` })
    .from(schema.productFiles)
    .where(eq(schema.productFiles.productId, productId))
    .get();
  await d.insert(schema.productFiles).values({ id, productId, ...f, sortOrder: (maxOrder?.m ?? -1) + 1 });
  await d.update(schema.products).set({ updatedAt: new Date() }).where(eq(schema.products.id, productId));
  return id;
}

export async function deleteProductFile(fileId: string) {
  const d = await db();
  const f = await d.select().from(schema.productFiles).where(eq(schema.productFiles.id, fileId)).get();
  if (!f) return;
  await d.delete(schema.productFiles).where(eq(schema.productFiles.id, fileId));
  await storage().delete("private", f.storageKey).catch(() => {});
}

async function uniqueSlug(base: string) {
  const d = await db();
  const root = slugify(base);
  let candidate = root;
  for (let i = 2; i < 100; i++) {
    const exists = await d.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.slug, candidate)).get();
    if (!exists) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

/** إنشاء المنتج الأول إن كانت قاعدة البيانات فارغة (محتوى توضيحي قابل للتعديل) */
export async function ensureSeedProduct() {
  if ((await countProducts()) > 0) return;
  await createProduct({
    name: "حزمة صناعة الفيديوهات بالذكاء الاصطناعي",
    slug: "ai-video-kit",
    tagline: "برومبتات وقوالب وسير عمل كامل مع Claude — من الفكرة إلى الفيديو النهائي.",
    description: DEFAULT_PRODUCT_DESCRIPTION,
    priceCents: 1000,
    status: "published",
    demoVideoUrl: null,
    badge: "المنتج الأول",
    sortOrder: 0,
    included: DEFAULT_PRODUCT_INCLUDED,
    requirements: DEFAULT_PRODUCT_REQUIREMENTS,
  });
}
