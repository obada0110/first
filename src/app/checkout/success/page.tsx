import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { getSettings } from "@/lib/settings";
import { isUuid } from "@/lib/utils";
import { Check, Mail } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = { title: "حالة الطلب" };

/**
 * صفحة ما بعد الدفع. تعرض "تم الشراء" فقط إذا أكّد مزود الدفع الطلب (حالة paid في قاعدة البيانات).
 * لا تكشف بيانات المشتري، ولا تعرض روابط التحميل هنا (تُرسل بالبريد).
 */
export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order: orderId } = await searchParams;
  const settings = await getSettings();

  let state: "missing" | "pending" | "paid" | "failed" = "missing";
  let productTitle = "";
  let deliveryStatus = "not_sent";

  if (orderId && isUuid(orderId)) {
    const [row] = await db
      .select({
        status: orders.status,
        deliveryStatus: orders.deliveryStatus,
        productTitle: products.title,
      })
      .from(orders)
      .innerJoin(products, eq(products.id, orders.productId))
      .where(eq(orders.id, orderId))
      .limit(1);
    if (row) {
      state = row.status;
      productTitle = row.productTitle;
      deliveryStatus = row.deliveryStatus;
    }
  }

  return (
    <>
      <SiteHeader brandName={settings["brand.name"]} tagline={settings["brand.tagline"]} />
      <main className="px-5 py-20">
        <div className="mx-auto max-w-xl">
          <div className="box-pop card-glow reveal rounded-[32px] border border-line bg-surface p-10 text-center">
            {state === "paid" && (
              <>
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-mint/15 text-mint">
                  <Check size={30} strokeWidth={3} />
                </span>
                <h1 className="mt-6 text-2xl font-bold">تم تأكيد الدفع بنجاح</h1>
                <p className="mt-3 text-muted">شكراً لشرائك {productTitle && <strong className="text-ink">{productTitle}</strong>}.</p>
                <div className="box-pop mt-6 rounded-2xl bg-paper p-5 text-sm leading-7">
                  <p className="flex items-center justify-center gap-2 font-semibold">
                    <Mail size={16} className="text-brand" /> أرسلنا رابط التحميل إلى بريدك الإلكتروني
                  </p>
                  {deliveryStatus === "sent" ? (
                    <p className="text-muted">تحقق من صندوق الوارد، وإن لم تجده فتفقّد مجلد الرسائل غير المرغوبة.</p>
                  ) : (
                    <p className="text-muted">
                      جارٍ تجهيز إرسال الرابط. إذا لم يصلك خلال دقائق، تواصل مع الدعم وأرفق رقم الطلب.
                    </p>
                  )}
                </div>
                <p className="mt-4 text-xs text-muted" dir="ltr">Order: {orderId}</p>
              </>
            )}

            {state === "pending" && (
              <>
                <meta httpEquiv="refresh" content="6" />
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-gold/15 text-2xl">⏳</span>
                <h1 className="mt-6 text-2xl font-bold">الدفع قيد التأكيد</h1>
                <p className="mt-3 text-muted">
                  لم يصلنا تأكيد الدفع من مزود الدفع بعد. تتحدّث هذه الصفحة تلقائياً. لن يُعتبر الطلب ناجحاً إلا بعد التأكيد.
                </p>
              </>
            )}

            {state === "failed" && (
              <>
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-danger/10 text-2xl text-danger">!</span>
                <h1 className="mt-6 text-2xl font-bold">لم يكتمل الدفع</h1>
                <p className="mt-3 text-muted">لم تُخصم أي مبالغ من طلبك. يمكنك المحاولة مرة أخرى.</p>
              </>
            )}

            {state === "missing" && (
              <>
                <h1 className="text-2xl font-bold">الطلب غير موجود</h1>
                <p className="mt-3 text-muted">تحقق من الرابط الذي وصلك، أو تواصل مع الدعم.</p>
              </>
            )}

            <Link
              href="/"
              className="gold-edge btn-primary focus-ring mt-8 inline-flex rounded-2xl px-7 py-3.5 text-sm font-semibold text-white"
            >
              العودة إلى الرئيسية
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter brandName={settings["brand.name"]} ownerName={settings["brand.owner"]} supportEmail={settings["brand.supportEmail"]} supportUrl={settings["brand.supportUrl"]} />
    </>
  );
}
