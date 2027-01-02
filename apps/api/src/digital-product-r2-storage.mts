import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Readable } from "node:stream";
import type {
  PrivateDigitalProductObjectMetadata,
  PrivateDigitalProductStorageAdapter,
} from "./digital-product-private-storage.mjs";
import type { DigitalProductContentType } from "./digital-product-package.mjs";

const OBJECT_KEY_PATTERN =
  /^digital-products\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:zip|xlsx|docx)$/i;

export interface CloudflareR2PrivateStorageConfig {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
}

export function createCloudflareR2Client(
  config: CloudflareR2PrivateStorageConfig,
): S3Client {
  if (!config.accountId.trim() || !config.accessKeyId.trim() ||
      !config.secretAccessKey.trim() || !config.bucketName.trim()) {
    throw new Error("Cloudflare R2 account, credentials, and bucket are required");
  }
  return new S3Client({
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    region: "auto",
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export function createCloudflareR2ConfigFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): CloudflareR2PrivateStorageConfig {
  const config = {
    accountId: env.R2_ACCOUNT_ID ?? "",
    accessKeyId: env.R2_ACCESS_KEY_ID ?? "",
    secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? "",
    bucketName: env.R2_BUCKET_NAME ?? "",
  };
  if (Object.values(config).some((value) => !value.trim())) {
    throw new Error(
      "Missing R2 configuration: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET_NAME are required",
    );
  }
  return config;
}

function assertSafeObjectKey(objectKey: string): void {
  if (!OBJECT_KEY_PATTERN.test(objectKey)) {
    throw new Error("Invalid private digital product object key");
  }
}

function readMetadata(input: {
  contentType?: string;
  contentLength?: number;
  metadata?: Record<string, string>;
  ContentType?: string;
  ContentLength?: number;
  Metadata?: Record<string, string>;
}): PrivateDigitalProductObjectMetadata | null {
  // AWS SDK S3 responses use capitalized field names; accept normalized
  // names too so the adapter contract stays provider-independent.
  const contentType = input.contentType ?? input.ContentType;
  const contentLength = input.contentLength ?? input.ContentLength;
  const sha256Hex = (input.metadata ?? input.Metadata)?.sha256;
  if (
    !contentType ||
    !Number.isSafeInteger(contentLength) ||
    (contentLength ?? 0) <= 0 ||
    !sha256Hex ||
    !/^[a-f0-9]{64}$/i.test(sha256Hex)
  ) return null;
  return { contentType, contentLength: contentLength!, sha256Hex: sha256Hex.toLowerCase() };
}

function isMissingObject(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { name?: string; $metadata?: { httpStatusCode?: number } };
  return candidate.name === "NotFound" ||
    candidate.name === "NoSuchKey" ||
    candidate.$metadata?.httpStatusCode === 404;
}

/**
 * Cloudflare R2 adapter using its S3-compatible API.
 * The bucket must be private. This adapter never returns URLs or presigned links;
 * application authorization must happen before calling getObject.
 */
export class CloudflareR2PrivateDigitalProductStorage
implements PrivateDigitalProductStorageAdapter {
  constructor(
    private readonly client: S3Client,
    private readonly bucketName: string,
  ) {
    if (!bucketName.trim()) throw new Error("R2 bucket name is required");
  }

  async putObject(input: {
    objectKey: string;
    body: AsyncIterable<Uint8Array>;
    contentType: DigitalProductContentType;
    contentLength: number;
    sha256Hex: string;
  }): Promise<PrivateDigitalProductObjectMetadata> {
    assertSafeObjectKey(input.objectKey);
    if (!Number.isSafeInteger(input.contentLength) || input.contentLength <= 0) {
      throw new Error("A positive content length is required");
    }
    if (!/^[a-f0-9]{64}$/i.test(input.sha256Hex)) {
      throw new Error("A valid SHA-256 digest is required");
    }
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucketName,
      Key: input.objectKey,
      Body: Readable.from(input.body),
      ContentType: input.contentType,
      ContentLength: input.contentLength,
      Metadata: { sha256: input.sha256Hex.toLowerCase() },
    }));
    return {
      contentType: input.contentType,
      contentLength: input.contentLength,
      sha256Hex: input.sha256Hex.toLowerCase(),
    };
  }

  async headObject(
    objectKey: string,
  ): Promise<PrivateDigitalProductObjectMetadata | null> {
    assertSafeObjectKey(objectKey);
    try {
      const result = await this.client.send(new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: objectKey,
      }));
      return readMetadata(result);
    } catch (error) {
      if (isMissingObject(error)) return null;
      throw error;
    }
  }

  async getObject(
    objectKey: string,
  ): Promise<{
    body: AsyncIterable<Uint8Array>;
    metadata: PrivateDigitalProductObjectMetadata;
  } | null> {
    assertSafeObjectKey(objectKey);
    try {
      const result = await this.client.send(new GetObjectCommand({
        Bucket: this.bucketName,
        Key: objectKey,
      }));
      const metadata = readMetadata(result);
      const body = result.Body;
      if (!metadata || !body || !(Symbol.asyncIterator in Object(body))) return null;
      return { body: body as AsyncIterable<Uint8Array>, metadata };
    } catch (error) {
      if (isMissingObject(error)) return null;
      throw error;
    }
  }

  async deleteObject(objectKey: string): Promise<void> {
    assertSafeObjectKey(objectKey);
    await this.client.send(new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: objectKey,
    }));
  }
}
