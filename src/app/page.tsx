import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { VideoPlayer } from "@/components/site/VideoPlayer";
import { BuyCard } from "@/components/site/BuyCard";
import { MobileBuyBar } from "@/components/site/MobileBuyBar";
import {
  AUDIENCE_ICONS,
  Check,
  ChevronLeft,
  HOW_ICONS,
  KIND_ICON,
  PROBLEM_ICONS,
  REQUIREMENT_ICONS,
  Sparkles,
  Mic,
} from "@/components/site/icons";
import { getPublishedProducts, getProductItems, ITEM_KIND_LABELS } from "@/lib/catalog";
import { getSettings, parseLines, parsePairs } from "@/lib/settings";
import { getPaymentStatus } from "@/lib/payments";
import { getPublishedFaqs } from "@/lib/faqs";
import { formatUsd } from "@/lib/utils";

export const dynamic = "force-dynamic";

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3.5 py-1.5 text-xs font-semibold text-brand">
      {children}
    </p>
  );
}

function SectionTitle({ eyebrow, title, text }: { eyebrow?: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-5 text-3xl font-bold leading-[1.35] tracking-tight md:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-base leading-8 text-muted">{text}</p>}
    </div>
  );
}

function HeroPipeline() {
  const stages = ["الفكرة", "السيناريو", "تقسيم المشاهد", "البرومبتات", "الفيديو النهائي"];
  return (
    <div className="float-slow relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 rounded-[40px] bg-gradient-to-br from-brand/40 via-transparent to-gold/20 blur-3xl" />
      <div className="relative rounded-[32px] border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between text-xs text-white/60">
          <span className="flex items-center gap-2">
            <span className="live-dot size-2 rounded-full bg-mint" /> سير العمل
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-1">Claude</span>
        </div>
        <ol className="mt-6 space-y-3">
          {stages.map((stage, index) => (
            <li key={stage} className="box-pop flex items-center gap-4 rounded-2xl bg-white/[0.06] px-4 py-3">
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-xl text-sm font-bold ${
                  index === stages.length - 1 ? "bg-gold text-stage" : "bg-brand/80 text-white"
                }`}
              >
                {index + 1}
              </span>
              <span className="flex-1 text-sm font-medium text-white/90">{stage}</span>
              {index < stages.length - 1 ? (
                <Check size={16} className="text-mint" />
              ) : (
                <Sparkles size={16} className="text-gold" />
              )}
            </li>
          ))}
        </ol>
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-white/20 px-4 py-3 text-sm text-white/75">
          <Mic size={16} className="shrink-0 text-gold" />
          <span>التعليق الصوتي تنشئه بنفسك عبر ElevenLabs</span>
        </div>
        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="flow-line h-full w-full rounded-full bg-gradient-to-r from-brand via-brand to-gold" />
        </div>
      </div>
    </div>
  );
}

export default async function HomePage() {
  const [settings, allProducts, faqs, paymentStatus] = await Promise.all([
    getSettings(),
    getPublishedProducts(),
    getPublishedFaqs(),
    Promise.resolve(getPaymentStatus()),
  ]);

  const featured = allProducts[0] ?? null;
  const featuredItems = featured ? await getProductItems(featured.id) : [];
  const brand = settings["brand.name"];
  const supportEmail = settings["brand.supportEmail"];
  const supportUrl = settings["brand.supportUrl"];
  const problems = parsePairs(settings["problem.items"]);
  const steps = parsePairs(settings["how.items"]);
  const audience = parseLines(settings["audience.items"]);
  const requirements = parsePairs(settings["requirements.items"]);

  return (
    <>
      <SiteHeader brandName={brand} tagline={settings["brand.tagline"]} />

      <main>
        {/* 1. الواجهة الرئيسية */}
        <section className="stage-dark relative overflow-hidden text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-16 md:pt-24 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28">
            <div className="reveal">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-white/80">
                <Sparkles size={13} className="text-gold" /> {settings["hero.badge"]}
              </span>
              <h1 className="mt-6 text-4xl font-bold leading-[1.3] tracking-tight md:text-5xl lg:text-[3.4rem]">
                {settings["hero.title"]}
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-white/70 md:text-lg">{settings["hero.subtitle"]}</p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a
                  href={featured ? "#buy" : "#demo"}
                  className="btn-primary focus-ring inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 text-base font-semibold text-white"
                >
                  {settings["hero.primaryCta"]} {featured && <span dir="ltr">· {formatUsd(featured.priceCents)}</span>}
                  <ChevronLeft size={18} className="rtl:rotate-180" />
                </a>
                <a
                  href="#demo"
                  className="box-pop focus-ring inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 px-7 py-4 text-base font-medium text-white transition hover:bg-white/10"
                >
                  {settings["hero.secondaryCta"]}
                </a>
              </div>

              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/65">
                <li className="flex items-center gap-2"><Check size={15} className="text-mint" /> منتج رقمي فوري</li>
                <li className="flex items-center gap-2"><Check size={15} className="text-mint" /> خطوات منظمة للمبتدئين</li>
                <li className="flex items-center gap-2"><Check size={15} className="text-mint" /> يعمل مع Claude وElevenLabs</li>
              </ul>
            </div>
            <div className="reveal reveal-d2">
              <HeroPipeline />
            </div>
          </div>
        </section>

        {/* 2. فيديو العرض التجريبي */}
        <section id="demo" className="scroll-mt-24 px-5 py-20 md:py-28">
          <div className="mx-auto max-w-5xl">
            <SectionTitle title={settings["demo.heading"]} text={settings["demo.description"]} />
            <div className="mt-12">
              <VideoPlayer url={settings["demo.videoUrl"]} title={settings["demo.heading"]} aspect="portrait" />
            </div>
          </div>
        </section>

        {/* 3. المشكلة والحل */}
        <section id="problem" className="scroll-mt-24 bg-surface px-5 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <SectionTitle eyebrow="المشكلة" title={settings["problem.heading"]} />
            <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-5">
              {problems.map((item, index) => {
                const Icon = PROBLEM_ICONS[index % PROBLEM_ICONS.length];
                return (
                  <article key={item.title} className="box-pop card-glow rounded-3xl border border-line bg-paper p-6">
                    <span className="icon-pop grid size-11 place-items-center rounded-2xl bg-panel text-gold">
                      <Icon size={20} />
                    </span>
                    <h3 className="mt-5 text-base font-bold leading-7">{item.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-muted">{item.text}</p>
                  </article>
                );
              })}
            </div>

            <div className="mt-14 overflow-hidden rounded-[32px] bg-panel p-8 text-white md:p-12">
              <div className="grid gap-8 md:grid-cols-[auto_1fr] md:items-center">
                <span className="icon-pop grid size-16 place-items-center rounded-3xl bg-gradient-to-br from-brand to-brand-deep">
                  <Sparkles size={28} />
                </span>
                <div>
                  <h3 className="text-2xl font-bold">{settings["solution.heading"]}</h3>
                  <p className="mt-3 max-w-3xl text-base leading-8 text-white/70">{settings["solution.text"]}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. كيف يعمل المنتج؟ */}
        <section id="how" className="scroll-mt-24 px-5 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <SectionTitle eyebrow="سير العمل" title={settings["how.heading"]} />
            <ol className="relative mt-16 grid gap-6 md:grid-cols-5">
              {steps.map((step, index) => {
                const Icon = HOW_ICONS[index % HOW_ICONS.length];
                return (
                  <li key={step.title} className="box-pop relative rounded-3xl border border-line bg-surface p-6">
                    <div className="flex items-center justify-between">
                      <span className="icon-pop grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
                        <Icon size={22} />
                      </span>
                      <span className="text-4xl font-bold text-ink/10">{String(index + 1).padStart(2, "0")}</span>
                    </div>
                    <h3 className="mt-6 text-base font-bold leading-7">{step.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-muted">{step.text}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* 5. محتويات الحزمة */}
        <section id="package" className="scroll-mt-24 bg-surface px-5 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <SectionTitle eyebrow="محتويات الحزمة" title={settings["package.heading"]} text={settings["package.description"]} />
            {featuredItems.length > 0 ? (
              <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {featuredItems.map((item) => {
                  const Icon = KIND_ICON[item.kind] ?? Sparkles;
                  return (
                    <article key={item.id} className="box-pop card-glow rounded-3xl border border-line bg-paper p-6">
                      <div className="flex items-center gap-3">
                        <span className="icon-pop grid size-10 place-items-center rounded-xl bg-panel text-gold">
                          <Icon size={18} />
                        </span>
                        <span className="text-xs font-semibold text-brand">{ITEM_KIND_LABELS[item.kind]}</span>
                      </div>
                      <h3 className="mt-5 text-base font-bold">{item.title}</h3>
                      {item.description && <p className="mt-2 text-sm leading-7 text-muted">{item.description}</p>}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-14 text-center text-muted">لم تُضَف محتويات للحزمة بعد.</p>
            )}
          </div>
        </section>

        {/* 6. لمن هذا المنتج؟ */}
        <section className="px-5 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <SectionTitle title={settings["audience.heading"]} />
            <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {audience.map((line, index) => {
                const Icon = AUDIENCE_ICONS[index % AUDIENCE_ICONS.length];
                return (
                  <div key={line} className="box-pop flex items-start gap-4 rounded-3xl border border-line bg-surface p-6">
                    <span className="icon-pop grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                      <Icon size={18} />
                    </span>
                    <p className="pt-1.5 text-sm font-medium leading-7">{line}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. المتطلبات */}
        <section className="bg-surface px-5 py-20 md:py-28">
          <div className="mx-auto max-w-6xl">
            <SectionTitle eyebrow="المتطلبات" title={settings["requirements.heading"]} />
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              {requirements.map((item, index) => {
                const Icon = REQUIREMENT_ICONS[index % REQUIREMENT_ICONS.length];
                return (
                  <div key={item.title} className="box-pop rounded-3xl border border-line bg-paper p-7">
                    <Icon size={22} className="icon-pop text-brand" />
                    <h3 className="mt-5 text-lg font-bold">{item.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-muted">{item.text}</p>
                  </div>
                );
              })}
            </div>
            <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-6 text-muted">
              الحزمة لا تتضمن اشتراكات الأدوات الخارجية. تتحمل أنت مسؤولية الاشتراك في الأدوات المذكورة وفق شروطها.
            </p>
          </div>
        </section>

        {/* 8. السعر والشراء */}
        <section id="buy" className="scroll-mt-24 px-5 py-20 md:py-28">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-start">
            <div className="lg:pt-6">
              <Eyebrow>السعر والشراء</Eyebrow>
              <h2 className="mt-5 text-3xl font-bold leading-[1.35] md:text-4xl">
                {featured ? featured.title : "المنتج الأول قريباً"}
              </h2>
              <p className="mt-4 max-w-xl text-base leading-8 text-muted">
                {featured?.description || featured?.tagline || "سيظهر هنا وصف المنتج وتفاصيله من لوحة التحكم."}
              </p>
              {featured && (
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href={`/products/${featured.slug}`}
                    className="box-pop focus-ring inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-5 py-3 text-sm font-semibold hover:border-brand"
                  >
                    تفاصيل المنتج الكاملة <ChevronLeft size={16} className="rtl:rotate-180" />
                  </Link>
                </div>
              )}
            </div>
            {featured ? (
              <BuyCard
                productSlug={featured.slug}
                productTitle={featured.title}
                priceLabel={formatUsd(featured.priceCents)}
                paymentsEnabled={paymentStatus.enabled}
                hasFiles={featured.fileCount > 0}
                paymentStatusLabel={paymentStatus.label}
              />
            ) : (
              <div className="rounded-[28px] border border-dashed border-line p-8 text-center text-muted">
                لا توجد منتجات منشورة حالياً.
              </div>
            )}
          </div>

          {allProducts.length > 1 && (
            <div className="mx-auto mt-20 max-w-6xl">
              <h3 className="text-xl font-bold">{settings["products.heading"]}</h3>
              <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {allProducts.map((product) => (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    className="box-pop card-glow focus-ring group rounded-3xl border border-line bg-surface p-6 transition hover:-translate-y-1"
                  >
                    <p className="text-sm text-muted">{product.tagline}</p>
                    <h4 className="mt-2 text-lg font-bold">{product.title}</h4>
                    <p className="mt-6 flex items-center justify-between text-sm">
                      <span className="font-bold">{formatUsd(product.priceCents)}</span>
                      <span className="text-brand">عرض المنتج</span>
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 9. الأسئلة الشائعة */}
        <section id="faq" className="scroll-mt-24 bg-surface px-5 py-20 md:py-28">
          <div className="mx-auto max-w-3xl">
            <SectionTitle title={settings["faq.heading"]} />
            <div className="box-pop mt-12 divide-y divide-line rounded-3xl border border-line bg-paper">
              {faqs.length === 0 && <p className="p-6 text-center text-muted">لا توجد أسئلة منشورة حالياً.</p>}
              {faqs.map((faq) => (
                <details key={faq.id} className="group p-6 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold">
                    {faq.question}
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-brand transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-4 whitespace-pre-line text-sm leading-8 text-muted">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {featured && <MobileBuyBar priceLabel={formatUsd(featured.priceCents)} buttonLabel={settings["hero.primaryCta"]} />}
      <SiteFooter brandName={brand} ownerName={settings["brand.owner"]} supportEmail={supportEmail} supportUrl={supportUrl} />
    </>
  );
}
