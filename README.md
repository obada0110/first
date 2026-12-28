# منصة بيع المنتجات الرقمية (عربي - RTL)

موقع متكامل لبيع المنتجات الرقمية مبني بـ **Next.js (App Router)** ومُجهَّز بنسخة واحدة موحّدة للنشر المجاني والتجاري:

- **الاستضافة:** Netlify Free (`netlify.toml` + `@netlify/plugin-nextjs`)
- **قاعدة البيانات:** Neon Free (PostgreSQL — بدون تاريخ انتهاء)
- **تخزين الملفات والوسائط:** Cloudflare R2 (10 GB مجاناً + نقل بيانات مجاني بدون رسوم egress)
- **البريد الإلكتروني (التسليم):** Resend Free (3,000 رسالة/شهر، 100 رسالة/يوم)
- **الدفع الإلكتروني:** Stripe Checkout (قابل للتوسعة لإضافة مزودين آخرين في `src/lib/payments/`)

## الهيكل المختصر

| المسار | الوظيفة |
| --- | --- |
| `src/app/page.tsx` | الصفحة الرئيسية التسويقية (تُقرأ من قاعدة البيانات) |
| `src/app/products/[slug]` | صفحة تفاصيل كل منتج وشرائه |
| `src/app/checkout/success` | حالة الطلب بعد الدفع (تظهر "ناجح" فقط بعد تأكيد المزود) |
| `src/app/download/[token]` | صفحة التحميل الآمن للمشتري |
| `src/app/uploads/[kind]/[file]` | إعادة توجيه موقّعة لصور الغلاف وفيديوهات العرض من بادئة `media/` فقط في R2 |
| `src/app/api/download/[token]/[fileId]` | التحقق من الدفع والرابط ثم إعادة التوجيه لرابط R2 مؤقت (5 دقائق) |
| `src/app/admin/*` | لوحة التحكم (محمية بجلسة موقّعة) |
| `src/lib/storage.ts` | تخزين Cloudflare R2 بروابط موقّعة (رفع مباشر + تحميل آمن) |
| `src/lib/payments/` | واجهة مزودي الدفع + Stripe |
| `src/lib/orders.ts` | الطلبات، أحداث الدفع، التسليم |
| `src/lib/email.ts` | إرسال البريد عبر Resend |
| `src/db/schema.ts` | مخطط قاعدة البيانات |
| `netlify.toml` | إعدادات البناء والنشر على Netlify |

## خطوات النشر (النسخة المعتمدة)

### 1. قاعدة البيانات (Neon)
1. أنشئ مشروعاً مجانياً على [Neon](https://neon.tech).
2. انسخ رابط الاتصال **Pooled** (ينتهي بـ `?sslmode=require`) إلى `DATABASE_URL`.
3. من جهازك أو الطرفية نفّذ:
   - `npx drizzle-kit push --force`
   - `npx tsx scripts/seed.ts` (لإنشاء أول مدير ومنتج مؤقت وأسئلة شائعة أولية).

### 2. تخزين الملفات (Cloudflare R2)
1. أنشئ حاوية (Bucket) جديدة خاصة بالكامل (**Public Access معطّل**).
   - ملفات المنتجات تُحفظ تحت `products/<productId>/...`
   - صور الغلاف والفيديوهات تُحفظ تحت `media/<images|videos>/...`
2. أنشئ مفتاح API بصلاحية **Object Read & Write** على هذه الحاوية فقط، وضع القيم في:
   - `R2_ACCOUNT_ID`
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET_NAME`
3. أضف سياسة **CORS** في إعدادات الحاوية حتى يتمكن المتصفح من رفع الملفات مباشرة (استبدل النطاق بنطاق موقعك):

```json
[
  {
    "AllowedOrigins": ["https://your-site.netlify.app", "http://localhost:3000"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 3600
  }
]
```

> الرفع يتم مباشرة من متصفح المدير إلى R2 عبر رابط موقّع، مما يتجاوز حدود حجم الدوال في Netlify ويدعم رفع ملفات حتى 500 ميجابايت.

### 3. استضافة الموقع (Netlify)
1. ارفع المشروع إلى مستودع GitHub خاص.
2. في [Netlify](https://netlify.com): **Add new site → Import an existing project** واختر المستودع.
   سيُقرأ ملف `netlify.toml` تلقائياً (`npm run build` و`.next` و`@netlify/plugin-nextjs`).
3. أضف متغيرات البيئة من `.env.example` في **Site settings → Environment variables**.
   (لا ترفع ملف `.env` إلى المستودع.)
4. نفّذ **Deploy site**.

### 4. البريد الإلكتروني (Resend)
1. أنشئ حساباً على [Resend](https://resend.com) ووثّق نطاقك (Domain).
2. اضبط `RESEND_API_KEY` و`EMAIL_FROM`.
   (عند عدم ضبطهما تبقى الحالة "غير مفعّل" في لوحة التحكم ويمكن نسخ روابط التحميل يدوياً من صفحة الطلبات.)

### 5. بوابة الدفع (Stripe)
> تأكد من أن Stripe تدعم استقبال الأموال وتسويتها إلى حسابك البنكي وبلدك.

1. اضبط `STRIPE_SECRET_KEY` و`STRIPE_WEBHOOK_SECRET` و`PAYMENT_PROVIDER=stripe`.
2. أضف webhook يشير إلى `https://your-domain/api/payments/webhook/stripe` للأحداث:
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`.
3. لا يُعتمد أي طلب ولا يُسمح بالتحميل إلا بعد webhook موقّع يتطابق فيه المبلغ والعملة.

## الأمان

- حاوية R2 خاصة بالكامل ولا تُكشف مفاتيحها أو روابطها الدائمة لأي زائر.
- مسار `/uploads/[kind]/[file]` لا يقرأ إلا من بادئة `media/` ولا يمكنه الوصول إلى `products/`.
- روابط تحميل المنتجات عشوائية (32 بايت)، يُخزَّن hash لها فقط، ولها صلاحية وعدد تحميلات محدد.
- التحميل يتطلب طلباً مدفوعاً مؤكداً، ثم يُحوَّل المشتري إلى رابط R2 موقّع لمدة 5 دقائق فقط.
- جلسات المدير موقّعة بـ HMAC مع حد لمحاولات تسجيل الدخول الفاشلة.

## التشغيل المحلي

1. انسخ `.env.example` إلى `.env` واضبط القيم.
2. `npm install`
3. `npx drizzle-kit push --force`
4. `npx tsx scripts/seed.ts`
5. `npm run dev`

لتغيير كلمة مرور المدير: `npx tsx scripts/create-admin.ts admin@example.com "كلمة-مرور-قوية"`
