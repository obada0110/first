import { CheckCircle2, AlertTriangle, Info } from "lucide-react";

export function Notice({ kind = "info", children }: { kind?: "success" | "error" | "info" | "warn"; children: React.ReactNode }) {
  const styles = {
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
    error: "border-red-200 bg-red-50 text-red-900",
    warn: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-brand-200 bg-brand-50 text-brand-900",
  }[kind];
  const I = kind === "success" ? CheckCircle2 : kind === "error" || kind === "warn" ? AlertTriangle : Info;
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm leading-relaxed ${styles}`}>
      <I className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
