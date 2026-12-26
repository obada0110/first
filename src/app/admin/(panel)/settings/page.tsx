import { getSetting } from "@/lib/settings";
import { PageHeader, Panel, Field } from "@/components/admin/PageHeader";
import { Flash } from "@/components/admin/Flash";
import { ListEditor } from "@/components/admin/ListEditor";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { changePasswordAction, savePoliciesAction, saveSiteSettingsAction } from "../../actions";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [site, policies] = await Promise.all([getSetting("site"), getSetting("policies")]);
  return (
    <>
      <PageHeader title="الإعدادات" description="اسم المشروع، التواصل، السياسات، وروابط التحميل." />
      <Flash sp={sp} />
      <div className="space-y-6">
        <Panel title="هوية المشروع والتواصل">
          <form action={saveSiteSettingsAction} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="اسم المشروع / العلامة" name="name" hint="يظهر في الترويسة والتذييل ورسائل البريد."><input id="name" name="name" required defaultValue={site.name} className="input" /></Field>
              <Field label="الشعار النصي القصير" name="tagline"><input id="tagline" name="tagline" defaultValue={site.tagline} className="input" /></Field>
              <Field label="بريد الدعم" name="supportEmail" hint="يظهر في التذييل وصفحة التواصل ورسائل التأكيد."><input id="supportEmail" name="supportEmail" type="email" defaultValue={site.supportEmail} dir="ltr" className="input text-left" /></Field>
              <Field label="وصف SEO" name="seoDescription"><input id="seoDescription" name="seoDescription" defaultValue={site.seoDescription} maxLength={200} className="input" /></Field>
            </div>
            <Field label="إخلاء مسؤولية (التذييل)" name="disclaimer"><textarea id="disclaimer" name="disclaimer" rows={2} defaultValue={site.disclaimer} className="input" /></Field>
            <div>
              <div className="label">روابط التواصل الاجتماعي</div>
              <ListEditor name="socialLinks" initial={site.socialLinks} addLabel="إضافة رابط" fields={[{ key: "label", label: "الاسم (مثل: YouTube)" }, { key: "url", label: "الرابط", type: "url", placeholder: "https://" }]} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="صلاحية رابط التحميل (ساعات)" name="downloadTtlHours" hint="168 = أسبوع"><input id="downloadTtlHours" name="downloadTtlHours" type="number" min={1} defaultValue={site.downloadTtlHours} dir="ltr" className="input text-left" /></Field>
              <Field label="أقصى عدد تحميلات لكل رابط" name="downloadMaxUses" hint="كل تحميل ملف يُحسب مرة."><input id="downloadMaxUses" name="downloadMaxUses" type="number" min={1} defaultValue={site.downloadMaxUses} dir="ltr" className="input text-left" /></Field>
            </div>
            <SubmitButton>حفظ الإعدادات</SubmitButton>
          </form>
        </Panel>

        <Panel id="policies" title="السياسات" description="مسودات أولية — راجعها (ويفضَّل مع مختص) قبل الإطلاق. افصل الفقرات بسطر فارغ.">
          <form action={savePoliciesAction} className="space-y-6">
            {(["privacy", "terms", "refund"] as const).map((k) => (
              <div key={k} className="rounded-2xl border border-paper-line p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="العنوان" name={`${k}.title`}><input id={`${k}.title`} name={`${k}.title`} required defaultValue={policies[k].title} className="input" /></Field>
                  <Field label="سطر التحديث" name={`${k}.updatedLabel`}><input id={`${k}.updatedLabel`} name={`${k}.updatedLabel`} defaultValue={policies[k].updatedLabel} className="input" /></Field>
                </div>
                <div className="mt-3"><textarea name={`${k}.body`} rows={8} defaultValue={policies[k].body} className="input text-sm leading-relaxed" /></div>
              </div>
            ))}
            <SubmitButton>حفظ السياسات</SubmitButton>
          </form>
        </Panel>

        <Panel title="كلمة مرور المدير">
          <form action={changePasswordAction} className="grid gap-4 sm:grid-cols-2">
            <Field label="كلمة المرور الحالية" name="current"><input id="current" name="current" type="password" required autoComplete="current-password" dir="ltr" className="input text-left" /></Field>
            <Field label="كلمة المرور الجديدة" name="next" hint="10 أحرف على الأقل، حروف وأرقام."><input id="next" name="next" type="password" required minLength={10} autoComplete="new-password" dir="ltr" className="input text-left" /></Field>
            <div className="sm:col-span-2"><SubmitButton>تغيير كلمة المرور</SubmitButton></div>
          </form>
        </Panel>
      </div>
    </>
  );
}
