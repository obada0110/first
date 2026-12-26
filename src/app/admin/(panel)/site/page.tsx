import { SettingsForm } from "@/components/admin/SettingsForm";
import { PageHeader } from "@/components/admin/ui";
import { getSettings, SETTINGS_SCHEMA } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function SiteContentPage() {
  const values = await getSettings();
  return (
    <div className="space-y-8">
      <PageHeader
        title="محتوى الموقع"
        description="عدّل اسم المشروع والعناوين والنصوص والفيديو والسياسات وبيانات التواصل. كل التغييرات تظهر في الموقع فور الحفظ."
      />
      <SettingsForm groups={SETTINGS_SCHEMA} initialValues={values} />
    </div>
  );
}
