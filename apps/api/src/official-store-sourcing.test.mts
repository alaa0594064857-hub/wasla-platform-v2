import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  query: vi.fn(),
  connect: vi.fn(),
}));

vi.mock("./platform-security.mjs", () => ({
  authorizePlatformPermission: mocks.authorize,
}));
vi.mock("./database.js", () => ({
  getDatabasePool: () => ({ query: mocks.query, connect: mocks.connect }),
}));

let handler: typeof import("./official-store-sourcing.mjs").handleOfficialStoreSourcingRequest;
let server: Server | undefined;

async function start(method: string, candidateId?: string): Promise<string> {
  server = createServer((request, response) => {
    void handler(request, response, candidateId);
  });
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server address unavailable");
  return "http://127.0.0.1:" + address.port + "/" + method;
}

beforeEach(async () => {
  ({ handleOfficialStoreSourcingRequest: handler } = await import("./official-store-sourcing.mjs"));
  mocks.authorize.mockResolvedValue({ roleNames: ["platform_admin"], permissions: ["platform.manage"] });
  mocks.query.mockReset();
  mocks.connect.mockReset();
});

afterEach(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => server!.close(error => error ? reject(error) : resolve()));
  }
  server = undefined;
  vi.clearAllMocks();
});

describe("official store sourcing owner authorization", () => {
  it.each([
    ["GET", undefined],
    ["POST", undefined],
    ["PATCH", "candidate-1"],
  ])("denies %s to a non-owner even with platform.manage", async (method, candidateId) => {
    const base = await start(method, candidateId);
    const response = await fetch(base, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(method === "POST" || method === "PATCH" ? { body: JSON.stringify({ reviewStatus: "approved" }) } : {}),
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ success: false, error: "Platform owner access required" });
    expect(mocks.query).not.toHaveBeenCalled();
    expect(mocks.connect).not.toHaveBeenCalled();
  });

  it("allows the explicit platform owner to read the sourcing queue", async () => {
    mocks.authorize.mockResolvedValueOnce({ roleNames: ["platform_owner"], permissions: ["platform.manage"] });
    mocks.query.mockResolvedValueOnce({ rows: [] });
    const base = await start("GET");
    const response = await fetch(base);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, candidates: [] });
    expect(mocks.query).toHaveBeenCalledOnce();
  });
});
