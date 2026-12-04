import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";

const mocks = vi.hoisted(() => ({
  authorize: vi.fn(),
  query: vi.fn(),
}));

vi.mock("./platform-security.mjs", () => ({
  authorizePlatformPermission: mocks.authorize,
}));
vi.mock("./database.js", () => ({
  getDatabasePool: () => ({ query: mocks.query }),
}));

let handler: typeof import("./platform-users.mjs").handlePlatformUsersRequest;
let server: Server | undefined;

async function start(): Promise<string> {
  server = createServer((request, response) => { void handler(request, response); });
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server address unavailable");
  return "http://127.0.0.1:" + address.port;
}

beforeEach(async () => {
  ({ handlePlatformUsersRequest: handler } = await import("./platform-users.mjs"));
  mocks.query.mockReset();
});

afterEach(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => server!.close(error => error ? reject(error) : resolve()));
  }
  server = undefined;
  vi.clearAllMocks();
});

describe("platform user directory least privilege", () => {
  it("denies support administrators before querying the global directory", async () => {
    mocks.authorize.mockResolvedValueOnce({ roleNames: ["support_admin"], permissions: ["platform.users.read"] });
    const base = await start();
    const response = await fetch(base);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ success: false, error: "Platform user directory access required" });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("hides platform-owner flags from platform administrators", async () => {
    mocks.authorize.mockResolvedValueOnce({ roleNames: ["platform_admin"], permissions: ["platform.users.read"] });
    mocks.query
      .mockResolvedValueOnce({ rows: [{ total: "1" }] })
      .mockResolvedValueOnce({ rows: [{ id: "user-1", name: "Member", email: "member@example.test", is_platform_owner: true }] });
    const base = await start();
    const response = await fetch(base);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.users[0]).not.toHaveProperty("is_platform_owner");
    expect(body.pagination.total).toBe(1);
    expect(mocks.query).toHaveBeenCalledTimes(2);
  });

  it("keeps owner flags visible to the explicit platform owner", async () => {
    mocks.authorize.mockResolvedValueOnce({ roleNames: ["platform_owner"], permissions: ["platform.users.read"] });
    mocks.query
      .mockResolvedValueOnce({ rows: [{ total: "1" }] })
      .mockResolvedValueOnce({ rows: [{ id: "user-1", name: "Member", is_platform_owner: true }] });
    const base = await start();
    const response = await fetch(base);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.users[0].is_platform_owner).toBe(true);
  });
});
