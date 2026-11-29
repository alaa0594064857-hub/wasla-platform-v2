import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import { createWaslaServer } from "./server.js";
import { authorizePlatformPermission } from "./platform-security.mjs";
import { getDatabasePool } from "./database.js";
import { auth } from "./auth.mjs";

vi.mock("./platform-security.mjs", () => ({ authorizePlatformPermission: vi.fn() }));
vi.mock("./auth.mjs", () => ({ auth: { api: { getSession: vi.fn() } } }));
vi.mock("./database.js", async importOriginal => {
  const actual = await importOriginal<typeof import("./database.js")>();
  return { ...actual, getDatabasePool: vi.fn() };
});

let server: Server | undefined;
const query = vi.fn();
const connect = vi.fn();
const clientQuery = vi.fn();
const release = vi.fn();
const ownerId = "11111111-1111-4111-8111-111111111111";
const accountId = "22222222-2222-4222-8222-222222222222";

async function startServer() {
  server = createWaslaServer();
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No test server address");
  return `http://127.0.0.1:${address.port}`;
}

function prepareReviewTransaction(ownerCount = 1) {
  clientQuery.mockReset();
  clientQuery
    .mockResolvedValueOnce({ rows: [] }) // BEGIN
    .mockResolvedValueOnce({ rows: [{
      id: accountId,
      status: "pending_verification",
      account_type: "company",
      verification_status: "unverified",
      owner_count: ownerCount,
    }] })
    .mockResolvedValueOnce({ rowCount: 1, rows: [{ account_id: accountId }] })
    .mockResolvedValueOnce({ rowCount: 1, rows: [] })
    .mockResolvedValueOnce({ rowCount: 1, rows: [] })
    .mockResolvedValueOnce({ rows: [] }); // COMMIT
  connect.mockResolvedValue({ query: clientQuery, release });
}

beforeEach(() => {
  vi.mocked(authorizePlatformPermission).mockResolvedValue({
    userId: ownerId,
    roleNames: ["platform_owner"],
    permissions: ["platform.manage"],
  });
  vi.mocked(auth.api.getSession).mockResolvedValue({ user: { id: ownerId } } as never);
  query.mockReset();
  connect.mockReset();
  release.mockReset();
  clientQuery.mockReset();
  vi.mocked(getDatabasePool).mockReturnValue({ query, connect } as never);
});

afterEach(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) =>
      server!.close(error => error ? reject(error) : resolve()));
  }
  server = undefined;
  vi.clearAllMocks();
});

describe("platform business account review queue", () => {
  it("denies callers without platform management permission before querying the database", async () => {
    vi.mocked(authorizePlatformPermission).mockImplementationOnce(async (_request, response) => {
      response.writeHead(403, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ success: false, error: "Insufficient platform permissions" }));
      return null;
    });

    const base = await startServer();
    const response = await fetch(`${base}/api/platform/business-accounts`);

    expect(response.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });

  it("requires the platform owner role even when the caller has platform.manage", async () => {
    vi.mocked(authorizePlatformPermission).mockResolvedValueOnce({
      userId: ownerId,
      roleNames: ["platform_admin"],
      permissions: ["platform.manage"],
    });

    const base = await startServer();
    const response = await fetch(`${base}/api/platform/business-accounts`);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({
      success: false,
      error: "Platform owner access required",
    });
    expect(query).not.toHaveBeenCalled();
  });

  it("lists business accounts with every selected non-aggregate field covered by GROUP BY", async () => {
    query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{
        id: accountId,
        account_type: "company",
        status: "pending_verification",
        description: "Test business profile",
        verification_status: "unverified",
        store_count: 0,
        active_owner_count: 1,
      }],
    });

    const base = await startServer();
    const response = await fetch(`${base}/api/platform/business-accounts`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      success: true,
      accounts: [{ id: accountId }],
    });
    const sql = String(query.mock.calls[0][0]);
    expect(sql).toContain("bp.description");
    expect(sql).toContain("bp.website");
    expect(sql).toContain("bp.contact_information");
    expect(sql).toContain("bp.verification_status");
    expect(sql).toContain("GROUP BY a.id, bp.description, bp.website, bp.contact_information, bp.verification_status");
    expect(sql).toContain("COUNT(DISTINCT s.id)");
  });

  it("rejects unsupported methods without querying the database", async () => {
    const base = await startServer();
    const response = await fetch(`${base}/api/platform/business-accounts`, { method: "POST" });

    expect(response.status).toBe(405);
    expect(await response.json()).toMatchObject({ success: false, error: "Method not allowed" });
    expect(query).not.toHaveBeenCalled();
  });

  it("requires an explicit evidence-review confirmation and a meaningful audit note", async () => {
    const base = await startServer();
    const response = await fetch(`${base}/api/platform/business-accounts`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, decision: "approve", reviewNote: "Reviewed documents" }),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ success: false });
    expect(connect).not.toHaveBeenCalled();
  });

  it("atomically verifies and activates an eligible account and records the owner decision", async () => {
    prepareReviewTransaction();
    const base = await startServer();
    const response = await fetch(`${base}/api/platform/business-accounts`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId,
        decision: "approve",
        reviewNote: "Verified registration and business identity against the submitted evidence.",
        confirmReviewed: true,
      }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      accountId,
      status: "active",
      verificationStatus: "verified",
    });
    expect(clientQuery.mock.calls.map(call => String(call[0]))).toEqual(expect.arrayContaining([
      expect.stringContaining("BEGIN"),
      expect.stringContaining("FOR UPDATE OF a"),
      expect.stringContaining("UPDATE business_profiles"),
      expect.stringContaining("UPDATE accounts"),
      expect.stringContaining("INSERT INTO audit_logs"),
      expect.stringContaining("COMMIT"),
    ]));
    const auditCall = clientQuery.mock.calls.find(call => String(call[0]).includes("INSERT INTO audit_logs"));
    expect(auditCall?.[1]).toContain(ownerId);
    expect(auditCall?.[1]).toContain(accountId);
    expect(release).toHaveBeenCalledOnce();
  });

  it("does not approve an account without an active verified owner", async () => {
    clientQuery.mockReset();
    clientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{
        id: accountId,
        status: "pending_verification",
        account_type: "company",
        verification_status: "unverified",
        owner_count: 0,
      }] })
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK
    connect.mockResolvedValue({ query: clientQuery, release });

    const base = await startServer();
    const response = await fetch(`${base}/api/platform/business-accounts`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accountId,
        decision: "approve",
        reviewNote: "Verified registration and business identity against the submitted evidence.",
        confirmReviewed: true,
      }),
    });

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ success: false, error: "The account has no active owner; resolve ownership before review" });
    expect(clientQuery.mock.calls.some(call => String(call[0]).includes("UPDATE accounts"))).toBe(false);
    expect(clientQuery.mock.calls.some(call => String(call[0]).includes("INSERT INTO audit_logs"))).toBe(false);
    expect(release).toHaveBeenCalledOnce();
  });
});
