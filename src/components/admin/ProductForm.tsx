"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiJson } from "@/lib/client-api";
import { MediaField } from "./MediaField";
import { btnPrimary, Card, inputClass, labelClass, Notice } from "./ui";

export interface ProductFormValues {
  id?: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  priceUsd: string;
  status: "published" | "hidden";
  sortOrder: number;
  coverImageUrl: string;
  demoVideoUrl: string;
}

export function ProductForm({ initial }: { initial?: ProductFormValues }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = useState<ProductFormValues>(
    initial ?? {
      title: "",
      slug: "",
      tagline: "",
      description: "",
      priceUsd: "10",
      status: "hidden",
      sortOrder: 0,
      coverImageUrl: "",
      demoVideoUrl: "",
    },
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    const body = {
      title: values.title,
      slug: values.slug,
      tagline: values.tagline,
      description: values.description,
      priceUsd: values.priceUsd,
      status: values.status,
      sortOrder: values.sortOrder,
      coverImageUrl: values.coverImageUrl,
      demoVideoUrl: values.demoVideoUrl,
    };
    const result = isEdit
      ? await apiJson(`/api/admin/products/${initial?.id}`, "PATCH", body)
      : await apiJson<{ id?: string }>("/api/admin/products", "POST", body);
    setSaving(false);
    if (!result.ok) {
      setMessage({ tone: "error", text: result.error });
      return;
    }
    if (isEdit) {
      setMessage({ tone: "ok", text: "تم حفظ التعديلات." });
      router.refresh();
    } else {
      const newId = (result.data as { id?: string }).id;
      router.push(`/admin/products/${newId}`);
      router.refresh();
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <Card title="المعلومات الأساسية">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="p-title" className={labelClass}>اسم المنتج</label>
            <input id="p-title" required className={inputClass} value={values.title} onChange={(e) => set("title", e.target.value)} />
          </div>
          <div>
            <label htmlFor="p-slug" className={labelClass}>الرابط المختصر (slug)</label>
            <input id="p-slug" dir="ltr" required placeholder="my-product" className={inputClass} value={values.slug} onChange={(e) => set("slug", e.target.value)} />
            <p className="mt-1.5 text-xs text-muted">حروف إنجليزية وأرقام وشرطات فقط. يُستخدم في رابط المنتج.</p>
          </div>
          <div>
            <label htmlFor="p-price" className={labelClass}>السعر بالدولار الأمريكي (USD)</label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-sm text-muted">$</span>
              <input id="p-price" dir="ltr" inputMode="decimal" required className={`${inputClass} ps-7`} value={values.priceUsd} onChange={(e) => set("priceUsd", e.target.value)} />
            </div>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="p-tagline" className={labelClass}>الشعار المختصر</label>
            <input id="p-tagline" className={inputClass} value={values.tagline} onChange={(e) => set("tagline", e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="p-desc" className={labelClass}>وصف المنتج</label>
            <textarea id="p-desc" rows={6} className={inputClass} value={values.description} onChange={(e) => set("description", e.target.value)} />
            <p className="mt-1.5 text-xs text-muted">كل سطر يصبح فقرة مستقلة في صفحة المنتج.</p>
          </div>
          <div>
            <label htmlFor="p-status" className={labelClass}>حالة المنتج</label>
            <select id="p-status" className={inputClass} value={values.status} onChange={(e) => set("status", e.target.value as "published" | "hidden")}>
              <option value="published">منشور (ظاهر للزوار)</option>
              <option value="hidden">مخفي (غير ظاهر)</option>
            </select>
          </div>
          <div>
            <label htmlFor="p-order" className={labelClass}>ترتيب العرض</label>
            <input id="p-order" type="number" dir="ltr" className={inputClass} value={values.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value))} />
            <p className="mt-1.5 text-xs text-muted">الأقل رقماً يظهر أولاً، وهو المنتج المعروض في الواجهة الرئيسية.</p>
          </div>
        </div>
      </Card>

      <Card title="صورة الغلاف">
        <MediaField id="p-cover" kind="image" value={values.coverImageUrl} onChange={(v) => set("coverImageUrl", v)} placeholder="https://... أو ارفع صورة" />
      </Card>

      <Card title="فيديو العرض لهذا المنتج">
        <MediaField id="p-video" kind="video" value={values.demoVideoUrl} onChange={(v) => set("demoVideoUrl", v)} placeholder="https://youtube.com/... أو رابط mp4 أو ارفع فيديو" />
        <p className="mt-3 text-xs text-muted">يُعرض فيديو حقيقي فقط. اترك الحقل فارغاً إذا لم يكن الفيديو جاهزاً.</p>
      </Card>

      {message && <Notice tone={message.tone === "ok" ? "ok" : "error"}>{message.text}</Notice>}

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "جارٍ الحفظ..." : isEdit ? "حفظ التعديلات" : "إنشاء المنتج"}
        </button>
      </div>
    </form>
  );
}
