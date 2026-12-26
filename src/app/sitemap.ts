import type { MetadataRoute } from "next";
import { resolveAppUrl } from "@/lib/app-url";
import { listPublishedProducts } from "@/lib/products";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [base, products] = await Promise.all([resolveAppUrl(), listPublishedProducts()]);
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    ...products.map((p) => ({ url: `${base}/p/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.9 })),
    ...["privacy", "terms", "refund", "contact"].map((s) => ({ url: `${base}/${s}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}
