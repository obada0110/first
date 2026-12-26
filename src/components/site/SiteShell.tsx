import { getSetting } from "@/lib/settings";
import { listPublishedProducts } from "@/lib/products";
import { Header } from "./Header";
import { Footer } from "./Footer";

export async function SiteShell({ children, ctaHref, ctaLabel, nav = true }: { children: React.ReactNode; ctaHref?: string; ctaLabel?: string; nav?: boolean }) {
  const [site, products] = await Promise.all([getSetting("site"), listPublishedProducts()]);
  const first = products[0];
  return (
    <>
      <Header siteName={site.name} ctaHref={ctaHref ?? (first ? `/checkout/${first.slug}` : "/")} ctaLabel={ctaLabel ?? "اشترِ الآن"} nav={nav} />
      <main>{children}</main>
      <Footer site={site} products={products} />
    </>
  );
}
