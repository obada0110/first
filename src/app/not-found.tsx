import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <div className="num font-heading text-7xl font-black text-brand-300">404</div>
        <h1 className="mt-2 text-2xl font-black">الصفحة غير موجودة</h1>
        <p className="mt-2 text-ink-muted">ربما تغيّر الرابط أو حُذفت الصفحة.</p>
        <Link href="/" className="btn-primary mt-8">العودة إلى الرئيسية</Link>
      </div>
    </main>
  );
}
