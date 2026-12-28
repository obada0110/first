import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { getSettings } from "@/lib/settings";
import { SiteEnhancements } from "@/components/site/SiteEnhancements";

/** يطبّق المظهر المحفوظ قبل أول رسم لتفادي الوميض، وإن لم يوجد يتبع إعداد الجهاز */
const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem("theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.dataset.theme=d?"dark":"light";}catch(e){}document.documentElement.classList.add("js-ready");})();`;

export async function generateMetadata(): Promise<Metadata> {
  let name = "منصة المنتجات الرقمية";
  let tagline = "حزم رقمية لصناعة الفيديوهات بالذكاء الاصطناعي";
  try {
    const settings = await getSettings();
    name = settings["brand.name"] || name;
    tagline = settings["brand.tagline"] || tagline;
  } catch {
    // في حال عدم توفر قاعدة البيانات أثناء البناء نستخدم القيم الافتراضية
  }
  return {
    title: { default: name, template: `%s | ${name}` },
    description: tagline,
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* الخط يُحمَّل من Google Fonts. next/font/google يحتاج الوصول إلى googleapis أثناء البناء، لذلك نُبقي الرابط المباشر */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- خط عربي مُحمَّل بعلامة link عمداً */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased">
        {children}
        <SiteEnhancements />
      </body>
    </html>
  );
}
