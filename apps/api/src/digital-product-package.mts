import { createHash, randomUUID } from "node:crypto";

export const MAX_DIGITAL_PRODUCT_PACKAGE_BYTES = 100 * 1024 * 1024;

export const DIGITAL_PRODUCT_CONTENT_TYPES = {
  "application/zip": "zip",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
} as const;

export type DigitalProductContentType = keyof typeof DIGITAL_PRODUCT_CONTENT_TYPES;

export interface VerifiedDigitalProductPackage {
  contentType: DigitalProductContentType;
  originalFilename: string;
  byteSize: number;
  sha256Hex: string;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

/** Generate an opaque key on the server; never accept an object key from a client. */
export function createDigitalProductObjectKey(
  productId: string,
  versionId: string,
  contentType: DigitalProductContentType,
): string {
  if (!isUuid(productId) || !isUuid(versionId)) {
    throw new Error("Valid product and version IDs are required");
  }
  if (!Object.hasOwn(DIGITAL_PRODUCT_CONTENT_TYPES, contentType)) {
    throw new Error("Unsupported digital product content type");
  }
  const extension = DIGITAL_PRODUCT_CONTENT_TYPES[contentType];
  if (!extension) throw new Error("Unsupported digital product content type");
  return `digital-products/${productId}/${versionId}/${randomUUID()}.${extension}`;
}

export function validateDigitalProductFilename(
  filename: string,
  contentType: DigitalProductContentType,
): string | null {
  if (typeof filename !== "string") return null;
  const normalized = filename.normalize("NFC").trim();
  if (
    normalized.length === 0 ||
    normalized.length > 180 ||
    normalized === "." ||
    normalized === ".." ||
    /[\\/\u0000-\u001f\u007f]/u.test(normalized)
  ) return null;

  const expectedExtension = DIGITAL_PRODUCT_CONTENT_TYPES[contentType];
  const actualExtension = normalized.split(".").at(-1)?.toLowerCase();
  if (!actualExtension || actualExtension !== expectedExtension) return null;
  return normalized;
}

/**
 * Validate the package bytes before they are handed to a private storage
 * adapter. This checks the container signature and records a server-computed
 * SHA-256; it does not replace malware scanning or archive-content inspection.
 */
export function verifyDigitalProductPackage(input: {
  bytes: Uint8Array;
  contentType: DigitalProductContentType;
  originalFilename: string;
  expectedSha256Hex?: string;
}): VerifiedDigitalProductPackage | null {
  const { bytes, contentType } = input;
  if (!Object.hasOwn(DIGITAL_PRODUCT_CONTENT_TYPES, contentType)) return null;
  if (
    !(bytes instanceof Uint8Array) ||
    bytes.byteLength === 0 ||
    bytes.byteLength > MAX_DIGITAL_PRODUCT_PACKAGE_BYTES
  ) return null;

  const originalFilename = validateDigitalProductFilename(input.originalFilename, contentType);
  if (!originalFilename) return null;

  // ZIP, XLSX, and DOCX are ZIP containers. Validate the end-of-central-
  // directory record and central-directory entries, not just the file prefix.
  const archive = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (archive.length < 22 || archive.readUInt32LE(0) !== 0x04034b50) return null;

  const minimumEocdOffset = Math.max(0, archive.length - 22 - 0xffff);
  let eocdOffset = -1;
  for (let offset = archive.length - 22; offset >= minimumEocdOffset; offset--) {
    if (
      archive.readUInt32LE(offset) === 0x06054b50 &&
      offset + 22 + archive.readUInt16LE(offset + 20) === archive.length
    ) {
      eocdOffset = offset;
      break;
    }
  }
  if (eocdOffset < 0) return null;

  const diskNumber = archive.readUInt16LE(eocdOffset + 4);
  const centralDirectoryDisk = archive.readUInt16LE(eocdOffset + 6);
  const entriesOnDisk = archive.readUInt16LE(eocdOffset + 8);
  const totalEntries = archive.readUInt16LE(eocdOffset + 10);
  const centralDirectorySize = archive.readUInt32LE(eocdOffset + 12);
  const centralDirectoryOffset = archive.readUInt32LE(eocdOffset + 16);
  if (
    diskNumber !== 0 ||
    centralDirectoryDisk !== 0 ||
    entriesOnDisk !== totalEntries ||
    totalEntries === 0 ||
    centralDirectoryOffset + centralDirectorySize !== eocdOffset
  ) return null;

  const entryNames = new Set<string>();
  let cursor = centralDirectoryOffset;
  for (let index = 0; index < totalEntries; index++) {
    if (cursor + 46 > eocdOffset || archive.readUInt32LE(cursor) !== 0x02014b50) return null;
    const filenameLength = archive.readUInt16LE(cursor + 28);
    const extraLength = archive.readUInt16LE(cursor + 30);
    const commentLength = archive.readUInt16LE(cursor + 32);
    const recordLength = 46 + filenameLength + extraLength + commentLength;
    if (cursor + recordLength > eocdOffset) return null;
    const filename = archive.toString("utf8", cursor + 46, cursor + 46 + filenameLength);
    if (!filename || filename.includes("\\") || filename.startsWith("/")) return null;
    entryNames.add(filename);
    cursor += recordLength;
  }
  if (cursor !== eocdOffset) return null;

  if (
    contentType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" &&
    (!entryNames.has("[Content_Types].xml") || !entryNames.has("xl/workbook.xml"))
  ) return null;
  if (
    contentType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" &&
    (!entryNames.has("[Content_Types].xml") || !entryNames.has("word/document.xml"))
  ) return null;

  const sha256Hex = createHash("sha256").update(bytes).digest("hex");
  if (
    input.expectedSha256Hex !== undefined &&
    !/^[a-f0-9]{64}$/i.test(input.expectedSha256Hex.trim())
  ) return null;
  if (
    input.expectedSha256Hex !== undefined &&
    sha256Hex !== input.expectedSha256Hex.trim().toLowerCase()
  ) return null;

  return {
    contentType,
    originalFilename,
    byteSize: bytes.byteLength,
    sha256Hex,
  };
}
