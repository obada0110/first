import Link from "next/link";
import { BrandName } from "@/components/site/BrandName";
import { ThemeToggle } from "@/components/site/ThemeToggle";

const NAV_HOME = [
  { href: "/#demo", label: "الفيديو التجريبي" },
  { href: "/#how", label: "كيف يعمل؟" },
  { href: "/#package", label: "المحتويات" },
  { href: "/#buy", label: "السعر والشراء" },
  { href: "/#faq", label: "الأسئلة" },
];

export function SiteHeader({ brandName, tagline }: { brandName: string; tagline: string }) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-stage/85 text-white backdrop-blur-xl">
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" className="focus-ring icon-pop flex min-w-0 items-center gap-3 rounded-lg">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-deep text-base font-bold shadow-lg shadow-brand/40">
            ✦
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <BrandName name={brandName} className="truncate text-lg md:text-xl" />
            <span className="hidden text-[11px] text-white/55 sm:block">{tagline}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
          {NAV_HOME.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="focus-ring box-pop rounded-full px-3 py-2 text-sm text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/#buy"
            className="btn-primary focus-ring hidden rounded-full px-5 py-2.5 text-sm font-semibold text-white sm:inline-flex"
          >
            اشترِ الآن
          </Link>
          <details className="group relative lg:hidden">
            <summary className="focus-ring grid size-10 cursor-pointer list-none place-items-center rounded-full border border-white/15 text-lg marker:hidden [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">☰</span>
              <span className="hidden group-open:inline">✕</span>
            </summary>
            <div className="absolute start-0 top-12 w-64 overflow-hidden rounded-2xl border border-white/10 bg-stage-soft p-2 shadow-2xl">
              {NAV_HOME.map((item) => (
                <Link key={item.href} href={item.href} className="block rounded-xl px-4 py-3 text-sm text-white/80 hover:bg-white/10">
                  {item.label}
                </Link>
              ))}
              <Link href="/#buy" className="mt-1 block rounded-xl bg-brand px-4 py-3 text-center text-sm font-semibold">
                اشترِ الآن
              </Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
