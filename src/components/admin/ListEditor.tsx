"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { ICON_NAMES } from "@/lib/settings/schema";
import { ICON_LABELS } from "@/components/ui/Icon";

type Field = { key: string; label: string; type?: "text" | "textarea" | "icon" | "url"; placeholder?: string };
type Row = Record<string, string>;

/**
 * محرّر قوائم عام (إضافة/حذف/ترتيب) يُخرج JSON في حقل مخفي باسم `name`.
 * يُستخدم للمميزات والخطوات والأسئلة الشائعة وغيرها.
 */
export function ListEditor({ name, fields, initial, addLabel = "إضافة عنصر", max = 30 }: { name: string; fields: Field[]; initial: Row[]; addLabel?: string; max?: number }) {
  const [rows, setRows] = useState<Row[]>(initial.length ? initial : []);
  const empty = () => Object.fromEntries(fields.map((f) => [f.key, f.type === "icon" ? "check" : ""]));
  const update = (i: number, k: string, v: string) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, [k]: v } : row)));
  const move = (i: number, dir: -1 | 1) =>
    setRows((r) => {
      const j = i + dir;
      if (j < 0 || j >= r.length) return r;
      const c = [...r];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      {rows.map((row, i) => (
        <div key={i} className="rounded-2xl border border-paper-line bg-paper p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="num text-xs font-bold text-ink-muted">#{i + 1}</span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => move(i, -1)} className="btn-ghost !p-1.5" title="أعلى" aria-label="تحريك لأعلى"><ArrowUp className="h-4 w-4" /></button>
              <button type="button" onClick={() => move(i, 1)} className="btn-ghost !p-1.5" title="أسفل" aria-label="تحريك لأسفل"><ArrowDown className="h-4 w-4" /></button>
              <button type="button" onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))} className="btn-ghost !p-1.5 text-red-600" title="حذف" aria-label="حذف"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div className="space-y-3">
              {fields.filter((f) => f.type !== "icon").map((f) => (
                <div key={f.key}>
                  <label className="label !text-xs">{f.label}</label>
                  {f.type === "textarea" ? (
                    <textarea value={row[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} rows={2} placeholder={f.placeholder} className="input !py-2 text-sm" />
                  ) : (
                    <input value={row[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} placeholder={f.placeholder} dir={f.type === "url" ? "ltr" : undefined} className="input !py-2 text-sm" />
                  )}
                </div>
              ))}
            </div>
            {fields.some((f) => f.type === "icon") && (
              <div className="sm:w-40">
                <label className="label !text-xs">الأيقونة</label>
                <select value={row.icon ?? "check"} onChange={(e) => update(i, "icon", e.target.value)} className="input !py-2 text-sm">
                  {ICON_NAMES.map((n) => (
                    <option key={n} value={n}>{ICON_LABELS[n]}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      ))}
      {rows.length < max && (
        <button type="button" onClick={() => setRows((r) => [...r, empty()])} className="btn-secondary btn-sm">
          <Plus className="h-4 w-4" /> {addLabel}
        </button>
      )}
    </div>
  );
}
