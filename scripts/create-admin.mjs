// إنشاء حساب مدير أو إعادة تعيين كلمة مروره من سطر الأوامر (مفيد عند نسيان كلمة المرور)
//   node scripts/create-admin.mjs admin@example.com "StrongPass123" "الاسم"
import { createClient } from "@libsql/client";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";

const [email, password, name = "المدير"] = process.argv.slice(2);
if (!email || !password) {
  console.error('الاستخدام: node scripts/create-admin.mjs <email> <password> ["الاسم"]');
  process.exit(1);
}
if (password.length < 10 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
  console.error("كلمة المرور: 10 أحرف على الأقل وتحتوي حروفًا وأرقامًا");
  process.exit(1);
}
const salt = randomBytes(16);
const key = scryptSync(password.normalize("NFKC"), salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
const hash = `scrypt$16384$8$1$${salt.toString("base64")}$${key.toString("base64")}`;

const db = createClient({ url: process.env.DATABASE_URL || "file:./data/store.db", authToken: process.env.DATABASE_AUTH_TOKEN });
const existing = await db.execute({ sql: "select id from admins where email = ?", args: [email.toLowerCase()] });
if (existing.rows.length) {
  await db.execute({ sql: "update admins set password_hash = ? where email = ?", args: [hash, email.toLowerCase()] });
  await db.execute({ sql: "delete from admin_sessions where admin_id = ?", args: [existing.rows[0].id] });
  console.log("✓ تم تحديث كلمة مرور المدير", email);
} else {
  await db.execute({ sql: "insert into admins (id, email, name, password_hash, created_at) values (?, ?, ?, ?, ?)", args: [randomUUID(), email.toLowerCase(), name, hash, Date.now()] });
  console.log("✓ تم إنشاء المدير", email);
}
