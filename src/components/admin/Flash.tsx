import { Notice } from "@/components/ui/Toast";

/** يعرض رسالة النجاح/الخطأ القادمة من إعادة التوجيه بعد تنفيذ إجراء */
export function Flash({ sp }: { sp: Record<string, string | undefined> }) {
  if (sp.ok) return <div className="mb-5"><Notice kind="success">{sp.ok}</Notice></div>;
  if (sp.err) return <div className="mb-5"><Notice kind="error">{sp.err}</Notice></div>;
  return null;
}
