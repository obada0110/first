import { z } from "zod";

/** الأيقونات المسموح بها في المحتوى (تُطابق مكوّن Icon) */
export const ICON_NAMES = [
  "lightbulb",
  "folder",
  "bot",
  "mic",
  "video",
  "users",
  "youtube",
  "sparkles",
  "graduation",
  "book",
  "layers",
  "check",
  "clock",
  "shield",
  "file",
  "template",
  "wand",
  "film",
  "message",
  "download",
  "star",
  "target",
] as const;
export type IconName = (typeof ICON_NAMES)[number];
const icon = z.enum(ICON_NAMES);

const item = z.object({ title: z.string().min(1), description: z.string().default(""), icon: icon.default("check") });
export type ContentItem = z.infer<typeof item>;

export const siteSchema = z.object({
  name: z.string().min(1).max(60),
  tagline: z.string().max(140).default(""),
  supportEmail: z.string().email().or(z.literal("")).default(""),
  socialLinks: z.array(z.object({ label: z.string().min(1), url: z.string().url() })).default([]),
  disclaimer: z.string().default(""),
  seoDescription: z.string().max(200).default(""),
  downloadTtlHours: z.number().int().min(1).max(24 * 365).default(168),
  downloadMaxUses: z.number().int().min(1).max(1000).default(10),
});
export type SiteSettings = z.infer<typeof siteSchema>;

export const homeSchema = z.object({
  hero: z.object({
    eyebrow: z.string().default(""),
    title: z.string().min(1),
    subtitle: z.string().default(""),
    primaryCta: z.string().min(1),
    secondaryCta: z.string().min(1),
    highlights: z.array(z.object({ value: z.string().min(1), label: z.string().min(1) })).default([]),
  }),
  demo: z.object({ title: z.string().min(1), subtitle: z.string().default(""), placeholder: z.string().default("") }),
  problem: z.object({
    title: z.string().min(1),
    subtitle: z.string().default(""),
    items: z.array(item).default([]),
    solutionTitle: z.string().min(1),
    solutionText: z.string().default(""),
    solutionPoints: z.array(z.string().min(1)).default([]),
  }),
  steps: z.object({ title: z.string().min(1), subtitle: z.string().default(""), items: z.array(item).default([]) }),
  included: z.object({ title: z.string().min(1), subtitle: z.string().default("") }),
  audience: z.object({ title: z.string().min(1), subtitle: z.string().default(""), items: z.array(item).default([]) }),
  requirements: z.object({ title: z.string().min(1), subtitle: z.string().default("") }),
  pricing: z.object({
    title: z.string().min(1),
    subtitle: z.string().default(""),
    digitalNote: z.string().default(""),
    deliveryNote: z.string().default(""),
    buttonLabel: z.string().min(1),
  }),
  faq: z.object({ title: z.string().min(1), subtitle: z.string().default(""), items: z.array(z.object({ q: z.string().min(1), a: z.string().min(1) })).default([]) }),
  finalCta: z.object({ title: z.string().min(1), subtitle: z.string().default("") }),
});
export type HomeContent = z.infer<typeof homeSchema>;

const policy = z.object({ title: z.string().min(1), body: z.string().default(""), updatedLabel: z.string().default("") });
export const policiesSchema = z.object({ privacy: policy, terms: policy, refund: policy });
export type Policies = z.infer<typeof policiesSchema>;

export const includedItemSchema = item;
export const requirementItemSchema = z.object({ title: z.string().min(1), description: z.string().default("") });
export type RequirementItem = z.infer<typeof requirementItemSchema>;

export const SETTING_SCHEMAS = { site: siteSchema, home: homeSchema, policies: policiesSchema } as const;
export type SettingKey = keyof typeof SETTING_SCHEMAS;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SETTING_SCHEMAS)[K]>;
