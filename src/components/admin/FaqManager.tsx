"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiJson } from "@/lib/client-api";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, labelClass, Notice } from "./ui";

export interface FaqView {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  published: boolean;
}

function FaqEditor({ faq, onDone }: { faq?: FaqView; onDone?: () => void }) {
  const router = useRouter();
  const [question, setQuestion] = useState(faq?.question ?? "");
  const [answer, setAnswer] = useState(faq?.answer ?? "");
  const [sortOrder, setSortOrder] = useState(faq?.sortOrder ?? 0);
  const [published, setPublished] = useState(faq?.published ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    const body = { question, answer, sortOrder, published };
    const result = faq
      ? await apiJson(`/api/admin/faqs/${faq.id}`, "PATCH", body)
      : await apiJson("/api/admin/faqs", "POST", body);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (!faq) {
      setQuestion("");
      setAnswer("");
    }
    onDone?.();
    router.refresh();
  }

  async function remove() {
    if (!faq || !window.confirm("حذف هذا السؤال نهائياً؟")) return;
    const result = await apiJson(`/api/admin/faqs/${faq.id}`, "DELETE");
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>السؤال</label>
        <input className={inputClass} value={question} onChange={(e) => setQuestion(e.target.value)} />
      </div>
      <div>
        <label className={labelClass}>الجواب</label>
        <textarea rows={4} className={inputClass} value={answer} onChange={(e) => setAnswer(e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="size-4 accent-brand" />
          منشور
        </label>
        <label className="flex items-center gap-2 text-sm">
          الترتيب
          <input type="number" dir="ltr" className={`${inputClass} w-24`} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </label>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex flex-wrap justify-end gap-2">
        {faq && <button type="button" className={btnDanger} onClick={remove}>حذف</button>}
        <button type="button" className={faq ? btnGhost : btnPrimary} disabled={busy || !question.trim()} onClick={save}>
          {busy ? "جارٍ الحفظ..." : faq ? "حفظ السؤال" : "إضافة السؤال"}
        </button>
      </div>
    </div>
  );
}

export function FaqManager({ faqs }: { faqs: FaqView[] }) {
  return (
    <div className="space-y-6">
      <Card title="إضافة سؤال جديد">
        <FaqEditor />
      </Card>
      {faqs.map((faq) => (
        <Card key={faq.id} title={faq.published ? faq.question : `${faq.question} (مخفي)`}>
          <FaqEditor faq={faq} />
        </Card>
      ))}
      {faqs.length === 0 && <Notice tone="info">لا توجد أسئلة بعد.</Notice>}
    </div>
  );
}
