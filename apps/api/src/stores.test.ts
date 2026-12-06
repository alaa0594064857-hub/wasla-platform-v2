import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  query: vi.fn(),
  connect: vi.fn(),
}));

vi.mock("./auth.mjs", () => ({
  auth: { api: { getSession: mocks.getSession } },
}));

vi.mock("./database.js", () => ({
  getDatabasePool: () => ({ query: mocks.query, connect: mocks.connect }),
}));

let handleStoresRequest: (request: IncomingMessage, response: ServerResponse) => Promise<void>;
let server: Server | undefined;

async function startServer(): Promise<string> {
  server = createServer((request, response) => {
    void handleStoresRequest(request, response);
  });
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server address unavailable");
  return `http://127.0.0.1:${address.port}`;
}

beforeEach(async () => {
  ({ handleStoresRequest } = await import("./stores.mjs"));
  mocks.getSession.mockResolvedValue({ user: { id: "store-member-user" } });
  mocks.query.mockResolvedValue({ rows: [{ id: "store-1", name: "Assigned Store" }] });
});

afterEach(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => {
      server!.close((error) => error ? reject(error) : resolve());
    });
  }
  server = undefined;
  vi.resetAllMocks();
});

function createClient(responses: Array<Record<string, unknown>>) {
  const client = { query: vi.fn(), release: vi.fn() };
  for (const response of responses) client.query.mockResolvedValueOnce(response);
  mocks.connect.mockResolvedValueOnce(client);
  return client;
}

describe("member store visibility and creation", () => {
  it("allows a store member without an account membership to list their assigned store", async () => {
    const baseUrl = await startServer();
    const response = await fetch(`${baseUrl}/api/stores`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      stores: [{ id: "store-1", name: "Assigned Store" }],
    });
    const sql = String(mocks.query.mock.calls[0][0]);
    expect(sql).toContain("LEFT JOIN account_members am");
    expect(sql).toContain("LEFT JOIN store_members sm");
    expect(sql).toContain("p.permission_key = 'account.read'");
    expect(sql).toContain("p.permission_key = 'store.read'");
    expect(mocks.query.mock.calls[0][1]).toEqual(["store-member-user"]);
  });

  it("creates a personal store without requiring or converting a business account", async () => {
    const client = createClient([
      { rows: [] }, // BEGIN
      { rowCount: 1, rows: [{ id: "store-member-user", name: "Personal User" }] },
      { rowCount: 0, rows: [] }, // no existing owned store
      { rowCount: 0, rows: [] }, // no existing individual account
      { rowCount: 1, rows: [{ id: "account-owner-role" }] },
      { rowCount: 1, rows: [{ id: "individual-account-id" }] },
      { rows: [] }, // create unverified profile for owner review
      { rows: [] }, // account owner membership
      { rows: [] }, // personal account audit
      { rowCount: 1, rows: [{ id: "store-owner-role" }] },
      { rows: [{ exists: false }] }, // slug available
      { rowCount: 1, rows: [{ id: "store-1", account_id: "individual-account-id", name: "My Shop", slug: "my-shop", status: "active" }] },
      { rows: [] }, // store owner membership
      { rows: [] }, // store audit
      { rows: [] }, // COMMIT
    ]);

    const baseUrl = await startServer();
    const response = await fetch(`${baseUrl}/api/stores`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "My Shop" }),
    });

    expect(response.status).toBe(201);
    expect((await response.json() as { store: { account_id: string } }).store.account_id).toBe("individual-account-id");
    expect(String(client.query.mock.calls[5][0])).toContain("VALUES ('individual', $1, $1, 'pending_verification')");
    expect(String(client.query.mock.calls[6][0])).toContain("INSERT INTO business_profiles");
    expect(String(client.query.mock.calls[7][0])).toContain("INSERT INTO account_members");
    expect(String(client.query.mock.calls[11][0])).toContain("INSERT INTO stores");
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("authorizes business store creation by permission and prevents a second store for that account", async () => {
    const client = createClient([
      { rows: [] }, // BEGIN
      { rowCount: 1, rows: [{ id: "store-member-user", name: "Business User" }] },
      { rowCount: 0, rows: [] }, // no existing owned store
      { rowCount: 1, rows: [{ id: "business-account-id" }] },
      { rows: [{ exists: false }] }, // account has no store yet
      { rowCount: 1, rows: [{ id: "store-owner-role" }] },
      { rows: [{ exists: false }] }, // slug available
      { rowCount: 1, rows: [{ id: "store-1", account_id: "business-account-id", name: "Test Shop", slug: "test-shop", status: "active" }] },
      { rows: [] }, // store owner membership
      { rows: [] }, // audit
      { rows: [] }, // COMMIT
    ]);

    const baseUrl = await startServer();
    const response = await fetch(`${baseUrl}/api/stores`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId: "33333333-3333-4333-8333-333333333333", name: "Test Shop" }),
    });

    expect(response.status).toBe(201);
    const authorizationSql = String(client.query.mock.calls[3][0]);
    expect(authorizationSql).toContain("p.permission_key = 'account.business.update'");
    expect(authorizationSql).not.toContain("r.name IN ('account_owner', 'account_manager')");
    expect(client.query.mock.calls[3][1]).toEqual(["33333333-3333-4333-8333-333333333333", "store-member-user"]);
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("rejects a second store for a business account even when the requesting user owns no other store", async () => {
    const client = createClient([
      { rows: [] }, // BEGIN
      { rowCount: 1, rows: [{ id: "store-member-user", name: "Business User" }] },
      { rowCount: 0, rows: [] }, // no existing owned store for this user
      { rowCount: 1, rows: [{ id: "business-account-id" }] }, // permission check
      { rows: [{ exists: true }] }, // business account already has a store
      { rows: [] }, // ROLLBACK
    ]);

    const baseUrl = await startServer();
    const response = await fetch(`${baseUrl}/api/stores`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId: "33333333-3333-4333-8333-333333333333", name: "Second Account Shop" }),
    });

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ success: false, error: "This account already has a store" });
    expect(client.query).toHaveBeenCalledTimes(6);
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("rejects a second store for the same user even when another account is supplied", async () => {
    const client = createClient([
      { rows: [] }, // BEGIN
      { rowCount: 1, rows: [{ id: "store-member-user", name: "Business User" }] },
      { rowCount: 1, rows: [{ id: "existing-store" }] },
      { rows: [] }, // ROLLBACK
    ]);

    const baseUrl = await startServer();
    const response = await fetch(`${baseUrl}/api/stores`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId: "33333333-3333-4333-8333-333333333333", name: "Second Shop" }),
    });

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ success: false, error: "Each WASLA user can own only one store" });
    expect(client.query).toHaveBeenCalledTimes(4);
    expect(client.release).toHaveBeenCalledOnce();
  });
});
