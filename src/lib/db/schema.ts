/**
 * مخطط قاعدة البيانات (Drizzle ORM / SQLite عبر libsql)
 * كل الوصول إلى هذه الجداول يتم من كود الخادم فقط؛ المتصفح لا يتصل بقاعدة البيانات مطلقًا.
 */
import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";

const now = () => new Date();

/* ---------- المديرون ---------- */
export const admins = sqliteTable("admins", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
  lastLoginAt: integer("last_login_at", { mode: "timestamp_ms" }),
});

export const adminSessions = sqliteTable(
  "admin_sessions",
  {
    id: text("id").primaryKey(), // sha256(token)
    adminId: text("admin_id").notNull().references(() => admins.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
  },
  (t) => [index("admin_sessions_admin_idx").on(t.adminId)],
);

/* ---------- المنتجات ---------- */
export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    tagline: text("tagline").notNull().default(""),
    description: text("description").notNull().default(""),
    priceCents: integer("price_cents").notNull().default(1000),
    currency: text("currency").notNull().default("USD"),
    status: text("status", { enum: ["draft", "published"] }).notNull().default("draft"),
    coverImageKey: text("cover_image_key"),
    demoVideoUrl: text("demo_video_url"),
    demoVideoKey: text("demo_video_key"),
    /** ما يحصل عليه المشتري: [{title, description, icon}] */
    includedJson: text("included_json").notNull().default("[]"),
    /** المتطلبات: [string] */
    requirementsJson: text("requirements_json").notNull().default("[]"),
    badge: text("badge"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
  },
  (t) => [index("products_status_idx").on(t.status)],
);

export const productFiles = sqliteTable(
  "product_files",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    fileName: text("file_name").notNull(),
    storageKey: text("storage_key").notNull(),
    sizeBytes: integer("size_bytes").notNull().default(0),
    mimeType: text("mime_type").notNull().default("application/octet-stream"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
  },
  (t) => [index("product_files_product_idx").on(t.productId)],
);

/* ---------- المشترون والطلبات ---------- */
export const customers = sqliteTable("customers", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
});

export const ORDER_STATUSES = ["pending", "paid", "failed", "refunded", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    productId: text("product_id").notNull().references(() => products.id),
    customerId: text("customer_id").notNull().references(() => customers.id),
    email: text("email").notNull(),
    productNameSnapshot: text("product_name_snapshot").notNull(),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    status: text("status", { enum: ORDER_STATUSES }).notNull().default("pending"),
    paymentProvider: text("payment_provider").notNull().default("none"),
    providerCheckoutId: text("provider_checkout_id"),
    providerPaymentId: text("provider_payment_id"),
    /** رمز وصول لصفحة الطلب (مخزّن مجزّأً) */
    accessTokenHash: text("access_token_hash").notNull(),
    paidAt: integer("paid_at", { mode: "timestamp_ms" }),
    notes: text("notes"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
  },
  (t) => [
    index("orders_status_idx").on(t.status),
    index("orders_email_idx").on(t.email),
    index("orders_created_idx").on(t.createdAt),
    index("orders_checkout_idx").on(t.providerCheckoutId),
  ],
);

export const payments = sqliteTable(
  "payments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerRef: text("provider_ref"),
    status: text("status").notNull(),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    /** الحمولة الخام من البوابة أو ملاحظة التأكيد اليدوي (للمراجعة) */
    payloadJson: text("payload_json"),
    confirmedByAdminId: text("confirmed_by_admin_id"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
  },
  (t) => [index("payments_order_idx").on(t.orderId)],
);

export const webhookEvents = sqliteTable(
  "webhook_events",
  {
    id: text("id").primaryKey(),
    provider: text("provider").notNull(),
    eventId: text("event_id").notNull(),
    eventType: text("event_type"),
    receivedAt: integer("received_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
    processedAt: integer("processed_at", { mode: "timestamp_ms" }),
    status: text("status").notNull().default("received"),
    error: text("error"),
  },
  (t) => [uniqueIndex("webhook_events_provider_event_idx").on(t.provider, t.eventId)],
);

/* ---------- التسليم ---------- */
export const downloadLinks = sqliteTable(
  "download_links",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    /** نسخة مشفّرة (AES-GCM بمفتاح الخادم) لعرض الرابط في صفحة الطلب ولوحة التحكم */
    tokenEnc: text("token_enc").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    maxUses: integer("max_uses").notNull().default(10),
    useCount: integer("use_count").notNull().default(0),
    revokedAt: integer("revoked_at", { mode: "timestamp_ms" }),
    lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
  },
  (t) => [index("download_links_order_idx").on(t.orderId)],
);

export const downloadEvents = sqliteTable(
  "download_events",
  {
    id: text("id").primaryKey(),
    linkId: text("link_id").notNull().references(() => downloadLinks.id, { onDelete: "cascade" }),
    fileId: text("file_id"),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
  },
  (t) => [index("download_events_link_idx").on(t.linkId)],
);

export const emailLog = sqliteTable(
  "email_log",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    toEmail: text("to_email").notNull(),
    subject: text("subject").notNull(),
    template: text("template").notNull(),
    provider: text("provider").notNull(),
    status: text("status", { enum: ["sent", "failed", "skipped"] }).notNull(),
    providerMessageId: text("provider_message_id"),
    error: text("error"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
  },
  (t) => [index("email_log_order_idx").on(t.orderId)],
);

/* ---------- إعدادات الموقع ومحتواه ---------- */
export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  valueJson: text("value_json").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(now),
});

export type Admin = typeof admins.$inferSelect;
export type Product = typeof products.$inferSelect;
export type ProductFile = typeof productFiles.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type DownloadLink = typeof downloadLinks.$inferSelect;
export type EmailLogRow = typeof emailLog.$inferSelect;
