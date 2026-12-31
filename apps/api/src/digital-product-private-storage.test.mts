import { describe, expect, it } from "vitest";

import {
  isDigitalProductObjectKey,
  isVerifiedDigitalProductObject,
} from "./digital-product-private-storage.mjs";

const productId = "123e4567-e89b-42d3-a456-426614174000";
const versionId = "223e4567-e89b-42d3-a456-426614174000";
const objectKey = `digital-products/${productId}/${versionId}/323e4567-e89b-42d3-a456-426614174000.xlsx`;
const digest = "a".repeat(64);

describe("private digital product storage contract", () => {
  it("accepts only server-shaped keys scoped to the expected product and version", () => {
    expect(isDigitalProductObjectKey(objectKey, productId, versionId)).toBe(true);
    expect(isDigitalProductObjectKey(objectKey, productId, "423e4567-e89b-42d3-a456-426614174000")).toBe(false);
    expect(isDigitalProductObjectKey(`../${objectKey}`, productId, versionId)).toBe(false);
    expect(isDigitalProductObjectKey("https://example.com/file.xlsx", productId, versionId)).toBe(false);
  });

  it("requires exact content type, byte length, and SHA-256 metadata", () => {
    const expected = {
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" as const,
      byteSize: 2048,
      sha256Hex: digest,
    };
    expect(isVerifiedDigitalProductObject(expected, {
      contentType: expected.contentType,
      contentLength: 2048,
      sha256Hex: digest,
    })).toBe(true);
    expect(isVerifiedDigitalProductObject(expected, {
      contentType: "application/zip",
      contentLength: 2048,
      sha256Hex: digest,
    })).toBe(false);
    expect(isVerifiedDigitalProductObject(expected, {
      contentType: expected.contentType,
      contentLength: 2047,
      sha256Hex: digest,
    })).toBe(false);
    expect(isVerifiedDigitalProductObject(expected, {
      contentType: expected.contentType,
      contentLength: 2048,
      sha256Hex: "b".repeat(64),
    })).toBe(false);
    expect(isVerifiedDigitalProductObject(expected, null)).toBe(false);
  });
});
