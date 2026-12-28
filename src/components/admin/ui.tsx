import type { ReactNode } from "react";

export const inputClass =
  "focus-ring w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-brand disabled:opacity-60";

export const labelClass = "mb-1.5 block text-sm font-medium text-ink/80";

export const btnPrimary =
  "btn-primary focus-ring inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed";

export const btnGhost =
  "focus-ring inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50";

export const btnDanger =
  "focus-ring inline-flex items-center justify-center gap-2 rounded-xl border border-danger/30 bg-surface px-4 py-2 text-sm font-medium text-danger transition hover:bg-danger/5 disabled:opacity-50";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-2 text-sm leading-7 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-surface p-6 ${className}`}>
      {title && <h2 className="mb-5 text-base font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

type Tone = "green" | "amber" | "red" | "gray" | "violet";
const TONES: Record<Tone, string> = {
  green: "bg-mint/15 text-emerald-700",
  amber: "bg-gold/20 text-amber-800",
  red: "bg-danger/10 text-danger",
  gray: "bg-ink/5 text-ink/70",
  violet: "bg-brand-soft text-brand",
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function Notice({ tone, children }: { tone: "info" | "warn" | "error" | "ok"; children: ReactNode }) {
  const styles = {
    info: "border-brand/20 bg-brand-soft text-ink",
    warn: "border-gold/40 bg-gold/10 text-ink",
    error: "border-danger/30 bg-danger/5 text-danger",
    ok: "border-mint/40 bg-mint/10 text-ink",
  }[tone];
  return <div role="status" className={`rounded-xl border px-4 py-3 text-sm leading-7 ${styles}`}>{children}</div>;
}

export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-3 text-3xl font-bold tracking-tight">{value}</p>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </div>
  );
}
