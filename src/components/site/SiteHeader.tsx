import Link from "next/link";

const NAV_HOME = [
  { href: "/#demo", label: "الفيديو التجريبي" },
  { href: "/#how", label: "كيف يعمل؟" },
  { href: "/#package", label: "المحتويات" },
  { href: "/#buy", label: "السعر والشراء" },
  { href: "/#faq", label: "الأسئلة" },
];

export function SiteHeader({ brandName, tagline }: { brandName: string; tagline: string }) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-ink/80 text-white backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" className="focus-ring flex items-center gap-3 rounded-lg">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-deep text-sm font-bold shadow-lg shadow-brand/40">
            ✦
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[15px] font-semibold">{brandName}</span>
            <span className="hidden text-[11px] text-white/55 sm:block">{tagline}</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
          {NAV_HOME.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="focus-ring rounded-full px-3 py-2 text-sm text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="/#buy"
            className="btn-primary focus-ring hidden rounded-full px-5 py-2.5 text-sm font-semibold text-white sm:inline-flex"
          >
            اشترِ الآن
          </a>
          <details className="group relative lg:hidden">
            <summary className="focus-ring grid size-10 cursor-pointer list-none place-items-center rounded-full border border-white/15 text-lg marker:hidden [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">☰</span>
              <span className="hidden group-open:inline">✕</span>
            </summary>
            <div className="absolute start-0 top-12 w-64 overflow-hidden rounded-2xl border border-white/10 bg-ink-soft p-2 shadow-2xl">
              {NAV_HOME.map((item) => (
                <a key={item.href} href={item.href} className="block rounded-xl px-4 py-3 text-sm text-white/80 hover:bg-white/10">
                  {item.label}
                </a>
              ))}
              <a href="/#buy" className="mt-1 block rounded-xl bg-brand px-4 py-3 text-center text-sm font-semibold">
                اشترِ الآن
              </a>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
