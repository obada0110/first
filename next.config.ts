import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // الحزم الأصلية (native) تُترك خارج حزمة webpack وتُحمَّل من node_modules مباشرة
  serverExternalPackages: ["@libsql/client", "libsql", "nodemailer"],
  experimental: {
    // النماذج النصية فقط تمر عبر Server Actions؛ رفع الملفات يمر عبر /api/admin/upload بالبث
    serverActions: { bodySizeLimit: "2mb" },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // ملفات الوسائط العامة (صور/فيديو المنتجات) قابلة للتخزين المؤقت
        source: "/media/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
