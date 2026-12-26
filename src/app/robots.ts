import type { MetadataRoute } from "next";
import { resolveAppUrl } from "@/lib/app-url";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await resolveAppUrl();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/order/", "/download/", "/checkout/"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
