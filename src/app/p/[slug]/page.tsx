import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSetting } from "@/lib/settings";
import { getProductBySlug, listPublishedProducts } from "@/lib/products";
import { SiteShell } from "@/components/site/SiteShell";
import { LandingPage } from "@/components/site/LandingPage";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return { title: product.name, description: product.tagline, openGraph: product.coverUrl ? { images: [product.coverUrl] } : undefined };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, home, products] = await Promise.all([getProductBySlug(slug), getSetting("home"), listPublishedProducts()]);
  if (!product) notFound();
  return (
    <SiteShell ctaHref={`/checkout/${product.slug}`} ctaLabel={home.hero.primaryCta}>
      <LandingPage home={home} product={product} products={products} />
    </SiteShell>
  );
}
