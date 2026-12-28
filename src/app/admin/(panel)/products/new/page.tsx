import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default function NewProductPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="منتج جديد" description="أنشئ المنتج أولاً، ثم أضف ملفاته ومحتوياته من صفحة التعديل. يبدأ المنتج مخفياً حتى تنشره." />
      <ProductForm />
    </div>
  );
}
