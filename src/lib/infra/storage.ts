import {
  PutObjectCommand,
  GetObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl as s3SignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/lib/env";

let client: S3Client | undefined;

const publicBucket = env.R2_BUCKET_PUBLIC || env.R2_BUCKET;

export function isStorageConfigured(): boolean {
  return Boolean(
    env.R2_ACCOUNT_ID &&
      env.R2_ACCESS_KEY_ID &&
      env.R2_SECRET_ACCESS_KEY &&
      env.R2_BUCKET &&
      publicBucket
  );
}

function r2(): S3Client {
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID!,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY!,
    },
  });
  return client;
}

export async function putPrivateObject(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  await r2().send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return key;
}

/** Private docs (KYB) dekhne ke liye signed URL */
export async function getPrivateUrl(
  key: string,
  expiresSec = 300
): Promise<string | null> {
  if (!isStorageConfigured()) return null;
  return s3SignedUrl(
    r2(),
    new GetObjectCommand({ Bucket: env.R2_BUCKET, Key: key }),
    { expiresIn: expiresSec }
  );
}

/** Public assets (logos, cert PDFs) ka URL */
export function publicUrl(key: string): string | null {
  if (!env.R2_PUBLIC_URL) return null;
  const base = env.R2_PUBLIC_URL.replace(/\/+$/, "");
  const cleanKey = key.replace(/^\/+/, "");
  return `${base}/${cleanKey}`;
}

export async function putPublicObject(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  await r2().send(
    new PutObjectCommand({
      Bucket: publicBucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return key;
}
