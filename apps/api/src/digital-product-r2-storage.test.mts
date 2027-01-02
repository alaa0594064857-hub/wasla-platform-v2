import { describe, expect, it, vi } from "vitest";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  CloudflareR2PrivateDigitalProductStorage,
  createCloudflareR2Client,
  createCloudflareR2ConfigFromEnv,
} from "./digital-product-r2-storage.mjs";

const productId = "11111111-1111-4111-8111-111111111111";
const versionId = "22222222-2222-4222-8222-222222222222";
const objectKey = `digital-products/${productId}/${versionId}/33333333-3333-4333-8333-333333333333.xlsx`;
const sha256Hex = "a".repeat(64);

function mockClient(send: (command: unknown) => Promise<unknown>) {
  return { send: vi.fn(send) } as unknown as S3Client;
}

describe("Cloudflare R2 private digital product storage", () => {
  it("requires all R2 environment settings", () => {
    expect(() => createCloudflareR2ConfigFromEnv({})).toThrow(/R2_ACCOUNT_ID/);
    expect(() => createCloudflareR2Client({
      accountId: "account",
      accessKeyId: "",
      secretAccessKey: "secret",
      bucketName: "private-products",
    })).toThrow(/credentials/);
  });

  it("builds the Cloudflare S3 endpoint with region auto", async () => {
    const client = createCloudflareR2Client({
      accountId: "abc123",
      accessKeyId: "access",
      secretAccessKey: "secret",
      bucketName: "private-products",
    });
    expect(client.config.endpoint).toBeDefined();
    await expect(client.config.region()).resolves.toBe("auto");
    expect(client.config.forcePathStyle).toBe(true);
    client.destroy();
  });

  it("uploads a stream with server-verified metadata and no public URL", async () => {
    let captured: unknown;
    const client = mockClient(async (command) => {
      captured = command;
      return {};
    });
    const storage = new CloudflareR2PrivateDigitalProductStorage(client, "private-products");
    const metadata = await storage.putObject({
      objectKey,
      body: (async function* () { yield new Uint8Array([1, 2, 3]); })(),
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      contentLength: 3,
      sha256Hex,
    });

    expect(captured).toBeInstanceOf(PutObjectCommand);
    expect((captured as PutObjectCommand).input.Bucket).toBe("private-products");
    expect((captured as PutObjectCommand).input.Key).toBe(objectKey);
    expect((captured as PutObjectCommand).input.Metadata).toEqual({ sha256: sha256Hex });
    expect(metadata).toEqual({
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      contentLength: 3,
      sha256Hex,
    });
    expect("url" in metadata).toBe(false);
  });

  it("reads only objects with complete verification metadata", async () => {
    let captured: unknown;
    const client = mockClient(async (command) => {
      captured = command;
      return {
        ContentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ContentLength: 10,
        Metadata: { sha256: sha256Hex },
        Body: (async function* () { yield new Uint8Array([1]); })(),
      };
    });
    const storage = new CloudflareR2PrivateDigitalProductStorage(client, "private-products");
    const result = await storage.getObject(objectKey);

    expect(captured).toBeInstanceOf(GetObjectCommand);
    expect(result?.metadata.sha256Hex).toBe(sha256Hex);
    expect(result?.metadata.contentLength).toBe(10);
    expect(result?.body[Symbol.asyncIterator]).toBeTypeOf("function");
  });

  it("returns null for missing objects and incomplete metadata", async () => {
    const missingClient = mockClient(async () => {
      const error = new Error("missing") as Error & { name: string };
      error.name = "NoSuchKey";
      throw error;
    });
    const storage = new CloudflareR2PrivateDigitalProductStorage(missingClient, "private-products");
    await expect(storage.headObject(objectKey)).resolves.toBeNull();

    const incompleteClient = mockClient(async () => ({
      ContentType: "application/zip",
      ContentLength: 3,
      Metadata: {},
    }));
    const incompleteStorage = new CloudflareR2PrivateDigitalProductStorage(incompleteClient, "private-products");
    await expect(incompleteStorage.headObject(objectKey)).resolves.toBeNull();
  });

  it("deletes only a correctly scoped opaque object key", async () => {
    let captured: unknown;
    const client = mockClient(async (command) => {
      captured = command;
      return {};
    });
    const storage = new CloudflareR2PrivateDigitalProductStorage(client, "private-products");
    await storage.deleteObject(objectKey);
    expect(captured).toBeInstanceOf(DeleteObjectCommand);
    await expect(storage.deleteObject("../public/file.xlsx")).rejects.toThrow(/Invalid private/);
  });

  it("rejects unsafe keys before making provider requests", async () => {
    const send = vi.fn(async () => ({}));
    const storage = new CloudflareR2PrivateDigitalProductStorage(
      { send } as unknown as S3Client,
      "private-products",
    );
    await expect(storage.getObject("public/anything.xlsx")).rejects.toThrow(/Invalid private/);
    expect(send).not.toHaveBeenCalled();
  });

  it("does not accept invalid digest or size on upload", async () => {
    const send = vi.fn(async () => ({}));
    const storage = new CloudflareR2PrivateDigitalProductStorage(
      { send } as unknown as S3Client,
      "private-products",
    );
    const body = (async function* () { yield new Uint8Array([1]); })();
    await expect(storage.putObject({
      objectKey, body,
      contentType: "application/zip",
      contentLength: 0,
      sha256Hex,
    })).rejects.toThrow(/content length/);
    expect(send).not.toHaveBeenCalled();
  });
});
