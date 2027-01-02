import { describe, expect, it } from "vitest";
import {
  MAX_DIGITAL_PRODUCT_PACKAGE_BYTES,
  createDigitalProductObjectKey,
  validateDigitalProductFilename,
  verifyDigitalProductPackage,
} from "./digital-product-package.mjs";

const productId = "123e4567-e89b-42d3-a456-426614174000";
const versionId = "123e4567-e89b-42d3-a456-426614174001";
function makeZip(entries: string[]): Buffer {
  const localRecords: Buffer[] = [];
  const centralRecords: Buffer[] = [];
  let localOffset = 0;

  for (const name of entries) {
    const filename = Buffer.from(name, "utf8");
    const local = Buffer.alloc(30 + filename.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(0, 14);
    local.writeUInt32LE(0, 18);
    local.writeUInt32LE(0, 22);
    local.writeUInt16LE(filename.length, 26);
    local.writeUInt16LE(0, 28);
    filename.copy(local, 30);
    localRecords.push(local);

    const central = Buffer.alloc(46 + filename.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(0, 16);
    central.writeUInt32LE(0, 20);
    central.writeUInt32LE(0, 24);
    central.writeUInt16LE(filename.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(localOffset, 42);
    filename.copy(central, 46);
    centralRecords.push(central);
    localOffset += local.length;
  }

  const centralDirectory = Buffer.concat(centralRecords);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDirectory.length, 12);
  eocd.writeUInt32LE(localOffset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...localRecords, centralDirectory, eocd]);
}

const zipHeader = makeZip(["readme.txt"]);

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

  it("requires the expected internal workbook and document entries", () => {
    expect(verifyDigitalProductPackage({
      bytes: makeZip(["[Content_Types].xml", "xl/workbook.xml"]),
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      originalFilename: "merchant-toolkit.xlsx",
    })).not.toBeNull();
    expect(verifyDigitalProductPackage({
      bytes: makeZip(["[Content_Types].xml", "word/document.xml"]),
      contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      originalFilename: "merchant-guide.docx",
    })).not.toBeNull();
    expect(verifyDigitalProductPackage({
      bytes: makeZip(["readme.txt"]),
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      originalFilename: "fake.xlsx",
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
