import { redirect } from "next/navigation";
import { adminCount } from "@/lib/auth/session";
import { SetupForm } from "./SetupForm";
import { Notice } from "@/components/ui/Toast";

export default async function SetupPage() {
  if ((await adminCount()) > 0) redirect("/admin/login");
  return (
    <>
      <h1 className="text-2xl font-black">إعداد حساب المدير</h1>
      <p className="mt-1 text-sm text-ink-muted">تظهر هذه الصفحة مرة واحدة فقط قبل إنشاء أول حساب مدير.</p>
      <div className="mt-4"><Notice kind="info">اختر كلمة مرور قوية (10 أحرف على الأقل، حروف وأرقام). يمكنك تغييرها لاحقًا من الإعدادات.</Notice></div>
      <div className="mt-6"><SetupForm /></div>
    </>
  );
}
