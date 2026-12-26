import { redirect } from "next/navigation";
import { adminCount, getCurrentAdmin } from "@/lib/auth/session";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  if ((await adminCount()) === 0) redirect("/admin/setup");
  if (await getCurrentAdmin()) redirect("/admin");
  return (
    <>
      <h1 className="text-2xl font-black">تسجيل دخول المدير</h1>
      <p className="mt-1 text-sm text-ink-muted">هذه الصفحة خاصة بإدارة المتجر.</p>
      <div className="mt-6"><LoginForm /></div>
    </>
  );
}
