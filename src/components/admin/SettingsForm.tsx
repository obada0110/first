"use client";

import { useState } from "react";
import { apiJson } from "@/lib/client-api";
import { MediaField } from "./MediaField";
import { btnPrimary, Card, inputClass, labelClass, Notice } from "./ui";
import type { SettingGroup } from "@/lib/settings";

/** نموذج تحرير محتوى الموقع. يحفظ كل الحقول دفعة واحدة عبر /api/admin/settings */
export function SettingsForm({ groups, initialValues }: { groups: SettingGroup[]; initialValues: Record<string, string> }) {
  const [values, setValues] = useState<Record<string, string>>(initialValues);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const setField = (key: string, value: string) => setValues((prev) => ({ ...prev, [key]: value }));

  async function save() {
    setSaving(true);
    setMessage(null);
    const result = await apiJson<{ saved?: number }>("/api/admin/settings", "PUT", { values });
    setSaving(false);
    setMessage(result.ok ? { tone: "ok", text: "تم حفظ محتوى الموقع. ستظهر التعديلات في الصفحات مباشرة." } : { tone: "error", text: result.error });
  }

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <Card key={group.id} title={group.title}>
          <div className="space-y-5">
            {group.fields.map((field) => {
              const id = `setting-${field.key}`;
              const value = values[field.key] ?? "";
              return (
                <div key={field.key}>
                  <label htmlFor={id} className={labelClass}>{field.label}</label>
                  {field.type === "text" && (
                    <input id={id} className={inputClass} value={value} onChange={(e) => setField(field.key, e.target.value)} />
                  )}
                  {field.type === "url" && (
                    <input id={id} dir="ltr" placeholder="https://" className={inputClass} value={value} onChange={(e) => setField(field.key, e.target.value)} />
                  )}
                  {field.type === "textarea" && (
                    <textarea id={id} rows={field.key.endsWith(".items") ? 6 : 3} className={inputClass} value={value} onChange={(e) => setField(field.key, e.target.value)} />
                  )}
                  {field.type === "video" && (
                    <MediaField id={id} kind="video" value={value} onChange={(v) => setField(field.key, v)} placeholder="https://youtube.com/... أو رابط mp4 أو ارفع فيديو" />
                  )}
                  {field.hint && <p className="mt-1.5 text-xs text-muted">{field.hint}</p>}
                  {field.listHint && <p className="mt-1.5 text-xs text-muted">الصيغة: {field.listHint}</p>}
                </div>
              );
            })}
          </div>
        </Card>
      ))}

      {message && <Notice tone={message.tone === "ok" ? "ok" : "error"}>{message.text}</Notice>}
      <div className="sticky bottom-4 flex justify-end">
        <button type="button" onClick={save} disabled={saving} className={`${btnPrimary} shadow-xl`}>
          {saving ? "جارٍ الحفظ..." : "حفظ كل التعديلات"}
        </button>
      </div>
    </div>
  );
}
