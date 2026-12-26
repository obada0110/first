import Link from "next/link";
import { Clapperboard } from "lucide-react";

export function Header({ siteName, ctaHref, ctaLabel, nav = true }: { siteName: string; ctaHref: string; ctaLabel: string; nav?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-paper-line/70 bg-paper/80 backdrop-blur-md">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 font-heading text-lg font-black">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-white">
            <Clapperboard className="h-5 w-5" />
          </span>
          <span className="truncate">{siteName}</span>
        </Link>
        {nav && (
          <nav className="hidden items-center gap-1 md:flex" aria-label="الأقسام">
            <a href="#how" className="nav-link">كيف يعمل</a>
            <a href="#included" className="nav-link">المحتويات</a>
            <a href="#pricing" className="nav-link">السعر</a>
            <a href="#faq" className="nav-link">الأسئلة</a>
          </nav>
        )}
        <Link href={ctaHref} className="btn-primary btn-sm !rounded-xl">
          {ctaLabel}
        </Link>
      </div>
    </header>
  );
}
