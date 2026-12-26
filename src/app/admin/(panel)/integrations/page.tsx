import { CreditCard, Database, HardDrive, Mail } from "lucide-react";
import { getPaymentProvider, listPaymentProviders, paymentsEnabled } from "@/lib/payments";
import { emailEnabled, getEmailProvider, listEmailProviders } from "@/lib/email";
import { env } from "@/lib/env";
import { appUrlIsConfigured, resolveAppUrl } from "@/lib/app-url";
import { PageHeader, Panel } from "@/components/admin/PageHeader";
import { Flash } from "@/components/admin/Flash";
import { Pill } from "@/components/admin/StatusPill";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Notice } from "@/components/ui/Toast";
import { sendTestEmailAction } from "../../actions";

export default async function IntegrationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const pay = getPaymentProvider();
  const mail = getEmailProvider();
  const payOk = paymentsEnabled();
  const mailOk = emailEnabled();
  const appUrl = await resolveAppUrl();
  return (
    <>
      <PageHeader title="الدفع والبريد والتخزين" description="حالة الخدمات الخارجية. تُضبط عبر ملف البيئة (.env) على الخادم ثم يُعاد تشغيل التطبيق." />
      <Flash sp={sp} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="بوابة الدفع">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-paper-soft"><CreditCard className="h-5 w-5" /></span><div><div className="font-bold">{pay.displayName}</div><div className="text-xs text-ink-muted" dir="ltr">PAYMENT_PROVIDER={env.paymentProvider}</div></div></div>
            <Pill ok={payOk}>{payOk ? "مفعّل" : "غير مفعّل"}</Pill>
          </div>
          <div className="mt-4">
            {payOk ? (
              <Notice kind="success">المفاتيح موجودة. اختبر عملية شراء حقيقية بمبلغ صغير وتأكد من وصول إشعار Webhook (يظهر الطلب كمدفوع تلقائيًا).</Notice>
            ) : (
              <Notice kind="warn"><b>الدفع غير مفعّل.</b> زر الشراء يسجّل الطلب ببريد الزائر ويخبره أن الدفع غير متاح؛ لا تُعرض أي عملية كناجحة دون تأكيد حقيقي من بوابة الدفع.</Notice>
            )}
          </div>
          <ul className="mt-4 list-inside list-disc space-y-1 text-sm text-ink-muted">{pay.setupNotes().map((n) => <li key={n}>{n}</li>)}</ul>
          <div className="mt-5 border-t border-paper-line pt-4 text-xs text-ink-muted">
            <div className="mb-1 font-bold">المزوّدون المتاحون في الكود:</div>
            <ul className="space-y-1">{listPaymentProviders().map((p) => <li key={p.id}><span dir="ltr" className="font-mono">{p.id}</span> — {p.displayName}{p.id === "stripe" ? " (تنفيذ مرجعي، لم يُختبر بمفاتيح حقيقية)" : ""}</li>)}</ul>
            <p className="mt-2">لإضافة مزوّد جديد: ملف واحد في <span dir="ltr" className="font-mono">src/lib/payments/providers/</span> وتسجيله في السجل، دون تعديل الصفحات أو قاعدة البيانات. عنوان الإشعارات: <span dir="ltr" className="font-mono">{appUrl}/api/webhooks/&lt;provider&gt;</span></p>
          </div>
        </Panel>

        <Panel title="خدمة البريد الإلكتروني">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-paper-soft"><Mail className="h-5 w-5" /></span><div><div className="font-bold">{mail.displayName}</div><div className="text-xs text-ink-muted" dir="ltr">EMAIL_PROVIDER={env.emailProvider}</div></div></div>
            <Pill ok={mailOk}>{mailOk ? "مفعّل" : "غير مفعّل"}</Pill>
          </div>
          <div className="mt-4">
            {mailOk ? <Notice kind="success">أرسل رسالة اختبار للتأكد من الوصول (وتفقّد مجلد الرسائل غير المرغوبة).</Notice> : <Notice kind="warn">البريد غير مفعّل: عند تأكيد الدفع يُنشأ رابط التحميل ويظهر للمشتري في صفحة الطلب، لكن لن تُرسل رسالة؛ ويمكنك نسخ الرابط من صفحة الطلب في لوحة التحكم وإرساله يدويًا.</Notice>}
          </div>
          <ul className="mt-4 list-inside list-disc space-y-1 text-sm text-ink-muted">{mail.setupNotes().map((n) => <li key={n}>{n}</li>)}</ul>
          <form action={sendTestEmailAction} className="mt-5 flex flex-wrap items-end gap-2 border-t border-paper-line pt-4">
            <div className="flex-1"><label className="label" htmlFor="to">إرسال رسالة اختبار إلى</label><input id="to" name="to" type="email" placeholder="بريدك" dir="ltr" className="input !py-2 text-left text-sm" /></div>
            <SubmitButton className="btn-secondary btn-sm" pendingText="جارٍ الإرسال…">إرسال اختبار</SubmitButton>
          </form>
          <div className="mt-4 text-xs text-ink-muted">المزوّدون: {listEmailProviders().map((p) => p.id).join(" · ")}</div>
        </Panel>

        <Panel title="التخزين وقاعدة البيانات">
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-3"><HardDrive className="mt-0.5 h-4 w-4 text-ink-muted" /><div><div className="font-bold">ملفات المنتجات</div><div className="text-xs text-ink-muted">مخزن خاص خارج المجلد العام: <span dir="ltr" className="font-mono">{env.storageDir}/private</span>. لا تُقدَّم إلا عبر روابط تحميل موقّتة بعد التحقق من الدفع.</div></div></li>
            <li className="flex items-start gap-3"><Database className="mt-0.5 h-4 w-4 text-ink-muted" /><div><div className="font-bold">قاعدة البيانات</div><div className="text-xs text-ink-muted" dir="ltr">{env.databaseUrl}</div></div></li>
          </ul>
          <p className="mt-4 text-xs text-ink-muted">احرص على نسخ احتياطي دوري لمجلد التخزين وملف قاعدة البيانات عند النشر.</p>
        </Panel>

        <Panel title="عنوان الموقع">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm"><span className="text-ink-muted">العنوان الحالي:</span> <span dir="ltr" className="font-mono">{appUrl}</span></div>
            <Pill ok={appUrlIsConfigured()}>{appUrlIsConfigured() ? "مضبوط في APP_URL" : "مشتق من الطلب"}</Pill>
          </div>
          <p className="mt-2 text-xs text-ink-muted">يُستخدم في روابط البريد وصفحات العودة من بوابة الدفع. في الإنتاج اضبط APP_URL صراحةً ليطابق نطاقك.</p>
        </Panel>
      </div>
    </>
  );
}
