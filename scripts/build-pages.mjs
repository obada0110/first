#!/usr/bin/env node
/**
 * بناء نسخة ثابتة (static export) من الصفحات العامة للنشر على GitHub Pages تحت /first/
 *
 * - يعمل على نسخة مؤقتة من المشروع، فلا يغيّر ملفات المستودع ولا إعدادات النشر الأخرى (Netlify).
 * - يستبعد المسارات التي تحتاج خادماً: لوحة الإدارة، وواجهات API، والتحميل، وصفحة نجاح الدفع، وملفات الرفع المحلية.
 * - يحتاج DATABASE_URL لقراءة المنتجات والإعدادات أثناء البناء.
 * - الناتج يُنسخ إلى مجلد docs/ (المصدر الذي تقرأه صفحات GitHub Pages لهذا المستودع).
 *
 * الاستخدام: DATABASE_URL=... node scripts/build-pages.mjs
 */
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execSync } from "node:child_process";

const repo = resolve(new URL("..", import.meta.url).pathname);
const BASE_PATH = "/first";
const SITE_URL = "https://obada0110.github.io/first";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL مطلوب لقراءة المحتوى أثناء البناء.");
  process.exit(1);
}

const work = mkdtempSync(join(tmpdir(), "pages-build-"));
for (const item of ["src", "public", "package.json", "package-lock.json", "tsconfig.json", "next-env.d.ts", "postcss.config.mjs"]) {
  cpSync(join(repo, item), join(work, item), { recursive: true });
}
// نسخ node_modules (بالروابط الصلبة إن أمكن) لأن Turbopack لا يقرأ ملفات خارج مجلد البناء
execSync(`cp -al "${join(repo, "node_modules")}" "${join(work, "node_modules")}" || cp -r "${join(repo, "node_modules")}" "${join(work, "node_modules")}"`);

const app = (...p) => join(work, "src", "app", ...p);
for (const dir of ["admin", "api", "download", "checkout", "uploads"]) rmSync(app(dir), { recursive: true, force: true });

// الصفحات الديناميكية تُعرض مسبقاً من قاعدة البيانات أثناء البناء
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
for (const file of walk(join(work, "src"))) {
  const text = readFileSync(file, "utf8");
  if (text.includes('export const dynamic = "force-dynamic";')) {
    writeFileSync(file, text.replace('export const dynamic = "force-dynamic";\n', ""));
  }
}

// ملفات robots وsitemap تُولَّد ثابتةً أثناء البناء
for (const route of ["robots.ts", "sitemap.ts"]) {
  const file = app(route);
  writeFileSync(file, 'export const dynamic = "force-static";\n' + readFileSync(file, "utf8"));
}

// صفحة المنتج: لا يوجد دفع في النسخة الثابتة، فلا معنى لرسالة الإلغاء
const productPage = app("products", "[slug]", "page.tsx");
let product = readFileSync(productPage, "utf8");
product = product
  .replace("searchParams: Promise<{ canceled?: string }>;", "")
  .replace("{ params, searchParams }: Props", "{ params }: Props")
  .replace("const { canceled } = await searchParams;", "const canceled: string | undefined = undefined;");
product += `
export async function generateStaticParams() {
  const { getPublishedProducts } = await import("@/lib/catalog");
  return (await getPublishedProducts()).map((p) => ({ slug: p.slug }));
}
`;
writeFileSync(productPage, product);

const reservePage = app("reserve", "[slug]", "page.tsx");
writeFileSync(
  reservePage,
  readFileSync(reservePage, "utf8") +
    `
export async function generateStaticParams() {
  const { getPublishedProducts } = await import("@/lib/catalog");
  return (await getPublishedProducts()).map((p) => ({ slug: p.slug }));
}
`,
);

const policyPage = app("policies", "[type]", "page.tsx");
writeFileSync(
  policyPage,
  readFileSync(policyPage, "utf8") +
    `
export async function generateStaticParams() {
  return [{ type: "privacy" }, { type: "terms" }, { type: "refund" }];
}
`,
);

writeFileSync(
  join(work, "next.config.ts"),
  `import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  output: "export",
  basePath: "${BASE_PATH}",
  trailingSlash: true,
  images: { unoptimized: true },
};
export default nextConfig;
`,
);

console.log("[pages] بناء النسخة الثابتة...");
execSync("npx next build", {
  cwd: work,
  stdio: "inherit",
  env: { ...process.env, APP_URL: SITE_URL, NEXT_TELEMETRY_DISABLED: "1" },
});

const out = join(work, "out");
if (!existsSync(out)) {
  console.error("[pages] لم يُنتج مجلد out.");
  process.exit(1);
}

// ملفات الموقع في public تُكتب في الكود بمسارات جذرية (/videos/...)، فنضيف المسار الفرعي للنسخة المنشورة.
// مسارات _next يضيفها Next تلقائياً، لذلك نعالج ما تبقّى فقط.
const rootAssets = /(?<![\w/.-])\/(videos|brand|fonts)\//g;
const rootIcon = /(?<![\w/.-])\/icon\.png/g;
const prefixFiles = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) prefixFiles(full);
    else if (/\.(html|js|css|txt|json)$/.test(entry.name)) {
      const text = readFileSync(full, "utf8");
      const next = text.replace(rootAssets, `${BASE_PATH}/$1/`).replace(rootIcon, `${BASE_PATH}/icon.png`);
      if (next !== text) writeFileSync(full, next);
    }
  }
};
prefixFiles(out);

// نسخ الناتج إلى docs/ مع الإبقاء على ملفات المشروع الأخرى الموجودة فيه
const docs = join(repo, "docs");
for (const entry of readdirSync(out)) {
  rmSync(join(docs, entry), { recursive: true, force: true });
  cpSync(join(out, entry), join(docs, entry), { recursive: true });
}
console.log(`[pages] تم. الناتج في docs/ (${readdirSync(out).length} عنصر). المسار: ${SITE_URL}/`);
rmSync(work, { recursive: true, force: true });
