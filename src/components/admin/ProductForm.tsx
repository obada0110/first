import type { ProductView } from "@/lib/products";
import { ListEditor } from "./ListEditor";
import { SubmitButton } from "./SubmitButton";
import { Field, Panel } from "./PageHeader";

export function ProductForm({ product, action }: { product?: ProductView; action: (fd: FormData) => Promise<void> }) {
  const p = product;
  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="space-y-6">
        <Panel title="المعلومات الأساسية">
          <div className="grid gap-4">
            <Field label="اسم المنتج" name="name"><input id="name" name="name" required defaultValue={p?.name} className="input" /></Field>
            <Field label="الوصف المختصر (سطر واحد)" name="tagline"><input id="tagline" name="tagline" defaultValue={p?.tagline} className="input" /></Field>
            <Field label="الوصف الكامل" name="description" hint="افصل الفقرات بسطر فارغ.">
              <textarea id="description" name="description" rows={7} defaultValue={p?.description} className="input" />
            </Field>
          </div>
        </Panel>
        <Panel title="محتويات الحزمة" description="ما يحصل عليه المشتري. يظهر في قسم «ماذا يوجد داخل الحزمة؟» وبطاقة السعر وملخص الشراء. لا تذكر إلا ما سترفعه فعلًا.">
          <ListEditor name="included" initial={(p?.included ?? []) as Record<string, string>[]} addLabel="إضافة عنصر" fields={[{ key: "title", label: "العنوان" }, { key: "description", label: "الوصف", type: "textarea" }, { key: "icon", label: "الأيقونة", type: "icon" }]} />
        </Panel>
        <Panel title="المتطلبات" description="الأدوات التي يحتاجها المشتري لاستخدام المنتج (مثل حساب Claude وElevenLabs).">
          <ListEditor name="requirements" initial={(p?.requirements ?? []) as Record<string, string>[]} addLabel="إضافة متطلب" fields={[{ key: "title", label: "المتطلب" }, { key: "description", label: "توضيح", type: "textarea" }]} />
        </Panel>
      </div>
      <div className="space-y-6 lg:sticky lg:top-6">
        <Panel title="النشر والسعر">
          <div className="grid gap-4">
            <Field label="الحالة" name="status">
              <select id="status" name="status" defaultValue={p?.status ?? "draft"} className="input">
                <option value="draft">مخفي (مسودة)</option>
                <option value="published">منشور</option>
              </select>
            </Field>
            <Field label="السعر بالدولار الأمريكي" name="price">
              <div className="relative">
                <input id="price" name="price" inputMode="decimal" required defaultValue={p ? (p.priceCents / 100).toFixed(2) : "10.00"} dir="ltr" className="input pl-10 text-left" />
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-ink-muted">USD</span>
              </div>
            </Field>
            <Field label="الشارة (اختياري)" name="badge" hint="مثل: المنتج الأول، جديد، الأكثر مبيعًا"><input id="badge" name="badge" defaultValue={p?.badge ?? ""} className="input" /></Field>
            <Field label="ترتيب العرض" name="sortOrder" hint="الأصغر يظهر أولًا؛ المنتج الأول هو ما يظهر في الصفحة الرئيسية."><input id="sortOrder" name="sortOrder" type="number" defaultValue={p?.sortOrder ?? 0} dir="ltr" className="input text-left" /></Field>
            <Field label="الرابط المختصر (slug)" name="slug" hint="يُولَّد تلقائيًا من الاسم إن تُرك فارغًا."><input id="slug" name="slug" defaultValue={p?.slug ?? ""} dir="ltr" className="input text-left" /></Field>
          </div>
        </Panel>
        <Panel title="فيديو العرض (رابط)" description="رابط YouTube أو Vimeo أو ملف MP4 مباشر. أو ارفع ملف فيديو من قسم الوسائط بعد الحفظ.">
          <input name="demoVideoUrl" defaultValue={p?.demoVideoUrl ?? ""} dir="ltr" placeholder="https://www.youtube.com/watch?v=…" className="input text-left" />
        </Panel>
        <SubmitButton className="btn-primary w-full">{p ? "حفظ التعديلات" : "إنشاء المنتج"}</SubmitButton>
      </div>
    </form>
  );
}
