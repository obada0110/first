import Link from "next/link";
import { getSetting } from "@/lib/settings";
import { listPublishedProducts } from "@/lib/products";
import { SiteShell } from "@/components/site/SiteShell";
import { LandingPage } from "@/components/site/LandingPage";

export default async function HomePage() {
  const [home, products] = await Promise.all([getSetting("home"), listPublishedProducts()]);
  const featured = products[0];
  return (
    <SiteShell ctaHref={featured ? `/checkout/${featured.slug}` : "/admin"} ctaLabel={featured ? home.hero.primaryCta : "لوحة التحكم"} nav={Boolean(featured)}>
      {featured ? (
        <LandingPage home={home} product={featured} products={products} />
      ) : (
        <section className="container-x py-32 text-center">
          <h1 className="text-3xl font-black">لا توجد منتجات منشورة بعد</h1>
          <p className="mt-3 text-ink-muted">أضف منتجًا وانشره من لوحة التحكم لتظهر صفحة البيع هنا.</p>
          <Link href="/admin" className="btn-primary mt-8">الدخول إلى لوحة التحكم</Link>
        </section>
      )}
    </SiteShell>
  );
}
