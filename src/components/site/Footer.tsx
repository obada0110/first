import Link from "next/link";
import type { SiteSettings } from "@/lib/settings/schema";
import type { ProductView } from "@/lib/products";

export function Footer({ site, products }: { site: SiteSettings; products: ProductView[] }) {
  return (
    <footer className="border-t border-paper-line bg-white">
      <div className="container-x grid gap-10 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="font-heading text-xl font-black">{site.name}</div>
          {site.tagline && <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">{site.tagline}</p>}
          {site.socialLinks.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-3">
              {site.socialLinks.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-700 hover:underline">
                    {l.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <div className="mb-3 text-sm font-bold">الصفحات</div>
          <ul className="space-y-2 text-sm text-ink-muted">
            <li><Link href="/" className="hover:text-ink">الرئيسية</Link></li>
            {products.map((p) => (
              <li key={p.id}><Link href={`/p/${p.slug}`} className="hover:text-ink">{p.name}</Link></li>
            ))}
            <li><Link href="/contact" className="hover:text-ink">التواصل والدعم</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-bold">السياسات</div>
          <ul className="space-y-2 text-sm text-ink-muted">
            <li><Link href="/privacy" className="hover:text-ink">سياسة الخصوصية</Link></li>
            <li><Link href="/terms" className="hover:text-ink">شروط الاستخدام</Link></li>
            <li><Link href="/refund" className="hover:text-ink">سياسة الاسترداد</Link></li>
          </ul>
          <div className="mt-6 mb-3 text-sm font-bold">الدعم</div>
          {site.supportEmail ? (
            <a href={`mailto:${site.supportEmail}`} className="text-sm text-brand-700 hover:underline" dir="ltr">{site.supportEmail}</a>
          ) : (
            <Link href="/contact" className="text-sm text-ink-muted hover:text-ink">صفحة التواصل</Link>
          )}
        </div>
      </div>
      <div className="border-t border-paper-line">
        <div className="container-x flex flex-col gap-2 py-5 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© <span className="num">{new Date().getFullYear()}</span> {site.name}. جميع الحقوق محفوظة.</span>
          {site.disclaimer && <span className="max-w-xl">{site.disclaimer}</span>}
        </div>
      </div>
    </footer>
  );
}
