import { describe, expect, it } from "vitest";
import {
  MAX_DIGITAL_PRODUCT_PACKAGE_BYTES,
  createDigitalProductObjectKey,
  validateDigitalProductFilename,
  verifyDigitalProductPackage,
} from "./digital-product-package.mjs";

const productId = "123e4567-e89b-42d3-a456-426614174000";
const versionId = "123e4567-e89b-42d3-a456-426614174001";
const zipHeader = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);

describe("digital product package validation", () => {
  it("creates opaque server-owned keys scoped to product and version", () => {
    const key = createDigitalProductObjectKey(productId, versionId, "application/zip");
    expect(key).toMatch(new RegExp(`^digital-products/${productId}/${versionId}/[0-9a-f-]+\\.zip$`));
    expect(() => createDigitalProductObjectKey("not-a-uuid", versionId, "application/zip"))
      .toThrow("Valid product and version IDs are required");
  });

  it("accepts only a safe filename whose extension matches the declared type", () => {
    expect(validateDigitalProductFilename("Toolkit.XLSX", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
      .toBe("Toolkit.XLSX");
    expect(validateDigitalProductFilename("../Toolkit.zip", "application/zip")).toBeNull();
    expect(validateDigitalProductFilename("Toolkit.docx", "application/zip")).toBeNull();
    expect(validateDigitalProductFilename("bad\\name.zip", "application/zip")).toBeNull();
  });

  it("computes SHA-256 on the server and returns verified package metadata", () => {
    const result = verifyDigitalProductPackage({
      bytes: zipHeader,
      contentType: "application/zip",
      originalFilename: "WASLA-toolkit.zip",
    });
    expect(result?.byteSize).toBe(zipHeader.byteLength);
    expect(result?.sha256Hex).toMatch(/^[a-f0-9]{64}$/);
    expect(result?.originalFilename).toBe("WASLA-toolkit.zip");
  });

  it("rejects a hash mismatch and malformed expected hashes", () => {
    expect(verifyDigitalProductPackage({
      bytes: zipHeader,
      contentType: "application/zip",
      originalFilename: "WASLA-toolkit.zip",
      expectedSha256Hex: "0".repeat(64),
    })).toBeNull();
    expect(verifyDigitalProductPackage({
      bytes: zipHeader,
      contentType: "application/zip",
      originalFilename: "WASLA-toolkit.zip",
      expectedSha256Hex: "invalid",
    })).toBeNull();
  });

  it("rejects empty, oversized, and non-ZIP content", () => {
    expect(verifyDigitalProductPackage({
      bytes: Buffer.alloc(0),
      contentType: "application/zip",
      originalFilename: "package.zip",
    })).toBeNull();
    expect(verifyDigitalProductPackage({
      bytes: Buffer.alloc(MAX_DIGITAL_PRODUCT_PACKAGE_BYTES + 1),
      contentType: "application/zip",
      originalFilename: "package.zip",
    })).toBeNull();
    expect(verifyDigitalProductPackage({
      bytes: Buffer.from("not a zip"),
      contentType: "application/zip",
      originalFilename: "package.zip",
    })).toBeNull();
  });

  it("rejects filename/type mismatches for spreadsheet and document packages", () => {
    expect(verifyDigitalProductPackage({
      bytes: zipHeader,
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      originalFilename: "guide.docx",
    })).toBeNull();
  });
});
