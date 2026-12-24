import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "@/lib/env";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl as s3SignedUrl } from "@aws-sdk/s3-request-presigner";

let client: S3Client | undefined;

export function isStorageConfigured(): boolean {
  return Boolean(
    env.R2_ACCOUNT_ID &&
      env.R2_ACCESS_KEY_ID &&
      env.R2_SECRET_ACCESS_KEY &&
      env.R2_BUCKET
  );
}

function r2(): S3Client {
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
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


/** Private docs (KYB) dekhne ke liye 5-min signed URL */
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
  return env.R2_PUBLIC_URL ? `${env.R2_PUBLIC_URL}/${key}` : null;
}


export async function putPublicObject(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  await r2().send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET_PUBLIC,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
  return key;
}
