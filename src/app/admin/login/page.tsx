import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getCurrentAdmin, getSessionSecret } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "تسجيل دخول المدير" };

export default async function AdminLoginPage() {
  const admin = await getCurrentAdmin();
  if (admin) redirect("/admin");
  const settings = await getSettings();

  return (
    <main className="stage-dark grid min-h-screen place-items-center px-5 py-16 text-white">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-brand to-brand-deep text-xl font-bold shadow-xl shadow-brand/40">
            ✦
          </span>
          <h1 className="mt-5 text-2xl font-bold">لوحة التحكم</h1>
          <p className="mt-2 text-sm text-white/60">{settings["brand.name"]} · للمدير المصرح له فقط</p>
        </div>
        <div className="rounded-[28px] bg-surface p-8 text-ink shadow-2xl">
          {getSessionSecret() ? (
            <LoginForm />
          ) : (
            <p className="text-sm leading-7 text-danger">
              لوحة التحكم غير مفعّلة. اضبط ADMIN_SESSION_SECRET (32 حرفاً على الأقل) في ملف البيئة ثم أعد التشغيل.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
