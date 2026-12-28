import Image from "next/image";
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
      <div className="relative mx-auto grid h-[4.25rem] max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-5">
        <Link href="/" className="focus-ring col-start-1 row-start-1 flex min-w-0 items-center justify-self-start gap-3 rounded-lg">
          <span className="flex min-w-0 flex-col items-end leading-tight">
            <BrandName name={brandName} className="truncate text-lg md:text-xl" />
            <span className="hidden text-[11px] text-white/55 sm:block">{tagline}</span>
          </span>
          <span className="icon-pop grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl">
            <Image src="/brand/logo.png" alt="" width={44} height={44} priority className="size-full object-cover" />
          </span>
        </Link>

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

        <div className="col-start-3 row-start-1 flex items-center justify-self-end gap-2 pl-14 lg:pl-0">
          <ThemeToggle />
          <Link
            href="/#buy"
            className="gold-edge btn-primary focus-ring hidden rounded-full px-5 py-2.5 text-sm font-semibold text-white sm:inline-flex"
          >
            شراء الآن
          </Link>
        </div>

        {/* زر القائمة في أقصى اليسار أعلى الترويسة (الجوال فقط) */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2 lg:hidden">
          <MobileMenu items={NAV_HOME} ctaHref="/#buy" ctaLabel="شراء الآن" />
        </div>
      </div>
    </header>
  );
}
