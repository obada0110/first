import type { MetadataRoute } from "next";
import { getPublishedProducts } from "@/lib/catalog";
import { getAppUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** الصفحات العامة فقط: الرئيسية والمنتجات المنشورة وصفحات السياسات */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getAppUrl();
  const products = await getPublishedProducts().catch(() => []);
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    ...products.map((product) => ({
      url: `${base}/products/${product.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...["privacy", "terms", "refund"].map((type) => ({ url: `${base}/policies/${type}`, priority: 0.3 })),
  ];
}
