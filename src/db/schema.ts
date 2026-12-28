import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const productStatusEnum = pgEnum("product_status", ["published", "hidden"]);
export const orderStatusEnum = pgEnum("order_status", ["pending", "paid", "failed"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "succeeded", "failed"]);
export const deliveryStatusEnum = pgEnum("delivery_status", [
  "not_sent",
  "sent",
  "failed",
  "not_configured",
]);
export const productItemKindEnum = pgEnum("product_item_kind", [
  "prompt",
  "template",
  "workfile",
  "guide",
  "example",
]);

const createdAtCol = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAtCol = () => timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();

/** حسابات المديرين (المصرح لهم فقط) */
export const admins = pgTable("admins", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default(""),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAtCol(),
});

/** المنتجات الرقمية (قابلة للتوسع) */
export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    tagline: text("tagline").notNull().default(""),
    description: text("description").notNull().default(""),
    /** السعر بالسنت (USD cents) */
    priceCents: integer("price_cents").notNull(),
    currency: text("currency").notNull().default("usd"),
    status: productStatusEnum("status").notNull().default("hidden"),
    coverImageUrl: text("cover_image_url").notNull().default(""),
    demoVideoUrl: text("demo_video_url").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAtCol(),
    updatedAt: updatedAtCol(),
  },
  (t) => [index("products_status_idx").on(t.status, t.sortOrder)],
);

/** محتويات الحزمة المعروضة للزائر (برومبتات، قوالب، ملفات عمل، دليل، أمثلة) */
export const productItems = pgTable(
  "product_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    kind: productItemKindEnum("kind").notNull().default("prompt"),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAtCol(),
  },
  (t) => [index("product_items_product_idx").on(t.productId)],
);

/** ملفات المنتج الخاصة - تُخزَّن خارج المجلد العام ولا تُكشف مسارات الملفات */
export const productFiles = pgTable(
  "product_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    originalName: text("original_name").notNull(),
    storageKey: text("storage_key").notNull().unique(),
    mimeType: text("mime_type").notNull().default("application/octet-stream"),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull().default(0),
    createdAt: createdAtCol(),
  },
  (t) => [index("product_files_product_idx").on(t.productId)],
);

/** الطلبات - status هي حالة الدفع الفعلية للطلب */
export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    productTitle: text("product_title").notNull(),
    buyerEmail: text("buyer_email").notNull(),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("usd"),
    status: orderStatusEnum("status").notNull().default("pending"),
    deliveryStatus: deliveryStatusEnum("delivery_status").notNull().default("not_sent"),
    deliveryError: text("delivery_error"),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: createdAtCol(),
    updatedAt: updatedAtCol(),
  },
  (t) => [index("orders_status_idx").on(t.status), index("orders_product_idx").on(t.productId)],
);

/** تفاصيل الدفع لكل محاولة/جلسة دفع لدى المزود */
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerSessionId: text("provider_session_id").notNull(),
    providerEventId: text("provider_event_id"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("usd"),
    rawEvent: jsonb("raw_event"),
    createdAt: createdAtCol(),
    updatedAt: updatedAtCol(),
  },
  (t) => [uniqueIndex("payments_provider_session_uidx").on(t.provider, t.providerSessionId)],
);

/** روابط التحميل - يُخزَّن hash للرمز فقط وليس الرمز نفسه */
export const downloadLinks = pgTable(
  "download_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    maxDownloads: integer("max_downloads").notNull().default(20),
    downloadCount: integer("download_count").notNull().default(0),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: createdAtCol(),
  },
  (t) => [index("download_links_order_idx").on(t.orderId)],
);

/** إعدادات الموقع والمحتوى (مفتاح/قيمة نصية) */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
  updatedAt: updatedAtCol(),
});

/**
 * حجوزات البريد: يسجّل الزائر بريده لحجز نسخة من منتج لم يُفعَّل شراؤه بعد.
 * لا يُخصم أي مبلغ، ولا يُعد الحجز طلباً مدفوعاً. الإدارة تُصدّرها كملف CSV.
 */
export const reservations = pgTable(
  "reservations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    productTitle: text("product_title").notNull(),
    email: text("email").notNull(),
    /** وقت إرسال رسالة التأكيد للمشتري. يبقى فارغاً إذا فشل الإرسال فتُعاد المحاولة عند إعادة الإرسال */
    confirmationSentAt: timestamp("confirmation_sent_at", { withTimezone: true }),
    createdAt: createdAtCol(),
  },
  (t) => [
    uniqueIndex("reservations_product_email_uq").on(t.productId, t.email),
    index("reservations_created_idx").on(t.createdAt),
  ],
);

/** الأسئلة الشائعة */
export const faqs = pgTable("faqs", {
  id: uuid("id").primaryKey().defaultRandom(),
  question: text("question").notNull(),
  answer: text("answer").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: createdAtCol(),
});

export type Product = typeof products.$inferSelect;
export type ProductItem = typeof productItems.$inferSelect;
export type ProductFile = typeof productFiles.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Faq = typeof faqs.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;
