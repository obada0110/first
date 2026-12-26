import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { getSettings } from "@/lib/settings";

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
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
