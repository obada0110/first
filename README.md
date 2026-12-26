# متجر المنتجات الرقمية

موقع عربي (RTL) لبيع المنتجات الرقمية: صفحة بيع تسويقية، نظام منتجات متعدد، لوحة تحكم كاملة، طلبات ودفع قابل للربط بأي بوابة، وتسليم آمن بروابط تحميل مؤقتة.

> المنتج الأول: حزمة برومبتات وقوالب وسير عمل لصناعة فيديوهات شرح بالذكاء الاصطناعي باستخدام Claude، والتعليق الصوتي عبر ElevenLabs. **اسم المشروع والمنتج مؤقتان** ويُغيَّران من لوحة التحكم.

## التقنيات

| الطبقة | الاختيار | لماذا |
|---|---|---|
| الإطار | Next.js 15 (App Router) + TypeScript + Tailwind | صفحات خادم آمنة، Server Actions للنماذج، لا مفاتيح في المتصفح |
| قاعدة البيانات | SQLite عبر libsql + Drizzle ORM | بلا إعداد خارجي محليًا، وتعمل في الإنتاج على قرص دائم أو عبر Turso بتغيير متغير واحد |
| الملفات | مخزن محلي بسلّتين `private` و`public` خلف واجهة `StorageProvider` | ملفات المنتجات لا تُقدَّم مباشرة أبدًا؛ يمكن استبداله بـ S3/Supabase Storage |
| الدفع | واجهة `PaymentProvider` + سجلّ مزوّدين | إضافة بوابة = ملف واحد، دون تعديل الصفحات أو الجداول |
| البريد | `EmailProvider` (Resend أو SMTP) | كل رسالة تُسجَّل في `email_log` بحالتها |
| الخطوط | Cairo + IBM Plex Sans Arabic (محليًا عبر fontsource) | لا اعتماد على Google Fonts وقت التشغيل |

## التشغيل محليًا

```bash
npm install
cp .env.example .env.local      # عدّل AUTH_SECRET على الأقل
npm run dev                     # http://localhost:3000
```

- أول زيارة لـ `/admin` تفتح صفحة **إعداد حساب المدير** (مرة واحدة فقط).
- قاعدة البيانات تُنشأ وتُرحَّل تلقائيًا عند الإقلاع، ويُضاف المنتج الأول بمحتوى توضيحي.
- نسيت كلمة المرور؟ `node scripts/create-admin.mjs you@example.com "NewPass123"`

## الهيكل

```
src/
  app/                      الصفحات والمسارات
    page.tsx                الصفحة الرئيسية (صفحة بيع المنتج الأول + شبكة بقية المنتجات)
    p/[slug]                صفحة بيع لكل منتج
    checkout/[slug]         إدخال البريد وبدء الدفع
    order/[id]              حالة الطلب / النجاح (محمية برمز وصول)
    download/[token]        صفحة التحميل الآمنة + بث الملفات
    media/[...path]         الوسائط العامة فقط (صور/فيديو العرض)
    api/webhooks/[provider] استقبال إشعارات بوابات الدفع
    api/admin/upload        رفع الملفات بالبث (للمدير فقط)
    admin/                  لوحة التحكم (منتجات، طلبات، محتوى، إعدادات، تكاملات)
  lib/
    db/schema.ts            الجداول (Drizzle)
    payments/               واجهة الدفع + المزوّدون (none, stripe) + معالجة Webhook
    email/                  واجهة البريد + القوالب
    storage/                التخزين الخاص/العام
    orders.ts               إنشاء الطلب، تأكيد الدفع، التسليم، روابط التحميل، الإحصائيات
    settings/               إعدادات الموقع ومحتوى الصفحة (Zod + افتراضيات)
    auth/                   كلمات المرور (scrypt) والجلسات
drizzle/                    ملفات الترحيل
scripts/                    migrate / create-admin
tests/                      اختبارات شاملة عبر HTTP
```

## قاعدة البيانات

