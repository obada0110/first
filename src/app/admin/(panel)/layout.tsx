import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { LogoutButton } from "@/components/admin/LoginForm";
import { getCurrentAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "الإحصائيات" },
  { href: "/admin/products", label: "المنتجات" },
  { href: "/admin/orders", label: "الطلبات" },
  { href: "/admin/reservations", label: "الحجوزات" },
  { href: "/admin/site", label: "محتوى الموقع" },
  { href: "/admin/faqs", label: "الأسئلة الشائعة" },
];

/** حماية كل صفحات لوحة التحكم: الوصول فقط لمدير مصرح له بجلسة موقّعة */
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  const settings = await getSettings();

  return (
    <div className="min-h-screen bg-paper lg:flex">
      <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-s">
        <div className="flex items-center justify-between gap-3 p-5 lg:flex-col lg:items-stretch lg:gap-8 lg:p-6">
          <div>
            <p className="text-sm font-bold">{settings["brand.name"]}</p>
            <p className="text-xs text-muted" dir="ltr">{admin.email}</p>
          </div>
          <nav aria-label="قائمة لوحة التحكم" className="flex gap-1 overflow-x-auto lg:flex-col">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="focus-ring whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium text-ink/75 transition hover:bg-brand-soft hover:text-brand"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="hidden lg:mt-auto lg:block">
            <LogoutButton />
          </div>
          <div className="lg:hidden">
            <LogoutButton />
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-10">{children}</main>
    </div>
  );
}
