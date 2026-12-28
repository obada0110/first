import { asc } from "drizzle-orm";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { FaqManager } from "@/components/admin/FaqManager";
import { PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function FaqsPage() {
  const rows = await db.select().from(faqs).orderBy(asc(faqs.sortOrder), asc(faqs.createdAt));
  return (
    <div className="space-y-8">
      <PageHeader title="الأسئلة الشائعة" description="أضف وعدّل وأخفِ الأسئلة. الأسئلة المنشورة فقط تظهر للزوار." />
      <FaqManager
        faqs={rows.map((f) => ({
          id: f.id,
          question: f.question,
          answer: f.answer,
          sortOrder: f.sortOrder,
          published: f.published,
        }))}
      />
    </div>
  );
}
