import Link from "next/link";
import { BrandName } from "@/components/site/BrandName";
import { getSettings } from "@/lib/settings";

export async function SiteFooter({
  brandName,
  ownerName,
  supportEmail,
  supportUrl,
}: {
  brandName: string;
  ownerName: string;
  supportEmail: string;
  supportUrl: string;
}) {
  const settings = await getSettings();
  const youtube = settings["social.youtube"];
  const facebook = settings["social.facebook"];
  return (
    <footer className="stage-dark text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-3">
        <div>
          <BrandName name={brandName} className="text-xl md:text-2xl" />
          <p className="mt-3 max-w-xs text-sm leading-7 text-white/60">
            منتجات رقمية عملية لصناعة الفيديوهات بالذكاء الاصطناعي، مع مسار واضح من الفكرة حتى الفيديو النهائي.
          </p>
        </div>

        <nav aria-label="روابط الموقع" className="grid grid-cols-2 gap-3 text-sm">
          <Link href="/#demo" className="hover:text-white">الفيديو التجريبي</Link>
          <Link href="/#how" className="hover:text-white">كيف يعمل؟</Link>
          <Link href="/#buy" className="hover:text-white">السعر والشراء</Link>
          <Link href="/#faq" className="hover:text-white">الأسئلة الشائعة</Link>
          <Link href="/policies/privacy" className="hover:text-white">سياسة الخصوصية</Link>
          <Link href="/policies/terms" className="hover:text-white">شروط الاستخدام</Link>
          <Link href="/policies/refund" className="hover:text-white">سياسة الاسترداد</Link>
        </nav>

        <div className="text-sm">
          <p className="font-semibold text-white">الدعم والتواصل</p>
          {supportEmail ? (
            <a href={`mailto:${supportEmail}`} className="mt-3 block hover:text-white">
              {supportEmail}
            </a>
          ) : (
            <p className="mt-3 text-white/50">سيُضاف بريد الدعم من لوحة التحكم.</p>
          )}
          {(youtube || facebook) && (
            <div className="mt-5">
              <p className="font-semibold text-white">تابعنا</p>
              <div className="mt-3 flex flex-col gap-2">
                {youtube && (
                  <a
                    href={youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="focus-ring gold-edge inline-flex w-fit items-center rounded-full border border-white/20 px-4 py-2 text-white hover:bg-white/10"
                  >
                    شاهد قناتنا على يوتيوب
                  </a>
                )}
                {facebook && (
                  <a
                    href={facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="focus-ring gold-edge inline-flex w-fit items-center rounded-full border border-white/20 px-4 py-2 text-white hover:bg-white/10"
                  >
                    تابع صفحتنا على فيسبوك
                  </a>
                )}
              </div>
            </div>
          )}
          {supportUrl && (
            <a href={supportUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block hover:text-white">
              قناة التواصل الإضافية
            </a>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-white/45">
          © {new Date().getFullYear()} {ownerName}. جميع الحقوق محفوظة.
        </p>
      </div>
    </footer>
  );
}
