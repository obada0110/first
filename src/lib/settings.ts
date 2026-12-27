import { db } from "@/db";
import { siteSettings } from "@/db/schema";

export type FieldType = "text" | "textarea" | "url" | "video";

export interface SettingField {
  key: string;
  label: string;
  type: FieldType;
  hint?: string;
  /** الحقول التي تحتوي على قوائم: سطر لكل عنصر، و"عنوان | وصف" للأزواج */
  listHint?: string;
}

export interface SettingGroup {
  id: string;
  title: string;
  fields: SettingField[];
}

/**
 * مخطط إعدادات الموقع. كل الحقول قابلة للتعديل من لوحة التحكم.
 * القيم الافتراضية مؤقتة ويمكن استبدالها بالكامل.
 */
export const SETTINGS_SCHEMA: SettingGroup[] = [
  {
    id: "brand",
    title: "الهوية والتواصل",
    fields: [
      { key: "brand.name", label: "اسم المشروع", type: "text", hint: "اسم مؤقت - غيّره متى شئت" },
      { key: "brand.tagline", label: "الشعار المختصر", type: "text" },
      { key: "brand.owner", label: "صاحب الحقوق (يظهر في التذييل)", type: "text", hint: "مثال: اسم القناة أو اسمك" },
      { key: "brand.supportEmail", label: "بريد الدعم", type: "text", hint: "يظهر للزوار في التذييل وصفحة الأسئلة" },
      { key: "brand.supportUrl", label: "رابط تواصل إضافي (اختياري)", type: "url" },
      { key: "social.youtube", label: "رابط قناة يوتيوب", type: "url", hint: "يظهر في التذييل" },
      { key: "social.facebook", label: "رابط صفحة فيسبوك", type: "url", hint: "يظهر في التذييل" },
    ],
  },
  {
    id: "hero",
    title: "الواجهة الرئيسية",
    fields: [
      { key: "hero.badge", label: "شارة صغيرة فوق العنوان", type: "text" },
      { key: "hero.title", label: "العنوان التسويقي", type: "textarea" },
      { key: "hero.subtitle", label: "الوصف المختصر", type: "textarea" },
      { key: "hero.primaryCta", label: "نص زر الشراء", type: "text" },
      { key: "hero.secondaryCta", label: "نص زر الفيديو التجريبي", type: "text" },
    ],
  },
  {
    id: "demo",
    title: "فيديو العرض التجريبي (الصفحة الرئيسية)",
    fields: [
      { key: "demo.heading", label: "العنوان", type: "text" },
      { key: "demo.description", label: "الوصف", type: "textarea" },
      {
        key: "demo.videoUrl",
        label: "رابط الفيديو أو الملف المرفوع",
        type: "video",
        hint: "يقبل رابط YouTube أو Vimeo أو رابط mp4 مباشر، أو ارفع فيديو من الزر",
      },
    ],
  },
  {
    id: "problem",
    title: "المشكلة والحل",
    fields: [
      { key: "problem.heading", label: "عنوان قسم المشكلة", type: "text" },
      { key: "problem.items", label: "الصعوبات", type: "textarea", listHint: "عنوان | وصف - سطر لكل صعوبة" },
      { key: "solution.heading", label: "عنوان قسم الحل", type: "text" },
      { key: "solution.text", label: "نص الحل", type: "textarea" },
    ],
  },
  {
    id: "how",
    title: "كيف يعمل المنتج؟",
    fields: [
      { key: "how.heading", label: "العنوان", type: "text" },
      { key: "how.items", label: "المراحل", type: "textarea", listHint: "عنوان | وصف - سطر لكل مرحلة" },
    ],
  },
  {
    id: "package",
    title: "محتويات الحزمة والعناوين العامة",
    fields: [
      { key: "package.heading", label: "عنوان قسم محتويات الحزمة", type: "text" },
      { key: "package.description", label: "وصف قسم محتويات الحزمة", type: "textarea" },
      { key: "products.heading", label: "عنوان قسم المنتجات", type: "text" },
    ],
  },
  {
    id: "audience",
    title: "لمن هذا المنتج؟",
    fields: [
      { key: "audience.heading", label: "العنوان", type: "text" },
      { key: "audience.items", label: "الفئات", type: "textarea", listHint: "سطر لكل فئة" },
    ],
  },
  {
    id: "requirements",
    title: "المتطلبات",
    fields: [
      { key: "requirements.heading", label: "العنوان", type: "text" },
      { key: "requirements.items", label: "الأدوات المطلوبة", type: "textarea", listHint: "اسم | ملاحظة - سطر لكل أداة" },
    ],
  },
  {
    id: "faq",
    title: "الأسئلة الشائعة",
    fields: [{ key: "faq.heading", label: "عنوان القسم", type: "text" }],
  },
  {
    id: "policies",
    title: "السياسات (تظهر في التذييل)",
    fields: [
      { key: "policies.privacy", label: "سياسة الخصوصية", type: "textarea", hint: "كل سطر يصبح فقرة مستقلة" },
      { key: "policies.terms", label: "شروط الاستخدام", type: "textarea", hint: "كل سطر يصبح فقرة مستقلة" },
      { key: "policies.refund", label: "سياسة الاسترداد", type: "textarea", hint: "كل سطر يصبح فقرة مستقلة" },
    ],
  },
];

