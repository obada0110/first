import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronRight } from "lucide-react";
import { getProductBySlug } from "@/lib/products";
import { getSetting } from "@/lib/settings";
import { getPaymentProvider, paymentsEnabled } from "@/lib/payments";
import { formatUsd } from "@/lib/utils";
import { SiteShell } from "@/components/site/SiteShell";
import { Notice } from "@/components/ui/Toast";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = { title: "إتمام الشراء", robots: { index: false } };

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, home, site] = await Promise.all([getProductBySlug(slug), getSetting("home"), getSetting("site")]);
  if (!product) notFound();
  const enabled = paymentsEnabled();
  const provider = getPaymentProvider();

  return (
    <SiteShell nav={false} ctaHref={`/p/${product.slug}`} ctaLabel="العودة للمنتج">
      <div className="container-x py-10 sm:py-16">
        <Link href={`/p/${product.slug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink">
          <ChevronRight className="h-4 w-4" /> العودة إلى صفحة المنتج
        </Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_.9fr] lg:items-start">
          <div className="card p-6 sm:p-8">
            <h1 className="text-2xl font-black sm:text-3xl">إتمام الشراء</h1>
            <p className="mt-2 text-ink-muted">خطوة واحدة: بريدك الإلكتروني ثم الدفع.</p>
            {!enabled && (
              <div className="mt-6">
                <Notice kind="warn">
                  <b>الدفع الإلكتروني غير متاح حاليًا.</b> يمكنك تسجيل طلبك ببريدك الإلكتروني وسنبلغك فور تفعيل الدفع
                  {site.supportEmail ? (
                    <>
                      {" "}أو تواصل معنا مباشرة على <a href={`mailto:${site.supportEmail}`} className="font-bold underline" dir="ltr">{site.supportEmail}</a>.
                    </>
                  ) : (
                    "."
                  )}
                </Notice>
              </div>
            )}
            <div className="mt-6">
              <CheckoutForm slug={product.slug} paymentsEnabled={enabled} providerName={provider.displayName} priceLabel={formatUsd(product.priceCents)} />
            </div>
          </div>

          <aside className="card overflow-hidden">
            {product.coverUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.coverUrl} alt="" className="aspect-[16/9] w-full object-cover" />
            )}
            <div className="p-6">
              <div className="text-xs font-semibold text-ink-muted">ملخص الطلب</div>
              <div className="mt-2 flex items-start justify-between gap-4">
                <h2 className="text-lg font-extrabold">{product.name}</h2>
                <span className="num font-heading text-2xl font-black">{formatUsd(product.priceCents)}</span>
              </div>
              {product.tagline && <p className="mt-2 text-sm text-ink-muted">{product.tagline}</p>}
              <ul className="mt-5 space-y-2 border-t border-paper-line pt-5">
                {product.included.map((it, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {it.title}
                  </li>
                ))}
              </ul>
              <div className="mt-5 space-y-2 rounded-2xl bg-paper-soft p-4 text-xs leading-relaxed text-ink-muted">
                <p>{home.pricing.digitalNote}</p>
                <p>{home.pricing.deliveryNote}</p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </SiteShell>
  );
}
