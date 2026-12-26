import Link from "next/link";
import { ExternalLink, FileText, LayoutDashboard, LogOut, Package, Plug, Settings, ShoppingBag } from "lucide-react";
import { requireAdmin } from "@/lib/auth/session";
import { getSetting } from "@/lib/settings";
import { logoutAction } from "../actions";

export const metadata = { title: "لوحة التحكم", robots: { index: false, follow: false } };

const NAV = [
  { href: "/admin", label: "نظرة عامة", icon: LayoutDashboard },
  { href: "/admin/products", label: "المنتجات", icon: Package },
  { href: "/admin/orders", label: "الطلبات", icon: ShoppingBag },
  { href: "/admin/content", label: "محتوى الصفحة", icon: FileText },
  { href: "/admin/settings", label: "الإعدادات", icon: Settings },
  { href: "/admin/integrations", label: "الدفع والبريد", icon: Plug },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const [admin, site] = await Promise.all([requireAdmin(), getSetting("site")]);
  return (
    <div className="min-h-dvh bg-paper-soft lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="border-b border-paper-line bg-white lg:sticky lg:top-0 lg:h-dvh lg:border-b-0 lg:border-s-0 lg:border-e">
        <div className="flex items-center justify-between gap-3 px-5 py-4 lg:block">
          <div>
            <div className="text-xs font-semibold text-ink-muted">لوحة التحكم</div>
            <div className="truncate font-heading text-lg font-black">{site.name}</div>
          </div>
          <Link href="/" target="_blank" className="btn-ghost !px-2 text-xs lg:mt-2 lg:!px-3">
            <ExternalLink className="h-3.5 w-3.5" /> عرض الموقع
          </Link>
        </div>
        <nav className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:pb-0" aria-label="أقسام لوحة التحكم">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="nav-link flex shrink-0 items-center gap-2.5 whitespace-nowrap !py-2.5">
              <n.icon className="h-4 w-4" /> {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden border-t border-paper-line px-5 py-4 text-xs lg:absolute lg:bottom-0 lg:block lg:w-full">
          <div className="truncate font-semibold">{admin.name}</div>
          <div className="truncate text-ink-muted" dir="ltr">{admin.email}</div>
          <form action={logoutAction} className="mt-2">
            <button className="btn-ghost !px-2 text-xs text-red-600"><LogOut className="h-3.5 w-3.5" /> تسجيل الخروج</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">{children}</div>
        <div className="px-4 pb-6 text-center text-xs text-ink-muted lg:hidden">
          <form action={logoutAction}><button className="btn-ghost text-red-600"><LogOut className="h-3.5 w-3.5" /> تسجيل الخروج</button></form>
        </div>
      </div>
    </div>
  );
}