`admins`, `admin_sessions`, `products`, `product_files`, `customers`, `orders`, `payments`, `webhook_events`, `download_links`, `download_events`, `email_log`, `site_settings`.

كل الوصول يتم من كود الخادم. لا يتصل المتصفح بقاعدة البيانات مطلقًا، لذلك لا حاجة لسياسات RLS؛ الحماية تتم عبر `requireAdmin()` في كل صفحة/إجراء إداري، ورموز وصول مجزّأة للطلبات وروابط التحميل.

للانتقال إلى Postgres (Supabase) لاحقًا: الجداول معرّفة في ملف واحد (`schema.ts`) ويمكن إعادة كتابتها بـ `pg-core` مع الإبقاء على بقية الكود كما هو.

## الدفع

- الافتراضي `PAYMENT_PROVIDER=none`: زر الشراء يسجّل طلبًا **معلّقًا** ببريد الزائر ويخبره بوضوح أن الدفع غير متاح. لا تُعرض أي عملية كناجحة دون تأكيد حقيقي.
- `stripe`: تنفيذ مرجعي كامل (Checkout + Webhook بتوقيع HMAC + idempotency + مطابقة المبلغ والعملة). **لم يُختبر بمفاتيح حقيقية** داخل هذا المستودع؛ فعّله فقط إن كان Stripe يدعم بلد حسابك.
- التأكيد اليدوي من لوحة التحكم (لطلب معلّق) هو إجراء بشري موثّق بملاحظة واسم المدير، ويُستخدم عند استلام المبلغ خارج البوابة (تحويل بنكي مثلًا).

### إضافة بوابة جديدة

1. أنشئ `src/lib/payments/providers/<name>.ts` ينفّذ `PaymentProvider` (`createCheckout` + `parseWebhook`).
2. سجّله في `PROVIDERS` داخل `src/lib/payments/index.ts`.
3. اضبط `PAYMENT_PROVIDER=<name>` ومفاتيحه، ووجّه إشعارات البوابة إلى `APP_URL/api/webhooks/<name>`.

## التسليم

عند تأكيد الدفع (من Webhook أو يدويًا): يُحدَّث الطلب → يُسجَّل الدفع → يُنشأ رابط تحميل (رمز عشوائي مخزّن مجزّأً، بصلاحية زمنية وعدد مرات) → يُرسل بريد التأكيد (أو يُسجَّل «لم تُرسل» إن لم تكن خدمة البريد مفعّلة) → يظهر الرابط للمشتري في صفحة طلبه وللمدير في لوحة التحكم. إعادة الإرسال تُلغي الرابط السابق وتُنشئ رابطًا جديدًا.

## الاختبارات

```bash
npm run dev                 # أو npm run build && npm start
node tests/e2e.mjs          # 27 فحصًا: الإعداد، الدخول، الرفع، الحماية، الشراء، التأكيد، التحميل، الإدارة
```

اختبار مسار البوابة بإشعارات موقّعة فعليًا:

```bash
PAYMENT_PROVIDER=stripe STRIPE_SECRET_KEY=sk_test_x STRIPE_WEBHOOK_SECRET=whsec_test \
DATABASE_URL=file:./data/test-webhook.db STORAGE_DIR=./storage-test npm start
DATABASE_URL=file:./data/test-webhook.db STRIPE_WEBHOOK_SECRET=whsec_test node tests/webhook.mjs
```

## النشر

يحتاج التطبيق إلى خادم Node مع **قرص دائم** لقاعدة البيانات ومجلد التخزين (مثل VPS أو Railway/Fly/Render مع Volume). على منصات بلا قرص دائم (Vercel) استخدم Turso لقاعدة البيانات (`DATABASE_URL=libsql://...`) وبدّل `StorageProvider` إلى S3/Supabase Storage.

```bash
npm ci && npm run build
APP_URL=https://your-domain.com AUTH_SECRET=... npm start
```

أعد تشغيل التطبيق بعد أي تغيير في متغيرات البيئة. راجع حالة الخدمات من **لوحة التحكم ← الدفع والبريد**.
