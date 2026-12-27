import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { getSettings } from "@/lib/settings";

export default async function NotFound() {
  const settings = await getSettings();
  return (
    <>
      <SiteHeader brandName={settings["brand.name"]} tagline={settings["brand.tagline"]} />
      <main className="px-5 py-24 text-center md:py-32">
        <p className="text-sm font-medium text-brand">خطأ 404</p>
        <h1 className="font-display mt-3 text-3xl md:text-4xl">الصفحة غير موجودة</h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-8 text-muted">
          الرابط غير صحيح، أو أن الصفحة نُقلت أو حُذفت.
        </p>
        <Link
          href="/"
          className="gold-edge btn-primary focus-ring mt-8 inline-flex rounded-2xl px-7 py-3.5 text-sm font-semibold text-white"
        >
          العودة إلى الرئيسية
        </Link>
      </main>
      <SiteFooter
        brandName={settings["brand.name"]}
        ownerName={settings["brand.owner"]}
        supportEmail={settings["brand.supportEmail"]}
        supportUrl={settings["brand.supportUrl"]}
      />
    </>
  );
}
