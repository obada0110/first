/**
 * إنشاء أو تحديث كلمة مرور مدير.
 * تشغيل: npx tsx scripts/create-admin.ts <email> <password>
 */
import "dotenv/config";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { admins } from "../src/db/schema";

function scrypt(password: string, salt: Buffer, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(password, salt, keylen, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

async function main() {
  const [email, password] = process.argv.slice(2);
  if (!email || !password || password.length < 8) {
    console.error("الاستخدام: npx tsx scripts/create-admin.ts <email> <password (8+ chars)>");
    process.exit(1);
  }
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  const passwordHash = `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
  const normalized = email.trim().toLowerCase();

  const [existing] = await db.select({ id: admins.id }).from(admins).where(eq(admins.email, normalized)).limit(1);
  if (existing) {
    await db.update(admins).set({ passwordHash }).where(eq(admins.id, existing.id));
    console.log(`تم تحديث كلمة مرور المدير ${normalized}.`);
  } else {
    await db.insert(admins).values({ email: normalized, name: "المدير", passwordHash });
    console.log(`تم إنشاء المدير ${normalized}.`);
  }
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
