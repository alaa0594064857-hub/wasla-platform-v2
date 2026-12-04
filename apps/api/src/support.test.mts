import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  authorize: vi.fn(),
  query: vi.fn(),
  connect: vi.fn(),
  clientQuery: vi.fn(),
  release: vi.fn(),
}));

vi.mock("./auth.mjs", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("./platform-security.mjs", () => ({ authorizePlatformPermission: mocks.authorize }));
vi.mock("./database.js", () => ({
  getDatabasePool: () => ({ query: mocks.query, connect: mocks.connect }),
}));

let handler: typeof import("./support.mjs").handleSupportRequest;
let server: Server | undefined;
const ticketId = "11111111-1111-4111-8111-111111111111";
const assigneeId = "22222222-2222-4222-8222-222222222222";

async function start(): Promise<string> {
  server = createServer((request, response) => { void handler(request, response, ticketId, true); });
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server address unavailable");
  return "http://127.0.0.1:" + address.port;
}

beforeEach(async () => {
  ({ handleSupportRequest: handler } = await import("./support.mjs"));
  mocks.getSession.mockResolvedValue({ user: { id: "platform-owner" } });
  mocks.authorize.mockResolvedValue({ userId: "platform-owner", roleNames: ["platform_owner"], permissions: ["platform.support.case.status", "platform.support.case.assign"] });
  mocks.query.mockReset();
  mocks.clientQuery.mockReset();
  mocks.release.mockReset();
  mocks.connect.mockResolvedValue({ query: mocks.clientQuery, release: mocks.release });
});

afterEach(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => server!.close(error => error ? reject(error) : resolve()));
  }
  server = undefined;
  vi.resetAllMocks();
});

describe("support ticket assignee authorization", () => {
  it("rejects an active verified ordinary user who has no active support role", async () => {
    mocks.clientQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ status: "open", priority: "normal", assignee: null }] })
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const base = await start();
    const response = await fetch(base + "/api/platform/support/tickets/" + ticketId, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignedToUserId: assigneeId }),
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ success: false, error: "Assignee must be an active support agent" });
    const sql = String(mocks.clientQuery.mock.calls[2][0]);
    expect(sql).toContain("platform_role_assignments");
    expect(sql).toContain("platform.support.queue.read");
    expect(sql).toContain("pra.status='active'");
    expect(mocks.clientQuery.mock.calls[3][0]).toBe("ROLLBACK");
  });

  it("accepts an active verified assignee with an active platform support role", async () => {
    mocks.clientQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ status: "open", priority: "normal", assignee: null }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: assigneeId }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: ticketId, status: "in_progress", priority: "normal", assignedToUserId: assigneeId }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ requester_user_id: "requester", ticket_number: "WASLA-1" }] })
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [] });
    const base = await start();
    const response = await fetch(base + "/api/platform/support/tickets/" + ticketId, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignedToUserId: assigneeId, status: "in_progress" }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, ticket: { assignedToUserId: assigneeId } });
    expect(String(mocks.clientQuery.mock.calls[2][0])).toContain("platform.support.queue.read");
    expect(mocks.clientQuery.mock.calls.at(-1)?.[0]).toBe("COMMIT");
  });
});
