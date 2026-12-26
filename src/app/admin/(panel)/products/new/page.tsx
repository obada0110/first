import { PageHeader } from "@/components/admin/PageHeader";
import { Flash } from "@/components/admin/Flash";
import { ProductForm } from "@/components/admin/ProductForm";
import { createProductAction } from "../../../actions";

export default async function NewProductPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <PageHeader title="منتج جديد" description="بعد الإنشاء يمكنك رفع الملفات والصورة والفيديو." />
      <Flash sp={sp} />
      <ProductForm action={createProductAction} />
    </>
  );
}
