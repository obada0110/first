/**
 * قراءة متغيرات البيئة في مكان واحد. لا يُصدَّر أي مفتاح سري إلى المتصفح.
 */
import path from "node:path";

const bool = (v: string | undefined, d = false) => (v == null ? d : ["1", "true", "yes"].includes(v.toLowerCase()));
const int = (v: string | undefined, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : d;
};

export const env = {
  get appUrl() {
    return (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  },
  get authSecret() {
    const s = process.env.AUTH_SECRET || "";
    if (process.env.NODE_ENV === "production" && s.length < 32) {
      throw new Error("AUTH_SECRET يجب أن يكون 32 حرفًا على الأقل في بيئة الإنتاج");
    }
    return s || "dev-only-insecure-secret";
  },
  get databaseUrl() {
    return process.env.DATABASE_URL || "file:./data/store.db";
  },
  get databaseAuthToken() {
    return process.env.DATABASE_AUTH_TOKEN || undefined;
  },
  get storageDir() {
    return path.resolve(process.cwd(), process.env.STORAGE_DIR || "./storage");
  },
  get paymentProvider() {
    return (process.env.PAYMENT_PROVIDER || "none").toLowerCase();
  },
  get emailProvider() {
    return (process.env.EMAIL_PROVIDER || "none").toLowerCase();
  },
  get emailFrom() {
    return process.env.EMAIL_FROM || "";
  },
  stripe: {
    get secretKey() {
      return process.env.STRIPE_SECRET_KEY || "";
    },
    get webhookSecret() {
      return process.env.STRIPE_WEBHOOK_SECRET || "";
    },
  },
  resend: {
    get apiKey() {
      return process.env.RESEND_API_KEY || "";
    },
  },
  smtp: {
    get host() {
      return process.env.SMTP_HOST || "";
    },
    get port() {
      return int(process.env.SMTP_PORT, 587);
    },
    get secure() {
      return bool(process.env.SMTP_SECURE, false);
    },
    get user() {
      return process.env.SMTP_USER || "";
    },
    get pass() {
      return process.env.SMTP_PASS || "";
    },
  },
  get downloadTtlHours() {
    return int(process.env.DOWNLOAD_LINK_TTL_HOURS, 168);
  },
  get downloadMaxUses() {
    return int(process.env.DOWNLOAD_LINK_MAX_USES, 20);
  },
  get maxUploadBytes() {
    return int(process.env.MAX_UPLOAD_MB, 1024) * 1024 * 1024;
  },
  get isProd() {
    return process.env.NODE_ENV === "production";
  },
};
