import { getSetting } from "@/lib/settings";
import { PageHeader, Panel, Field } from "@/components/admin/PageHeader";
import { Flash } from "@/components/admin/Flash";
import { ListEditor } from "@/components/admin/ListEditor";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { saveHomeSectionAction } from "../../actions";

const SECTIONS = [
  ["hero", "الواجهة الرئيسية"],
  ["demo", "الفيديو التجريبي"],
  ["problem", "المشكلة والحل"],
  ["steps", "كيف يعمل"],
  ["included", "محتويات الحزمة"],
  ["audience", "لمن هذا المنتج"],
  ["requirements", "المتطلبات"],
  ["pricing", "السعر والشراء"],
  ["faq", "الأسئلة الشائعة"],
  ["finalCta", "الدعوة الختامية"],
] as const;

export default async function ContentPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const home = await getSetting("home");
  const item = [{ key: "title", label: "العنوان" }, { key: "description", label: "الوصف", type: "textarea" as const }, { key: "icon", label: "الأيقونة", type: "icon" as const }];
  const titleSub = (s: { title: string; subtitle: string }) => (
    <>
      <Field label="عنوان القسم" name="title"><input name="title" required defaultValue={s.title} className="input" /></Field>
      <Field label="وصف تحت العنوان" name="subtitle"><input name="subtitle" defaultValue={s.subtitle} className="input" /></Field>
    </>
  );

  return (
    <>
      <PageHeader title="محتوى الصفحة الرئيسية" description="كل النصوص قابلة للتعديل. محتويات الحزمة والمتطلبات والسعر تُحرَّر من صفحة المنتج نفسه." />
      <Flash sp={sp} />
      <nav className="scrollbar-none mb-6 flex gap-2 overflow-x-auto pb-1 text-sm">
        {SECTIONS.map(([id, label]) => <a key={id} href={`#${id}`} className="chip shrink-0 hover:bg-brand-50 hover:text-brand-700">{label}</a>)}
      </nav>
      <div className="space-y-6">
        <Section id="hero" title="الواجهة الرئيسية (Hero)">
          <Field label="سطر صغير فوق العنوان" name="eyebrow"><input name="eyebrow" defaultValue={home.hero.eyebrow} className="input" /></Field>
          <Field label="العنوان الرئيسي" name="title"><textarea name="title" required rows={2} defaultValue={home.hero.title} className="input" /></Field>
          <Field label="الوصف المختصر" name="subtitle"><textarea name="subtitle" rows={3} defaultValue={home.hero.subtitle} className="input" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="نص زر الشراء" name="primaryCta"><input name="primaryCta" required defaultValue={home.hero.primaryCta} className="input" /></Field>
            <Field label="نص زر الفيديو" name="secondaryCta" hint="يظهر فقط عند وجود فيديو تجريبي للمنتج."><input name="secondaryCta" required defaultValue={home.hero.secondaryCta} className="input" /></Field>
          </div>
          <div>
            <div className="label">أرقام/مزايا سريعة (حتى 3)</div>
            <ListEditor name="highlights" initial={home.hero.highlights} max={3} addLabel="إضافة" fields={[{ key: "value", label: "القيمة (مثل: 5)" }, { key: "label", label: "الوصف" }]} />
          </div>
        </Section>

        <Section id="demo" title="الفيديو التجريبي">
          {titleSub(home.demo)}
          <Field label="النص عند عدم وجود فيديو" name="placeholder" hint="رابط الفيديو أو ملفه يُضبط من صفحة المنتج."><input name="placeholder" defaultValue={home.demo.placeholder} className="input" /></Field>
        </Section>

        <Section id="problem" title="المشكلة والحل">
          {titleSub(home.problem)}
          <div><div className="label">الصعوبات</div><ListEditor name="items" initial={home.problem.items} fields={item} /></div>
          <Field label="عنوان الحل" name="solutionTitle"><input name="solutionTitle" required defaultValue={home.problem.solutionTitle} className="input" /></Field>
          <Field label="نص الحل" name="solutionText"><textarea name="solutionText" rows={3} defaultValue={home.problem.solutionText} className="input" /></Field>
          <Field label="نقاط الحل (سطر لكل نقطة)" name="solutionPoints"><textarea name="solutionPoints" rows={4} defaultValue={home.problem.solutionPoints.join("\n")} className="input" /></Field>
        </Section>

        <Section id="steps" title="كيف يعمل المنتج؟">
          {titleSub(home.steps)}
          <div><div className="label">الخطوات (بالترتيب)</div><ListEditor name="items" initial={home.steps.items} fields={item} /></div>
        </Section>

        <Section id="included" title="محتويات الحزمة (العنوان فقط)">
          {titleSub(home.included)}
          <p className="text-xs text-ink-muted">عناصر المحتويات نفسها تُحرَّر من صفحة المنتج.</p>
        </Section>

        <Section id="audience" title="لمن هذا المنتج؟">
          {titleSub(home.audience)}
          <div><div className="label">الفئات</div><ListEditor name="items" initial={home.audience.items} fields={item} /></div>
        </Section>

        <Section id="requirements" title="المتطلبات (العنوان فقط)">
          {titleSub(home.requirements)}
          <p className="text-xs text-ink-muted">قائمة المتطلبات تُحرَّر من صفحة المنتج.</p>
        </Section>

        <Section id="pricing" title="السعر والشراء">
          {titleSub(home.pricing)}
          <Field label="نص زر الشراء في بطاقة السعر" name="buttonLabel"><input name="buttonLabel" required defaultValue={home.pricing.buttonLabel} className="input" /></Field>
          <Field label="توضيح أن المنتج رقمي" name="digitalNote"><textarea name="digitalNote" rows={2} defaultValue={home.pricing.digitalNote} className="input" /></Field>
          <Field label="توضيح طريقة التسليم" name="deliveryNote"><textarea name="deliveryNote" rows={2} defaultValue={home.pricing.deliveryNote} className="input" /></Field>
        </Section>

        <Section id="faq" title="الأسئلة الشائعة">
          {titleSub(home.faq)}
          <ListEditor name="items" initial={home.faq.items} addLabel="إضافة سؤال" fields={[{ key: "q", label: "السؤال" }, { key: "a", label: "الإجابة", type: "textarea" }]} />
        </Section>

        <Section id="finalCta" title="الدعوة الختامية">
          {titleSub(home.finalCta)}
        </Section>
      </div>
    </>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Panel id={id} title={title}>
      <form action={saveHomeSectionAction} className="space-y-4">
        <input type="hidden" name="section" value={id} />
        {children}
        <div className="pt-2"><SubmitButton>حفظ القسم</SubmitButton></div>
      </form>
    </Panel>
  );
}
