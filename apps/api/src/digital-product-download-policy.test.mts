import { describe, expect, it } from "vitest";
import {
  decideDigitalProductDownload,
  type DigitalDownloadCandidate,
} from "./digital-product-download-policy.mjs";

const base: DigitalDownloadCandidate = {
  customerUserId: "buyer-1",
  orderStatus: "paid",
  entitlementRevokedAt: null,
  downloadLimit: 3,
  downloadCount: 0,
  productPublicationStatus: "published",
  currentVersionId: "version-1",
  productVersionId: "version-1",
  scanStatus: "clean",
  verifiedAt: new Date("2026-12-01T00:00:00Z"),
  objectKey: "private/digital-products/toolkit/v1/package.zip",
};

describe("digital product download authorization policy", () => {
  it("allows only a paid, active entitlement for a clean verified current version", () => {
    expect(decideDigitalProductDownload(base, "buyer-1")).toEqual({
      allowed: true,
      objectKey: base.objectKey,
      productVersionId: "version-1",
    });
  });

  it("denies missing entitlements and other customers", () => {
    expect(decideDigitalProductDownload(null, "buyer-1")).toEqual({
      allowed: false, reason: "not_found",
    });
    expect(decideDigitalProductDownload(base, "buyer-2")).toEqual({
      allowed: false, reason: "not_owner",
    });
  });

  it.each([
    [{ orderStatus: "pending" }, "not_paid"],
    [{ entitlementRevokedAt: new Date() }, "revoked"],
    [{ productPublicationStatus: "archived" }, "product_unavailable"],
    [{ currentVersionId: "version-2" }, "version_unavailable"],
    [{ scanStatus: "pending" }, "version_unavailable"],
    [{ verifiedAt: null }, "version_unavailable"],
    [{ objectKey: " " }, "version_unavailable"],
    [{ downloadCount: 3 }, "limit_reached"],
  ] as const)("denies unsafe state %o", (override, reason) => {
    const candidate = { ...base, ...override } as DigitalDownloadCandidate;
    expect(decideDigitalProductDownload(candidate, "buyer-1")).toEqual({
      allowed: false, reason,
    });
  });

  it("supports unlimited downloads only when the limit is explicitly null", () => {
    const candidate = { ...base, downloadLimit: null, downloadCount: 1000 };
    expect(decideDigitalProductDownload(candidate, "buyer-1").allowed).toBe(true);
  });
});
