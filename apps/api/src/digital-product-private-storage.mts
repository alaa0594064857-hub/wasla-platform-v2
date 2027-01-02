import type { DigitalProductContentType } from "./digital-product-package.mjs";

export interface PrivateDigitalProductObjectMetadata {
  contentType: string;
  contentLength: number;
  sha256Hex: string;
}

/**
 * Server-only contract for private digital product storage.
 *
 * Implementations must keep the bucket/container private, reject public ACLs,
 * and stream objects through the API. This contract deliberately has no
 * public-URL or browser-presigned-download method.
 */
export interface PrivateDigitalProductStorageAdapter {
  putObject(input: {
    objectKey: string;
    body: AsyncIterable<Uint8Array>;
    contentType: DigitalProductContentType;
    contentLength: number;
    sha256Hex: string;
  }): Promise<PrivateDigitalProductObjectMetadata>;

  headObject(objectKey: string): Promise<PrivateDigitalProductObjectMetadata | null>;

  getObject(objectKey: string): Promise<{
    body: AsyncIterable<Uint8Array>;
    metadata: PrivateDigitalProductObjectMetadata;
  } | null>;

  deleteObject(objectKey: string): Promise<void>;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";

/** Reject client-controlled, cross-product, or path-shaped storage keys. */
export function isDigitalProductObjectKey(
  objectKey: string,
  productId: string,
  versionId: string,
): boolean {
  if (!new RegExp(`^${UUID}$`, "i").test(productId) ||
      !new RegExp(`^${UUID}$`, "i").test(versionId)) return false;
  return new RegExp(
    `^digital-products/${productId}/${versionId}/${UUID}\\.(?:zip|xlsx|docx)$`,
    "i",
  ).test(objectKey);
}

/** Compare provider metadata with the values verified before upload. */
export function isVerifiedDigitalProductObject(
  expected: {
    contentType: DigitalProductContentType;
    byteSize: number;
    sha256Hex: string;
  },
  actual: PrivateDigitalProductObjectMetadata | null,
): boolean {
  return Boolean(
    actual &&
    actual.contentType === expected.contentType &&
    Number.isSafeInteger(actual.contentLength) &&
    actual.contentLength === expected.byteSize &&
    actual.contentLength > 0 &&
    /^[a-f0-9]{64}$/i.test(actual.sha256Hex) &&
    actual.sha256Hex.toLowerCase() === expected.sha256Hex.toLowerCase(),
  );
}
