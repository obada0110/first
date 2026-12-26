import type { Metadata } from "next";
import "./globals.css";
import { getSetting } from "@/lib/settings";
import { resolveAppUrl } from "@/lib/app-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [site, appUrl] = await Promise.all([getSetting("site"), resolveAppUrl()]);
  return {
    metadataBase: new URL(appUrl),
    title: { default: site.tagline ? `${site.name} — ${site.tagline}` : site.name, template: `%s — ${site.name}` },
    description: site.seoDescription || site.tagline,
    openGraph: { type: "website", locale: "ar", siteName: site.name },
    robots: { index: true, follow: true },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
