import type { HomeContent } from "@/lib/settings/schema";
import type { ProductView } from "@/lib/products";
import { Audience, Demo, FAQ, FinalCta, Hero, HowItWorks, Included, Pricing, ProblemSolution, ProductsGrid, Requirements } from "./Sections";

/** صفحة البيع الكاملة — تُستخدم للرئيسية ولصفحة كل منتج */
export function LandingPage({ home, product, products }: { home: HomeContent; product: ProductView; products: ProductView[] }) {
  const buyHref = `/checkout/${product.slug}`;
  const p = { home, product, buyHref };
  return (
    <>
      <Hero {...p} />
      <Demo {...p} />
      <ProblemSolution {...p} />
      <HowItWorks {...p} />
      <Included {...p} />
      <Audience {...p} />
      <Requirements {...p} />
      <Pricing {...p} />
      <FAQ {...p} />
      <ProductsGrid products={products} currentId={product.id} />
      <FinalCta {...p} />
    </>
  );
}
