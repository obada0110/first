import Link from "next/link";
import { BrandName } from "@/components/site/BrandName";
import { MobileMenu } from "@/components/site/MobileMenu";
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
      <div className="mx-auto grid h-[4.25rem] max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-5">
        <Link href="/" className="focus-ring icon-pop flex min-w-0 items-center col-start-1 row-start-1 justify-self-start gap-3 rounded-lg">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-deep text-base font-bold shadow-lg shadow-brand/40">
            ✦
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <BrandName name={brandName} className="truncate text-lg md:text-xl" />
            <span className="hidden text-[11px] text-white/55 sm:block">{tagline}</span>
          </span>
        </Link>

        <div className="col-start-2 row-start-1 justify-self-center">
          <MobileMenu items={NAV_HOME} ctaHref="/#buy" ctaLabel="اشترِ الآن" />
        </div>

        <nav className="col-start-2 row-start-1 hidden items-center justify-self-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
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

        <div className="col-start-3 row-start-1 flex items-center justify-self-end gap-2">
          <ThemeToggle />
          <Link
            href="/#buy"
            className="icon-pop btn-primary focus-ring hidden rounded-full px-5 py-2.5 text-sm font-semibold text-white sm:inline-flex"
          >
            اشترِ الآن
          </Link>
        </div>
      </div>
    </header>
  );
}
