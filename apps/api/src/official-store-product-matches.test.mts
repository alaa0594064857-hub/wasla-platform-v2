import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";

const mocks = vi.hoisted(() => ({ authorize: vi.fn(), query: vi.fn() }));
vi.mock("./platform-security.mjs", () => ({ authorizePlatformPermission: mocks.authorize }));
vi.mock("./database.js", () => ({ getDatabasePool: () => ({ query: mocks.query }) }));

let handler: (request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse) => Promise<void>;
let server: Server | undefined;

async function startServer(): Promise<string> {
  server = createServer((request, response) => { void handler(request, response); });
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server address unavailable");
  return `http://127.0.0.1:${address.port}`;
}

beforeEach(async () => {
  ({ handleOfficialStoreProductMatchesRequest: handler } = await import("./official-store-product-matches.mjs"));
  mocks.authorize.mockResolvedValue({ userId: "owner-1", roleNames: ["platform_owner"] });
});

afterEach(async () => {
  if (server?.listening) await new Promise<void>((resolve, reject) => server!.close(error => error ? reject(error) : resolve()));
  server = undefined;
  vi.resetAllMocks();
});

describe("official store product matching authorization", () => {
  it("denies a platform manager without the explicit owner role before reading or changing products", async () => {
    mocks.authorize.mockResolvedValueOnce({ userId: "admin-1", roleNames: ["platform_admin"] });
    const base = await startServer();
    const response = await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Example product", brand: "Example", saveIdentity: true }),
    });
    expect(response.status).toBe(403);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("allows an explicitly authorized owner to run read-only matching", async () => {
    mocks.query.mockResolvedValueOnce({ rows: [] });
    const base = await startServer();
    const response = await fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Example product name", brand: "Example" }),
    });
    expect(response.status).toBe(200);
    expect(mocks.query).toHaveBeenCalledOnce();
  });
});
