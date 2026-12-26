import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";
import { env } from "../env";

export type DB = LibSQLDatabase<typeof schema>;

type Cache = { client?: Client; db?: DB; migrated?: Promise<void> };
const g = globalThis as unknown as { __storeDb?: Cache };
const cache: Cache = (g.__storeDb ??= {});

function ensureFileDir(url: string) {
  if (url.startsWith("file:")) {
    const p = url.slice("file:".length);
    if (p && p !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(process.cwd(), p)), { recursive: true });
  }
}

export function getDb(): DB {
  if (!cache.db) {
    const url = env.databaseUrl;
    ensureFileDir(url);
    cache.client = createClient({ url, authToken: env.databaseAuthToken });
    cache.db = drizzle(cache.client, { schema });
  }
  return cache.db;
}

/** تشغيل الترحيلات مرة واحدة لكل عملية (آمن للاستدعاء المتكرر) */
export function ensureMigrated(): Promise<void> {
  if (!cache.migrated) {
    cache.migrated = (async () => {
      const db = getDb();
      await migrate(db, { migrationsFolder: path.resolve(process.cwd(), "drizzle") });
      if (cache.client && env.databaseUrl.startsWith("file:")) {
        await cache.client.execute("PRAGMA journal_mode = WAL;");
        await cache.client.execute("PRAGMA foreign_keys = ON;");
      }
    })().catch((e) => {
      cache.migrated = undefined;
      throw e;
    });
  }
  return cache.migrated;
}

/** الواجهة المعتادة: قاعدة بيانات جاهزة ومهاجَرة */
export async function db(): Promise<DB> {
  await ensureMigrated();
  return getDb();
}

export { schema };
