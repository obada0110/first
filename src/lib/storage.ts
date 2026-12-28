import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * التخزين السحابي الموحّد للمشروع: Cloudflare R2 (متوافق مع S3).
 *
 * البنية الأمنية:
 * - حاوية (Bucket) واحدة خاصة بالكامل (Public Access معطّل).
 * - ملفات المنتجات الرقمية تُخزَّن تحت المسار: products/<productId>/<uuid><ext>
 * - الوسائط العامة (صور الغلاف وفيديوهات العرض) تحت المسار: media/<images|videos>/<uuid><ext>
 * - الرفع يتم مباشرة من متصفح المدير إلى R2 عبر رابط موقّع مؤقت (يتجاوز حدود حجم الدوال في Netlify).
 * - التحميل يتم فقط بعد التحقق من الدفع وصلاحية الرابط، عبر رابط موقّع قصير الأجل.
 */

export interface StorageStatus {
  enabled: boolean;
  provider: string;
  missing: string[];
}

const REQUIRED_ENV = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
] as const;

export function getStorageStatus(): StorageStatus {
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]?.trim());
  return {
    enabled: missing.length === 0,
    provider: "Cloudflare R2",
    missing: [...missing],
  };
}

export function storageNotConfiguredMessage(): string {
  const status = getStorageStatus();
  return `تخزين الملفات (${status.provider}) غير مفعّل بعد. المتغيرات الناقصة: ${status.missing.join(", ")}`;
}

const globalForR2 = globalThis as typeof globalThis & {
  __r2Client?: S3Client;
  __r2CacheKey?: string;
};

function getConfig() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() ?? "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() ?? "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() ?? "";
  const bucket = process.env.R2_BUCKET_NAME?.trim() ?? "";
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(storageNotConfiguredMessage());
  }
  return { accountId, accessKeyId, secretAccessKey, bucket };
}

function getClient() {
  const cfg = getConfig();
  const cacheKey = `${cfg.accountId}:${cfg.accessKeyId}:${cfg.bucket}`;
  if (!globalForR2.__r2Client || globalForR2.__r2CacheKey !== cacheKey) {
    globalForR2.__r2Client = new S3Client({
      region: "auto",
      endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
      // ضروري مع AWS SDK v3 وCloudflare R2 حتى لا تُضاف تجزئة CRC32 فارغة إلى الروابط الموقّعة للرفع
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
    globalForR2.__r2CacheKey = cacheKey;
  }
  return { client: globalForR2.__r2Client, bucket: cfg.bucket };
}

export async function createPresignedUploadUrl(
  key: string,
  contentType: string,
  expiresSeconds = 900,
): Promise<string> {
  const { client, bucket } = getClient();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(client, command, { expiresIn: expiresSeconds });
}

export async function createPresignedDownloadUrl(
  key: string,
  opts: {
    expiresSeconds?: number;
    contentType?: string;
    contentDisposition?: string;
  } = {},
): Promise<string> {
  const { client, bucket } = getClient();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
    ...(opts.contentType ? { ResponseContentType: opts.contentType } : {}),
    ...(opts.contentDisposition ? { ResponseContentDisposition: opts.contentDisposition } : {}),
  });
  return getSignedUrl(client, command, { expiresIn: opts.expiresSeconds ?? 300 });
}

export interface HeadObjectResult {
  sizeBytes: number;
  contentType: string;
}

export async function headObject(key: string): Promise<HeadObjectResult | null> {
  const { client, bucket } = getClient();
  try {
    const res = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return {
      sizeBytes: typeof res.ContentLength === "number" ? res.ContentLength : 0,
      contentType: res.ContentType || "application/octet-stream",
    };
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
    const name = (error as { name?: string })?.name;
    if (status === 404 || name === "NotFound" || name === "NoSuchKey") return null;
    throw error;
  }
}

export async function deleteObject(key: string): Promise<void> {
  if (!getStorageStatus().enabled) return;
  const { client, bucket } = getClient();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export function isValidProductStorageKey(productId: string, key: string): boolean {
  const pattern = new RegExp(`^products/${productId}/[0-9a-f-]{36}(?:\\.[a-z0-9]{1,10})?$`, "i");
  return pattern.test(key);
}
