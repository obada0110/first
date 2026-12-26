// تشغيل ترحيلات قاعدة البيانات يدويًا (تعمل تلقائيًا أيضًا عند إقلاع الخادم)
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

const url = process.env.DATABASE_URL || "file:./data/store.db";
const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
console.log("✓ migrations applied to", url);
