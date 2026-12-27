import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { VideoPlayer } from "@/components/site/VideoPlayer";
import { BuyCard } from "@/components/site/BuyCard";
import { Check, ChevronLeft, KIND_ICON, REQUIREMENT_ICONS, Sparkles } from "@/components/site/icons";
import { getProductItems, getPublishedProductBySlug, ITEM_KIND_LABELS } from "@/lib/catalog";
import { getPublishedFaqs } from "@/lib/faqs";
import { getPaymentStatus } from "@/lib/payments";
import { getSettings, parseLines, parsePairs } from "@/lib/settings";
import { formatUsd } from "@/lib/utils";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ canceled?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug).catch(() => null);
  if (!product) return { title: "المنتج غير موجود" };
  return { title: product.title, description: product.tagline || undefined };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { canceled } = await searchParams;

  const [product, settings, paymentStatus] = await Promise.all([
    getPublishedProductBySlug(slug),
    getSettings(),
    Promise.resolve(getPaymentStatus()),
  ]);
  if (!product) notFound();

  const [items, faqs] = await Promise.all([getProductItems(product.id), getPublishedFaqs()]);
  const requirements = parsePairs(settings["requirements.items"]);
  const descriptionParagraphs = parseLines(product.description);

  return (
    <>
      <SiteHeader brandName={settings["brand.name"]} tagline={settings["brand.tagline"]} />
      <main>
        <section className="stage-dark text-white">
          <div className="mx-auto max-w-6xl px-5 pb-16 pt-10 md:pt-16">
            <nav aria-label="مسار التنقل" className="text-sm text-white/60">
              <Link href="/" className="hover:text-white">الرئيسية</Link>
              <span className="mx-2">/</span>
              <span className="text-white/90">{product.title}</span>
            </nav>
            <div className="mt-8 grid items-start gap-12 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="reveal">
                <span className="box-pop inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs text-white/80">
                  <Sparkles size={13} className="text-gold" /> منتج رقمي
                </span>
                <h1 className="mt-6 text-4xl font-bold leading-[1.3] tracking-tight md:text-5xl">{product.title}</h1>
                {product.tagline && <p className="mt-5 text-lg leading-8 text-white/70">{product.tagline}</p>}
                <p className="mt-6 text-3xl font-bold">{formatUsd(product.priceCents)}</p>
              </div>
              <div className="reveal reveal-d2 lg:sticky lg:top-24">
                <BuyCard
                  productSlug={product.slug}
                  productTitle={product.title}
                  priceLabel={formatUsd(product.priceCents)}
                  paymentsEnabled={paymentStatus.enabled}
                  hasFiles={product.fileCount > 0}
                  paymentStatusLabel={paymentStatus.label}
                  canceled={canceled === "1"}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="px-5 py-20">
          <div className="mx-auto grid max-w-6xl gap-14 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <h2 className="text-2xl font-bold">{settings["demo.heading"]}</h2>
              <p className="mt-3 text-sm leading-7 text-muted">{settings["demo.description"]}</p>
              <div className="mt-6">
                <VideoPlayer
                  url={product.demoVideoUrl || settings["demo.videoUrl"]}
                  title={product.title}
                  aspect="portrait"
                />
              </div>
              {descriptionParagraphs.length > 0 && (
                <div className="mt-12 space-y-4 text-base leading-8 text-ink/80">
                  <h2 className="text-2xl font-bold text-ink">عن هذه الحزمة</h2>
                  {descriptionParagraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              )}
            </div>

            <aside className="space-y-6">
              <div className="box-pop card-glow rounded-3xl border border-line bg-surface p-7">
                <h2 className="text-lg font-bold">المتطلبات</h2>
                <ul className="mt-5 space-y-4">
                  {requirements.map((item, index) => {
                    const Icon = REQUIREMENT_ICONS[index % REQUIREMENT_ICONS.length];
                    return (
                      <li key={item.title} className="flex gap-3">
                        <span className="icon-pop grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                          <Icon size={17} />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold">{item.title}</span>
                          <span className="block text-xs leading-6 text-muted">{item.text}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="box-pop rounded-3xl border border-line bg-surface p-7 text-sm leading-7 text-muted">
                <p className="flex items-start gap-3">
                  <Check size={16} className="mt-1 shrink-0 text-mint" />
                  بعد تأكيد الدفع يصلك بريد يحتوي على رابط تحميل آمن.
                </p>
                <p className="mt-3 flex items-start gap-3">
                  <Check size={16} className="mt-1 shrink-0 text-mint" />
                  لن تُعرض أي عملية شراء ناجحة قبل تأكيد الدفع من مزود الدفع.
                </p>
              </div>
            </aside>
          </div>
        </section>

        <section className="bg-surface px-5 py-20">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-2xl font-bold">محتويات الحزمة</h2>
            {items.length === 0 ? (
              <p className="mt-6 text-muted">لم تُضَف محتويات تفصيلية لهذا المنتج بعد.</p>
            ) : (
              <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => {
                  const Icon = KIND_ICON[item.kind] ?? Sparkles;
                  return (
                    <article key={item.id} className="box-pop card-glow rounded-3xl border border-line bg-paper p-6">
                      <div className="flex items-center gap-3">
                        <span className="icon-pop grid size-10 place-items-center rounded-xl bg-panel text-gold">
                          <Icon size={18} />
                        </span>
                        <span className="text-xs font-semibold text-brand">{ITEM_KIND_LABELS[item.kind]}</span>
                      </div>
                      <h3 className="mt-5 font-bold">{item.title}</h3>
                      {item.description && <p className="mt-2 text-sm leading-7 text-muted">{item.description}</p>}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="px-5 py-20">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-2xl font-bold">الأسئلة الشائعة</h2>
            <div className="box-pop mt-8 divide-y divide-line rounded-3xl border border-line bg-surface">
              {faqs.map((faq) => (
                <details key={faq.id} className="group p-6">
                  <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {faq.question}
                    <span className="text-brand transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-4 whitespace-pre-line text-sm leading-8 text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
            <Link href="/" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-brand">
              <ChevronLeft size={16} className="rtl:rotate-180" /> العودة إلى الصفحة الرئيسية
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter brandName={settings["brand.name"]} ownerName={settings["brand.owner"]} supportEmail={settings["brand.supportEmail"]} supportUrl={settings["brand.supportUrl"]} />
    </>
  );
}
