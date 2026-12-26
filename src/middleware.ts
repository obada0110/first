import { NextResponse, type NextRequest } from "next/server";

const COOKIE = "ds_admin";

/**
 * حارس أولي للوحة التحكم (يعمل على الحافة بلا قاعدة بيانات):
 * يمنع الوصول دون كوكي جلسة. التحقق الفعلي من الجلسة يتم في الخادم عبر requireAdmin().
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasCookie = Boolean(req.cookies.get(COOKIE)?.value);
  const isAuthPage = pathname === "/admin/login" || pathname === "/admin/setup";

  if (pathname.startsWith("/api/admin")) {
    if (!hasCookie) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    // حماية CSRF للطلبات المتغيّرة: يجب أن تأتي من نفس الأصل
    const site = req.headers.get("sec-fetch-site");
    if (req.method !== "GET" && site && site !== "same-origin" && site !== "none") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin") && !isAuthPage && !hasCookie) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  if (pathname.startsWith("/admin")) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
