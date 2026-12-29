export type DigitalDownloadDecision =
  | { allowed: true; objectKey: string; productVersionId: string }
  | { allowed: false; reason: "not_found" | "not_owner" | "not_paid" | "revoked" | "product_unavailable" | "version_unavailable" | "limit_reached" };

export interface DigitalDownloadCandidate {
  customerUserId: string;
  orderStatus: string;
  entitlementRevokedAt: Date | string | null;
  downloadLimit: number | null;
  downloadCount: number;
  productPublicationStatus: string;
  currentVersionId: string | null;
  productVersionId: string;
  scanStatus: string;
  verifiedAt: Date | string | null;
  objectKey: string;
}

/**
 * Pure authorization policy for a private digital-product download.
 * The caller must load this record from the database using both entitlement
 * and authenticated user IDs, then stream the object through a private adapter.
 * Never return objectKey to the browser or turn it into a public URL.
 */
export function decideDigitalProductDownload(
  candidate: DigitalDownloadCandidate | null,
  authenticatedUserId: string,
): DigitalDownloadDecision {
  if (!candidate) return { allowed: false, reason: "not_found" };
  if (candidate.customerUserId !== authenticatedUserId) {
    return { allowed: false, reason: "not_owner" };
  }
  if (candidate.orderStatus !== "paid") {
    return { allowed: false, reason: "not_paid" };
  }
  if (candidate.entitlementRevokedAt !== null) {
    return { allowed: false, reason: "revoked" };
  }
  if (candidate.productPublicationStatus !== "published") {
    return { allowed: false, reason: "product_unavailable" };
  }
  if (
    candidate.currentVersionId !== candidate.productVersionId ||
    candidate.scanStatus !== "clean" ||
    candidate.verifiedAt === null ||
    candidate.objectKey.trim() === ""
  ) {
    return { allowed: false, reason: "version_unavailable" };
  }
  if (
    candidate.downloadLimit !== null &&
    candidate.downloadCount >= candidate.downloadLimit
  ) {
    return { allowed: false, reason: "limit_reached" };
  }
  return {
    allowed: true,
    objectKey: candidate.objectKey,
    productVersionId: candidate.productVersionId,
  };
}
