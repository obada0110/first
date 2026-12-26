import Link from "next/link";
import { ArrowDown, ArrowLeft, Check, Download, Lock, Mail, PlayCircle, ShieldCheck, Zap } from "lucide-react";
import type { HomeContent } from "@/lib/settings/schema";
import type { ProductView } from "@/lib/products";
import { formatUsd } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import { Accordion } from "@/components/ui/Accordion";
import { VideoPlayer } from "@/components/ui/VideoPlayer";
import { StudioMockup } from "./StudioMockup";

type P = { home: HomeContent; product: ProductView; buyHref: string };

export function Hero({ home, product, buyHref }: P) {
  const h = home.hero;
  const hasVideo = Boolean(product.videoUrl);
  return (
    <section className="relative overflow-hidden">
      <div className="bg-grid absolute inset-0 -z-10" />
      <div className="absolute -top-40 end-1/4 -z-10 h-96 w-96 rounded-full bg-brand-200/50 blur-3xl" />
      <div className="container-x grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.1fr_.9fr] lg:py-28">
        <div className="animate-rise">
          {h.eyebrow && <span className="eyebrow mb-5">{h.eyebrow}</span>}
          <h1 className="text-4xl font-black leading-[1.2] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.18]">{h.title}</h1>
          {h.subtitle && <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-muted sm:text-xl">{h.subtitle}</p>}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href={buyHref} className="btn-primary">
              {h.primaryCta} <span className="num rounded-lg bg-white/15 px-2 py-0.5 text-sm">{formatUsd(product.priceCents)}</span>
            </Link>
            {hasVideo ? (
              <a href="#demo" className="btn-secondary">
                <PlayCircle className="h-5 w-5" /> {h.secondaryCta}
              </a>
            ) : (
              <a href="#how" className="btn-secondary">
                كيف يعمل؟ <ArrowDown className="h-4 w-4" />
              </a>
            )}
          </div>
          {h.highlights.length > 0 && (
            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-paper-line pt-6">
              {h.highlights.slice(0, 3).map((x) => (
                <div key={x.label}>
                  <dt className="font-heading text-xl font-black sm:text-2xl">{x.value}</dt>
                  <dd className="mt-1 text-xs leading-snug text-ink-muted sm:text-sm">{x.label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="animate-rise delay-2">
          <StudioMockup />
        </div>
      </div>
    </section>
  );
}

export function Demo({ home, product }: P) {
  const d = home.demo;
  return (
    <section id="demo" className="section bg-white">
      <div className="container-x">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="section-title">{d.title}</h2>
          {d.subtitle && <p className="section-sub mx-auto">{d.subtitle}</p>}
        </div>
        <div className="mx-auto mt-10 max-w-4xl">
          <VideoPlayer url={product.videoUrl} title={`فيديو تجريبي — ${product.name}`} placeholder={d.placeholder} />
        </div>
      </div>
    </section>
  );
}

export function ProblemSolution({ home }: P) {
  const s = home.problem;
  return (
    <section id="problem" className="section">
      <div className="container-x">
        <div className="max-w-3xl">
          <h2 className="section-title">{s.title}</h2>
          {s.subtitle && <p className="section-sub">{s.subtitle}</p>}
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {s.items.map((it, i) => (
            <div key={i} className="card p-6">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-red-50 text-red-600">
                <Icon name={it.icon} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-extrabold">{it.title}</h3>
              {it.description && <p className="mt-2 leading-relaxed text-ink-muted">{it.description}</p>}
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-8 rounded-3xl bg-ink p-8 text-white sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <span className="eyebrow !border-white/15 !bg-white/10 !text-glow-soft">الحل</span>
            <h3 className="mt-4 text-2xl font-black sm:text-3xl">{s.solutionTitle}</h3>
            {s.solutionText && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/75">{s.solutionText}</p>}
          </div>
          {s.solutionPoints.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {s.solutionPoints.map((p) => (
                <li key={p} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 text-sm font-semibold">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-400/20 text-emerald-300">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export function HowItWorks({ home }: P) {
  const s = home.steps;
  return (
    <section id="how" className="section bg-white">
      <div className="container-x">
        <div className="max-w-3xl">
          <h2 className="section-title">{s.title}</h2>
          {s.subtitle && <p className="section-sub">{s.subtitle}</p>}
        </div>
        <ol className="relative mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-5">
          {s.items.map((it, i) => (
            <li key={i} className="relative rounded-3xl border border-paper-line bg-paper p-6">
              <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-ink text-white">
                  <Icon name={it.icon} className="h-5 w-5" />
                </span>
                <span className="num font-heading text-3xl font-black text-brand-300">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-5 text-lg font-extrabold leading-snug">{it.title}</h3>
              {it.description && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{it.description}</p>}
              {i < s.items.length - 1 && <ArrowLeft className="absolute -start-5 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-paper-line lg:block" />}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Included({ home, product }: P) {
  const s = home.included;
  return (
    <section id="included" className="section">
      <div className="container-x">
        <div className="max-w-3xl">
          <h2 className="section-title">{s.title}</h2>
          {s.subtitle && <p className="section-sub">{s.subtitle}</p>}
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {product.included.map((it, i) => (
            <div key={i} className="card group p-6 transition hover:-translate-y-1 hover:shadow-lift">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                <Icon name={it.icon} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-extrabold">{it.title}</h3>
              {it.description && <p className="mt-2 leading-relaxed text-ink-muted">{it.description}</p>}
            </div>
          ))}
          {product.included.length === 0 && <p className="text-ink-muted">لم تُضَف محتويات بعد.</p>}
        </div>
      </div>
    </section>
  );
}

export function Audience({ home }: P) {
  const s = home.audience;
  return (
    <section id="audience" className="section bg-white">
      <div className="container-x">
        <div className="max-w-3xl">
          <h2 className="section-title">{s.title}</h2>
          {s.subtitle && <p className="section-sub">{s.subtitle}</p>}
        </div>
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {s.items.map((it, i) => (
            <li key={i} className="flex items-start gap-4 rounded-3xl border border-paper-line bg-paper p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand-700 shadow-card">
                <Icon name={it.icon} className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-extrabold">{it.title}</h3>
                {it.description && <p className="mt-1 text-sm leading-relaxed text-ink-muted">{it.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Requirements({ home, product }: P) {
  const s = home.requirements;
  if (product.requirements.length === 0) return null;
  return (
    <section id="requirements" className="section">
      <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-start">
        <div>
          <h2 className="section-title">{s.title}</h2>
          {s.subtitle && <p className="section-sub">{s.subtitle}</p>}
        </div>
        <ul className="grid gap-3">
          {product.requirements.map((r, i) => (
            <li key={i} className="flex items-start gap-4 rounded-2xl border border-paper-line bg-white p-5">
              <span className="num grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-black text-white">{i + 1}</span>
              <div>
                <div className="font-extrabold">{r.title}</div>
                {r.description && <p className="mt-1 text-sm text-ink-muted">{r.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Pricing({ home, product, buyHref }: P) {
  const s = home.pricing;
  return (
    <section id="pricing" className="section bg-white">
      <div className="container-x">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="section-title">{s.title}</h2>
          {s.subtitle && <p className="section-sub mx-auto">{s.subtitle}</p>}
        </div>
        <div className="mx-auto mt-12 max-w-4xl overflow-hidden rounded-[2rem] border border-ink bg-ink text-white shadow-hard">
          <div className="grid lg:grid-cols-[1.1fr_.9fr]">
            <div className="p-8 sm:p-10">
              {product.badge && <span className="eyebrow !border-white/15 !bg-white/10 !text-glow-soft">{product.badge}</span>}
              <h3 className="mt-4 text-2xl font-black sm:text-3xl">{product.name}</h3>
              {product.tagline && <p className="mt-3 leading-relaxed text-white/70">{product.tagline}</p>}
              <ul className="mt-6 space-y-3">
                {product.included.map((it, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm sm:text-base">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-400/20 text-emerald-300">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{it.title}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col justify-between border-t border-white/10 bg-white/5 p-8 sm:p-10 lg:border-s lg:border-t-0">
              <div>
                <div className="text-sm font-semibold text-white/60">دفعة واحدة</div>
                <div className="num mt-1 font-heading text-6xl font-black">{formatUsd(product.priceCents)}</div>
                <div className="mt-1 text-xs text-white/50">بالدولار الأمريكي · منتج رقمي</div>
              </div>
              <Link href={buyHref} className="btn-brand mt-8 w-full !py-4 text-lg">
                {s.buttonLabel} <ArrowLeft className="h-5 w-5" />
              </Link>
              <ul className="mt-6 space-y-2.5 text-xs leading-relaxed text-white/60">
                <li className="flex items-start gap-2"><Download className="mt-0.5 h-3.5 w-3.5 shrink-0" />{s.digitalNote}</li>
                <li className="flex items-start gap-2"><Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />{s.deliveryNote}</li>
                <li className="flex items-start gap-2"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />الدفع يتم عبر بوابة دفع خارجية آمنة؛ لا نخزّن بيانات بطاقتك.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FAQ({ home }: P) {
  const s = home.faq;
  return (
    <section id="faq" className="section">
      <div className="container-x grid gap-10 lg:grid-cols-[.8fr_1.4fr]">
        <div>
          <h2 className="section-title">{s.title}</h2>
          {s.subtitle && <p className="section-sub">{s.subtitle}</p>}
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="chip"><ShieldCheck className="h-3.5 w-3.5" /> روابط تحميل آمنة</span>
            <span className="chip"><Zap className="h-3.5 w-3.5" /> تسليم فوري بعد الدفع</span>
          </div>
        </div>
        <Accordion items={s.items} />
      </div>
    </section>
  );
}

export function FinalCta({ home, product, buyHref }: P) {
  const s = home.finalCta;
  return (
    <section className="section bg-white">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-600 via-brand-700 to-ink px-8 py-14 text-center text-white sm:px-12">
          <div className="absolute -end-20 -top-20 h-64 w-64 rounded-full bg-glow/30 blur-3xl" />
          <h2 className="relative text-3xl font-black sm:text-4xl">{s.title}</h2>
          {s.subtitle && <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/80">{s.subtitle}</p>}
          <Link href={buyHref} className="btn relative mt-8 bg-white text-ink hover:-translate-y-0.5 hover:bg-glow-soft">
            {home.hero.primaryCta} <span className="num rounded-lg bg-ink/10 px-2 py-0.5 text-sm">{formatUsd(product.priceCents)}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

/** شبكة المنتجات (تظهر عند وجود أكثر من منتج منشور) */
export function ProductsGrid({ products, currentId }: { products: ProductView[]; currentId?: string }) {
  const list = products.filter((p) => p.id !== currentId);
  if (list.length === 0) return null;
  return (
    <section id="products" className="section">
      <div className="container-x">
        <h2 className="section-title">{currentId ? "منتجات أخرى" : "المنتجات"}</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <Link key={p.id} href={`/p/${p.slug}`} className="card group overflow-hidden transition hover:-translate-y-1 hover:shadow-lift">
              <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-brand-100 to-glow-soft/50">
                {p.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverUrl} alt={p.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                ) : (
                  <div className="grid h-full w-full place-items-center font-heading text-2xl font-black text-brand-700/60">{p.name}</div>
                )}
                {p.badge && <span className="absolute start-3 top-3 rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">{p.badge}</span>}
              </div>
              <div className="p-5">
                <h3 className="text-lg font-extrabold">{p.name}</h3>
                {p.tagline && <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{p.tagline}</p>}
                <div className="mt-4 flex items-center justify-between">
                  <span className="num font-heading text-xl font-black">{formatUsd(p.priceCents)}</span>
                  <span className="text-sm font-bold text-brand-700">التفاصيل والشراء ←</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
