import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, FileArchive, Trash2 } from "lucide-react";
import { getProductById, listProductFiles } from "@/lib/products";
import { env } from "@/lib/env";
import { formatBytes, formatDate } from "@/lib/utils";
import { PageHeader, Panel } from "@/components/admin/PageHeader";
import { Flash } from "@/components/admin/Flash";
import { ProductForm } from "@/components/admin/ProductForm";
import { Uploader } from "@/components/admin/Uploader";
import { ConfirmSubmit } from "@/components/admin/SubmitButton";
import { Notice } from "@/components/ui/Toast";
import { deleteProductAction, deleteProductFileAction, removeMediaAction, updateProductAction } from "../../../actions";

export default async function EditProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const [product, files] = await Promise.all([getProductById(id), listProductFiles(id)]);
  if (!product) notFound();
  const maxMb = Math.round(env.maxUploadBytes / 1024 / 1024);

  return (
    <>
      <PageHeader
        title={product.name}
        description={`/p/${product.slug}`}
        actions={
          <>
            <Link href={`/p/${product.slug}`} target="_blank" className="btn-secondary btn-sm"><ExternalLink className="h-4 w-4" /> صفحة المنتج</Link>
            <form action={deleteProductAction}>
              <input type="hidden" name="id" value={product.id} />
              <ConfirmSubmit message="سيُحذف المنتج وملفاته نهائيًا. هل أنت متأكد؟" className="btn-danger"><Trash2 className="h-4 w-4" /> حذف</ConfirmSubmit>
            </form>
          </>
        }
      />
      <Flash sp={sp} />
      {product.status === "published" && files.length === 0 && (
        <div className="mb-5"><Notice kind="warn">هذا المنتج منشور لكن لا توجد ملفات مرفوعة له؛ المشتري لن يجد ما يحمّله. ارفع الملفات من قسم «ملفات المنتج» أدناه.</Notice></div>
      )}

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="ملفات المنتج (خاصة)" description={`تُخزَّن خارج المجلد العام ولا يمكن تحميلها إلا برابط آمن بعد تأكيد الدفع. الحد الأقصى ${maxMb} ميغابايت للملف.`}>
          <ul className="mb-4 divide-y divide-paper-line rounded-2xl border border-paper-line">
            {files.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <div className="flex min-w-0 items-center gap-3">
                  <FileArchive className="h-5 w-5 shrink-0 text-brand-700" />
                  <div className="min-w-0">
                    <div className="truncate font-bold">{f.fileName}</div>
                    <div className="num text-xs text-ink-muted">{formatBytes(f.sizeBytes)} · {formatDate(f.createdAt)}</div>
                  </div>
                </div>
                <form action={deleteProductFileAction}>
                  <input type="hidden" name="productId" value={product.id} />
                  <input type="hidden" name="fileId" value={f.id} />
                  <ConfirmSubmit message={`حذف الملف ${f.fileName}؟`} className="btn-ghost !p-2 text-red-600"><Trash2 className="h-4 w-4" /></ConfirmSubmit>
                </form>
              </li>
            ))}
            {files.length === 0 && <li className="p-4 text-center text-sm text-ink-muted">لم تُرفع ملفات بعد.</li>}
          </ul>
          <Uploader productId={product.id} kind="file" label="رفع ملف" hint="يفضَّل ملف ZIP واحد يحوي كل محتويات الحزمة، أو عدة ملفات منفصلة." />
        </Panel>

        <Panel title="الوسائط العامة" description="صورة الغلاف وفيديو العرض يظهران للزوار.">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <div className="label">صورة الغلاف</div>
              <div className="mb-3 aspect-[16/10] overflow-hidden rounded-xl border border-paper-line bg-paper-soft">
                {product.coverUrl ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={product.coverUrl} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-xs text-ink-muted">لا توجد صورة</div>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Uploader productId={product.id} kind="cover" accept="image/*" label={product.coverUrl ? "تغيير الصورة" : "رفع صورة"} />
                {product.coverUrl && (
                  <form action={removeMediaAction}><input type="hidden" name="productId" value={product.id} /><input type="hidden" name="kind" value="cover" /><button className="btn-ghost text-xs text-red-600">إزالة</button></form>
                )}
              </div>
            </div>
            <div>
              <div className="label">ملف فيديو العرض</div>
              <div className="mb-3 aspect-[16/10] overflow-hidden rounded-xl border border-paper-line bg-ink">
                {product.demoVideoKey ? <video src={`/media/${product.demoVideoKey}`} controls className="h-full w-full" /> : <div className="grid h-full place-items-center text-xs text-white/60">{product.demoVideoUrl ? "يُستخدم الرابط الخارجي" : "لا يوجد فيديو"}</div>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Uploader productId={product.id} kind="video" accept="video/mp4,video/webm" label={product.demoVideoKey ? "تغيير الفيديو" : "رفع فيديو"} hint="MP4 أو WebM. الرابط الخارجي (إن وُجد) له الأولوية على الملف المرفوع." />
                {product.demoVideoKey && (
                  <form action={removeMediaAction}><input type="hidden" name="productId" value={product.id} /><input type="hidden" name="kind" value="video" /><button className="btn-ghost text-xs text-red-600">إزالة</button></form>
                )}
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <ProductForm product={product} action={updateProductAction} />
    </>
  );
}
