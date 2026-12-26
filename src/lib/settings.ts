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
  "brand.name": "من صُنع قناة «تقدر تبنيها»",
  "brand.tagline": "حزم رقمية لصناعة الفيديوهات بالذكاء الاصطناعي",
  "brand.owner": "تقدر تبنيها",
  "brand.supportEmail": "",
  "brand.supportUrl": "",

  "hero.badge": "حزمة تساعدك على صنع فيديوهات يمكن أن تربح منها",
  "hero.title": "حوّل فكرتك إلى فيديو احترافي بالذكاء الاصطناعي، خطوة بخطوة",
  "hero.subtitle":
    "هذه الحزمة ستساعدك على صناعة فيديوهات بالذكاء الاصطناعي يمكن أن تكسب منها أرباحاً. تشرح لك سير العمل كاملاً مع Claude من الكمبيوتر أو الجوال: من كتابة السيناريو وتقسيم المشاهد، إلى البرومبتات والملفات الجاهزة، وصولاً إلى الفيديو النهائي. الفيديو الذي تصنعه ملكك، ويمكنك الربح منه وفق شروط الأدوات والمنصات التي تستخدمها. الصوت تنشئه أنت عبر ElevenLabs.",
  "hero.primaryCta": "اشترِ الحزمة",
  "hero.secondaryCta": "شاهد الفيديو التجريبي",

  "demo.heading": "شاهد نموذجاً حقيقياً لما ستنتجه",
  "demo.description": "فيديو عرض يوضح النتيجة التي يمكن الوصول إليها باستخدام الحزمة.",
  "demo.videoUrl": "",

  "problem.heading": "لماذا يتعثر أغلب الناس عند صناعة الفيديو بالذكاء الاصطناعي؟",
  "problem.items":
    "لا تعرف كيف تكتب السيناريو | تحتاج إلى هيكل واضح يحوّل الفكرة إلى مشاهد.\nصعوبة تنظيم المشاهد | كل مشهد يحتاج وصفاً وتوقيتاً وانتقالاً مختلفاً.\nلا تعرف كيف تكتب البرومبتات | البرومبت الضعيف ينتج نتائج عشوائية ومتفاوتة.\nتضيع وقتك في التجربة العشوائية | تعيد التوليد مراراً دون معيار واضح للجودة.\nيصعب الحفاظ على ترابط المشاهد | الشخصيات والأسلوب يتغيران بين المشهد والآخر.",
  "solution.heading": "كيف تنظّم الحزمة هذه العملية؟",
  "solution.text":
    "الحزمة تقدّم لك مساراً مرتباً من الفكرة إلى الفيديو: قوالب للسيناريو والمشاهد، برومبتات جاهزة قابلة للتعديل، وملفات عمل تحافظ على ترابط المشاهد، مع دليل يشرح كل خطوة.",

  "how.heading": "خمس خطوات من الفكرة إلى الفيديو النهائي",
  "how.items":
    "اختر فكرة الفيديو | حدّد الموضوع والجمهور والمدة المناسبة.\nافتح الملفات واستخدم البرومبتات مع Claude | ابدأ بالبرومبتات المرتبة حسب المرحلة.\nينفّذ Claude مراحل الإنتاج | من السيناريو وتقسيم المشاهد حتى تجهيز الإخراج.\nأنشئ التعليق الصوتي بنفسك عبر ElevenLabs | ارفع النص واختر الصوت الذي يناسبك.\nاحصل على الفيديو النهائي | اجمع العناصر وراجع النتيجة وانشرها.",

  "package.heading": "ماذا ستحصل عليه داخل الحزمة؟",
  "package.description": "محتوى توضيحي مؤقت - يُستبدل بالمحتوى النهائي من لوحة التحكم.",
  "products.heading": "المنتجات",

  "audience.heading": "لمن هذه الحزمة؟",
  "audience.items":
    "صناع المحتوى الذين يريدون فيديوهات أسرع وأكثر احترافية\nأصحاب قنوات YouTube وFacebook وTikTok\nالمهتمون بصناعة الفيديوهات بالذكاء الاصطناعي\nالمبتدئون الذين يريدون اتباع خطوات منظمة\nمن يريد إنتاج محتوى تعليمي أو وثائقي بصري",

  "requirements.heading": "ما الذي تحتاجه للبدء؟",
  "requirements.items":
    "Claude | يعمل على الكمبيوتر والجوال، وهو أداة الكتابة والتنفيذ الرئيسية في سير العمل\nElevenLabs | يمكنك البدء بخطته المجانية للتجربة. الخطة المجانية للاستخدام الشخصي وغير التجاري، والربح من الفيديو يحتاج خطة مدفوعة تشمل حقوق الاستخدام التجاري\nأداة مونتاج أو توليد الفيديو | حسب ما يناسب مرحلة الإنتاج لديك",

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
