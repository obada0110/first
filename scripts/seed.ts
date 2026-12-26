/**
 * بذر البيانات الأولية (آمن للتشغيل أكثر من مرة):
 * - إنشاء أول مدير من ADMIN_EMAIL و ADMIN_PASSWORD إن لم يكن موجوداً.
 * - إنشاء منتج تجريبي مؤقت (بدون ملفات، لذلك لا يمكن شراؤه حتى ترفع ملفاته).
 * - إنشاء أسئلة شائعة أولية قابلة للتعديل.
 * تشغيل: npx tsx scripts/seed.ts
 */
import "dotenv/config";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { count, eq } from "drizzle-orm";
import { db } from "../src/db";
import { admins, faqs, productItems, products } from "../src/db/schema";

function scrypt(password: string, salt: Buffer, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password, salt, keylen, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || password.length < 8) {
    console.log("[seed] تخطّي إنشاء المدير: ADMIN_EMAIL أو ADMIN_PASSWORD (8 أحرف على الأقل) غير مضبوط.");
    return;
  }
  const [existing] = await db.select({ id: admins.id }).from(admins).where(eq(admins.email, email)).limit(1);
  if (existing) {
    console.log(`[seed] المدير ${email} موجود بالفعل.`);
    return;
  }
  await db.insert(admins).values({ email, name: "المدير", passwordHash: await hashPassword(password) });
  console.log(`[seed] تم إنشاء المدير ${email}.`);
}

async function seedProduct() {
  const [{ value }] = await db.select({ value: count() }).from(products);
  if (value > 0) {
    console.log("[seed] توجد منتجات بالفعل، تخطّي إنشاء المنتج التجريبي.");
    return;
  }
  const [product] = await db
    .insert(products)
    .values({
      slug: "first-product",
      title: "المنتج الأول (اسم مؤقت)",
      tagline: "حزمة تجريبية مؤقتة - استبدل كل المحتوى من لوحة التحكم",
      description:
        "هذا وصف توضيحي مؤقت للمنتج الأول.\nاستبدله من لوحة التحكم بوصف المنتج النهائي.",
      priceCents: 1000,
      currency: "usd",
      status: "published",
      sortOrder: 0,
    })
    .returning({ id: products.id });

  await db.insert(productItems).values([
    { productId: product.id, kind: "prompt", title: "برومبتات السيناريو (مثال مؤقت)", description: "عنصر توضيحي - استبدله بالمحتوى الفعلي.", sortOrder: 1 },
    { productId: product.id, kind: "template", title: "قالب تقسيم المشاهد (مثال مؤقت)", description: "عنصر توضيحي - استبدله بالمحتوى الفعلي.", sortOrder: 2 },
    { productId: product.id, kind: "workfile", title: "ملف العمل (مثال مؤقت)", description: "عنصر توضيحي - ارفع الملف الحقيقي من لوحة التحكم.", sortOrder: 3 },
    { productId: product.id, kind: "guide", title: "دليل الاستخدام (مثال مؤقت)", description: "عنصر توضيحي - استبدله بالدليل النهائي.", sortOrder: 4 },
    { productId: product.id, kind: "example", title: "مثال تطبيقي (مثال مؤقت)", description: "عنصر توضيحي - استبدله بمثال حقيقي.", sortOrder: 5 },
  ]);
  console.log("[seed] تم إنشاء المنتج التجريبي المؤقت (منشور، بدون ملفات بعد).");
}

async function seedFaqs() {
  const [{ value }] = await db.select({ value: count() }).from(faqs);
  if (value > 0) {
    console.log("[seed] توجد أسئلة شائعة بالفعل، تخطّي البذر.");
    return;
  }
  await db.insert(faqs).values([
    {
      question: "ماذا سأحصل عليه بعد الشراء؟",
      answer: "رابط تحميل آمن يصلك على بريدك بعد تأكيد الدفع، ويتضمن الملفات المعروضة في قسم محتويات الحزمة.",
      sortOrder: 1,
    },
    {
      question: "هل أستطيع تعديل البرومبتات؟",
      answer: "نعم. البرومبتات والقوالب قابلة للتعديل لتناسب فكرتك وأسلوبك.",
      sortOrder: 2,
    },
    {
      question: "هل أحتاج خبرة سابقة؟",
      answer: "لا تحتاج خبرة سابقة. الحزمة مرتبة بخطوات واضحة تبدأ من فكرة الفيديو وتنتهي بالنتيجة النهائية.",
      sortOrder: 3,
    },
    {
      question: "هل أحتاج إلى Claude؟",
      answer: "نعم، يعتمد سير العمل على Claude في كتابة السيناريو وتقسيم المشاهد وتجهيز البرومبتات. الاشتراك فيه يكون من مسؤوليتك وفق شروطه.",
      sortOrder: 4,
    },
    {
      question: "هل أحتاج إلى ElevenLabs؟",
      answer: "نعم، التعليق الصوتي تنشئه أنت بنفسك عبر ElevenLabs. الحزمة لا تتضمن الصوت ولا اشتراكات الخدمات.",
      sortOrder: 5,
    },
    {
      question: "كيف سأحصل على الملفات؟",
      answer: "بعد تأكيد الدفع يُرسل رابط التحميل إلى بريدك. الرابط شخصي وله صلاحية زمنية وعدد محدد من التحميلات.",
      sortOrder: 6,
    },
    {
      question: "هل توجد تحديثات مستقبلية؟",
      answer: "سيتم الإعلان عن التحديثات هنا عند اعتمادها. (محتوى مؤقت - يمكن تعديله من لوحة التحكم.)",
      sortOrder: 7,
    },
    {
      question: "هل يمكنني التواصل عند مواجهة مشكلة؟",
      answer: "نعم، تواصل معنا عبر بريد الدعم المعروض في تذييل الصفحة، وأرفق رقم الطلب.",
      sortOrder: 8,
    },
  ]);
  console.log("[seed] تم إنشاء الأسئلة الشائعة الأولية.");
}

async function main() {
  await seedAdmin();
  await seedProduct();
  await seedFaqs();
  console.log("[seed] انتهى.");
  process.exit(0);
}

main().catch((error) => {
  console.error("[seed] فشل:", error);
  process.exit(1);
});
