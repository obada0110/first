import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { getSetting } from "@/lib/settings";
import { SiteShell } from "@/components/site/SiteShell";
import { Notice } from "@/components/ui/Toast";

export const metadata: Metadata = { title: "التواصل والدعم" };

export default async function ContactPage() {
  const site = await getSetting("site");
  return (
    <SiteShell nav={false}>
      <div className="container-x max-w-2xl py-14 sm:py-20">
        <h1 className="text-3xl font-black sm:text-4xl">التواصل والدعم</h1>
        <p className="mt-3 leading-relaxed text-ink-muted">واجهت مشكلة في الشراء أو التحميل؟ اذكر رقم طلبك وبريدك الذي اشتريت به، ونرد عليك في أقرب وقت.</p>
        <div className="card mt-8 p-6">
          {site.supportEmail ? (
            <a href={`mailto:${site.supportEmail}`} className="flex items-center gap-3 text-lg font-bold text-brand-700 hover:underline">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50"><Mail className="h-5 w-5" /></span>
              <span dir="ltr">{site.supportEmail}</span>
            </a>
          ) : (
            <Notice kind="warn">لم تُضَف وسيلة تواصل بعد. (يضبطها المدير من لوحة التحكم ← الإعدادات.)</Notice>
          )}
          {site.socialLinks.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-3 border-t border-paper-line pt-5">
              {site.socialLinks.map((l) => (
                <li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer" className="chip hover:bg-brand-50 hover:text-brand-700">{l.label} ↗</a></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
