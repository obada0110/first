import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ReserveForm } from "@/components/site/ReserveForm";
import { ChevronLeft } from "lucide-react";
import { getPublishedProductBySlug } from "@/lib/catalog";
import { getPaymentStatus } from "@/lib/payments";
import { getSettings } from "@/lib/settings";
import { formatUsd } from "@/lib/utils";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug).catch(() => null);
  return { title: product ? `شراء ${product.title}` : "الصفحة غير متاحة" };
}

export default async function ReservePage({ params }: Props) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getPublishedProductBySlug(slug), getSettings()]);
  if (!product) notFound();

  // إذا كان الشراء الفعلي متاحاً فلا معنى للحجز: يُحوَّل الزائر إلى صفحة المنتج
  const payment = getPaymentStatus();
  if (payment.enabled && product.fileCount > 0) redirect(`/products/${product.slug}`);

  return (
    <>
      <SiteHeader brandName={settings["brand.name"]} tagline={settings["brand.tagline"]} />
      <main className="px-5 py-16 md:py-24">
        <div className="mx-auto grid max-w-4xl gap-10 md:grid-cols-[1fr_1.1fr] md:items-start">
          <section>
            <nav aria-label="مسار التنقل" className="text-sm text-muted">
              <Link href={`/products/${product.slug}`} className="focus-ring inline-flex items-center gap-1 rounded-lg hover:text-brand">
                <ChevronLeft size={14} className="rtl:rotate-180" /> العودة إلى المنتج
              </Link>
            </nav>
            <p className="mt-8 text-sm font-medium text-brand">شراء الآن</p>
            <h1 className="font-display mt-3 text-3xl leading-[1.35] md:text-4xl">
              {product.title}
            </h1>
            <p className="mt-4 text-lg font-bold" dir="ltr">
              {formatUsd(product.priceCents)} <span className="text-sm font-normal text-muted">· دولار أمريكي</span>
            </p>
            <p className="mt-6 text-sm leading-8 text-muted">
              وسيلة الدفع لم تُفعَّل بعد، لذلك لا يمكن إتمام الشراء الآن. سجّل بريدك، ولن يُخصم أي مبلغ إلا بعد أن يكتمل الدفع فعلياً.
            </p>
          </section>

          <section className="box-pop card-glow rounded-[28px] border border-line bg-surface p-7 md:p-8">
            <ReserveForm productSlug={product.slug} productTitle={product.title} />
          </section>
        </div>
      </main>
      <SiteFooter brandName={settings["brand.name"]} ownerName={settings["brand.owner"]} supportEmail={settings["brand.supportEmail"]} supportUrl={settings["brand.supportUrl"]} />
    </>
  );
}