export const DEFAULT_SETTINGS: Record<string, string> = {
  "brand.name": "من صنع قناة تقدر تبنيها",
  "brand.tagline": "حزم رقمية لصناعة الفيديوهات بالذكاء الاصطناعي",
  "brand.owner": "تقدر تبنيها",
  "brand.supportEmail": "ubada0116@gmail.com",
  "brand.supportUrl": "",
  "social.youtube": "https://youtube.com/@taqdartabniha?si=eVbftwHSAoaSLcJ1",
  "social.facebook": "https://www.facebook.com/taqdartabniha",

  "hero.badge": "حزمة تساعدك على صنع فيديوهات يمكن أن تربح منها",
  "hero.title": "حوّل فكرتك إلى فيديو احترافي بالذكاء الاصطناعي، خطوة بخطوة",
  "hero.subtitle":
    "الحزمة تفيدك في إنشاء فيديوهات تعليمية بالذكاء الاصطناعي مع Claude، خطوة بخطوة.",
  "hero.primaryCta": "شراء الآن",
  "hero.secondaryCta": "شاهد الفيديو التجريبي",

  "demo.heading": "شاهد نموذجاً حقيقياً لما ستنتجه",
  "demo.description": "فيديو عرض يوضح النتيجة التي يمكن الوصول إليها باستخدام الحزمة.",
  "demo.videoUrl": "/videos/demo-vertical.mp4",

  "problem.heading": "لماذا يتعثر أغلب الناس عند صناعة الفيديو بالذكاء الاصطناعي؟",
  "problem.items":
    "لا تعرف كيف تكتب السيناريو | تحتاج إلى هيكل واضح يحوّل الفكرة إلى مشاهد.\nصعوبة تنظيم المشاهد | كل مشهد يحتاج وصفاً وتوقيتاً وانتقالاً مختلفاً.\nلا تعرف كيف تكتب البرومبتات | البرومبت الضعيف ينتج نتائج عشوائية ومتفاوتة.\nتضيع وقتك في التجربة العشوائية | تعيد التوليد مراراً دون معيار واضح للجودة.\nيصعب الحفاظ على ترابط المشاهد | الشخصيات والأسلوب يتغيران بين المشهد والآخر.",
  "solution.heading": "كيف تنظّم الحزمة هذه العملية؟",
  "solution.text":
    "الحزمة تقدّم لك مساراً مرتباً من الفكرة إلى الفيديو، مع ملف عمل قابل للتعديل، ودليل استخدام يشرح كل خطوة، ومثال تطبيقي.",

  "how.heading": "خمس خطوات من الفكرة إلى الفيديو النهائي",
  "how.items":
    "صدّر الحزمة لكلود | افتح ملف العمل والدليل في Claude لتبدأ.\nاختر فكرة الفيديو | حدّد الموضوع والجمهور والمدة المناسبة.\nجهّز التعليق الصوتي | ElevenLabs ورصيده المجاني يكفيك في البداية.\nكلود يكتب ويعدّل ويقصّ ويُنتج الفيديو بنفسه | من السيناريو وتقسيم المشاهد حتى الفيديو الجاهز.\nكلود يسلّمك الفيديو النهائي | ويعدّله لك إذا أردت تعديله.",

  "package.heading": "ماذا ستحصل عليه داخل الحزمة؟",
  "package.description": "ما تحصل عليه داخل الحزمة: ملف عمل قابل للتعديل، ودليل استخدام، ومثال تطبيقي كامل.",
  "products.heading": "المنتجات",

  "audience.heading": "لمن هذه الحزمة؟",
  "audience.items":
    "صناع المحتوى الذين يريدون فيديوهات أسرع وأكثر احترافية\nأصحاب قنوات YouTube وFacebook وTikTok\nالمهتمون بصناعة الفيديوهات بالذكاء الاصطناعي\nالمبتدئون الذين يريدون اتباع خطوات منظمة\nمن يريد إنتاج محتوى تعليمي أو وثائقي بصري",

  "requirements.heading": "ما الذي تحتاجه للبدء؟",
  "requirements.items":
    "Claude | يعمل على الكمبيوتر والجوال، وهو المنتج والمحرر في سير العمل كله\nElevenLabs | ورصيده المجاني يكفيك في البداية. الخطة المجانية للاستخدام الشخصي وغير التجاري، والربح من الفيديو يحتاج خطة مدفوعة تشمل حقوق الاستخدام التجاري",

  "faq.heading": "الأسئلة الشائعة",

  "policies.privacy":
    "نجمع بريدك الإلكتروني فقط لإرسال تأكيد الشراء ورابط التحميل.\nلا نشارك بياناتك مع أطراف أخرى إلا مزودي الخدمات الضروريين لإتمام الدفع والتسليم.\n(نص مؤقت - يُستبدل بسياسة الخصوصية النهائية.)",
  "policies.terms":
    "المنتجات رقمية ولا تُسلَّم بشكل مادي.\nرابط التحميل شخصي وله صلاحية زمنية وعدد محدد من التحميلات.\n(نص مؤقت - يُستبدل بشروط الاستخدام النهائية.)",
  "policies.refund":
    "نظراً لطبيعة المنتجات الرقمية، تُحدَّد شروط الاسترداد هنا.\n(نص مؤقت - يُستبدل بسياسة الاسترداد النهائية.)",
};

const ALLOWED_KEYS = new Set(SETTINGS_SCHEMA.flatMap((g) => g.fields.map((f) => f.key)));

export function isAllowedSettingKey(key: string): boolean {
  return ALLOWED_KEYS.has(key);
}

/** يعيد كل الإعدادات: القيم من قاعدة البيانات مع الرجوع للقيم الافتراضية */
export async function getSettings(): Promise<Record<string, string>> {
  const rows = await db.select().from(siteSettings);
  const result: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    result[row.key] = row.value;
  }
  return result;
}

/** تحويل النص متعدد الأسطر إلى قائمة نصوص غير فارغة */
export function parseLines(value: string | undefined): string[] {
  return (value ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** تحويل "عنوان | وصف" إلى أزواج */
export function parsePairs(value: string | undefined): { title: string; text: string }[] {
  return parseLines(value).map((line) => {
    const [title, ...rest] = line.split("|");
    return { title: title.trim(), text: rest.join("|").trim() };
  });
}
