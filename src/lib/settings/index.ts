import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { db, schema } from "../db";
import { SETTING_SCHEMAS, type SettingKey, type SettingValue } from "./schema";
import { DEFAULT_HOME, DEFAULT_POLICIES, DEFAULT_SITE } from "./defaults";

const DEFAULTS: { [K in SettingKey]: SettingValue<K> } = { site: DEFAULT_SITE, home: DEFAULT_HOME, policies: DEFAULT_POLICIES };

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** دمج عميق: القيم المخزّنة فوق الافتراضيات (حتى لا تنكسر الصفحة إن أُضيف حقل جديد لاحقًا) */
function deepMerge<T>(base: T, over: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(over)) return (over === undefined ? base : over) as T;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = deepMerge((base as Record<string, unknown>)[k], v);
  return out as T;
}

export const getSetting = cache(async <K extends SettingKey>(key: K): Promise<SettingValue<K>> => {
  const d = await db();
  const row = await d.select().from(schema.siteSettings).where(eq(schema.siteSettings.key, key)).get();
  const merged = row ? deepMerge(DEFAULTS[key], safeParse(row.valueJson)) : DEFAULTS[key];
  const parsed = SETTING_SCHEMAS[key].safeParse(merged);
  return (parsed.success ? parsed.data : DEFAULTS[key]) as SettingValue<K>;
});

export async function setSetting<K extends SettingKey>(key: K, value: SettingValue<K>) {
  const parsed = SETTING_SCHEMAS[key].parse(value);
  const d = await db();
  await d
    .insert(schema.siteSettings)
    .values({ key, valueJson: JSON.stringify(parsed), updatedAt: new Date() })
    .onConflictDoUpdate({ target: schema.siteSettings.key, set: { valueJson: JSON.stringify(parsed), updatedAt: new Date() } });
}

function safeParse(s: string) {
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}

export { DEFAULTS as SETTING_DEFAULTS };
