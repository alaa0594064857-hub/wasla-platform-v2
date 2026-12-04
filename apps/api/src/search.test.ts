import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

const mocks = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("./database.js", () => ({ getDatabasePool: () => ({ query: mocks.query }) }));

let handleSearchRequest: (request: IncomingMessage, response: ServerResponse) => Promise<void>;
let server: Server | undefined;

async function startServer(): Promise<string> {
  server = createServer((request, response) => {
    void handleSearchRequest(request, response);
  });
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server address unavailable");
  return "http://127.0.0.1:" + address.port;
}

beforeEach(async () => {
  ({ handleSearchRequest } = await import("./search.mjs"));
});

afterEach(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => server!.close(error => error ? reject(error) : resolve()));
  }
  server = undefined;
  vi.resetAllMocks();
});

describe("public search visibility", () => {
  it("requires verified businesses and only lists active products with available stock", async () => {
    mocks.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: "product-1", title: "Verified item" }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: "store-1", slug: "verified-store" }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: "account-1", display_name: "Verified business" }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: "person-1", display_name: "Public person" }] });

    const baseUrl = await startServer();
    const response = await fetch(baseUrl + "/api/search?q=verified");
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.results.products).toHaveLength(1);
    expect(data.results.stores).toHaveLength(1);
    expect(data.results.businesses).toHaveLength(1);
    expect(data.results.people).toHaveLength(1);

    const productSql = String(mocks.query.mock.calls[0][0]);
    expect(productSql).toContain("p.status = 'active'");
    expect(productSql).toContain("p.stock_quantity > 0");
    expect(productSql).toContain("s.status = 'active'");
    expect(productSql).toContain("a.status = 'active'");
    expect(productSql).toContain("bp.verification_status = 'verified'");

    const storeSql = String(mocks.query.mock.calls[1][0]);
    expect(storeSql).toContain("s.status = 'active'");
    expect(storeSql).toContain("a.status = 'active'");
    expect(storeSql).toContain("bp.verification_status = 'verified'");

    const businessSql = String(mocks.query.mock.calls[2][0]);
    expect(businessSql).toContain("a.status = 'active'");
    expect(businessSql).toContain("bp.verification_status = 'verified'");
    expect(businessSql).toContain("INNER JOIN business_profiles");
    expect(mocks.query).toHaveBeenCalledTimes(4);
  });

  it("returns empty results for a query shorter than two characters without querying the database", async () => {
    const baseUrl = await startServer();
    const response = await fetch(baseUrl + "/api/search?q=a");
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.counts).toEqual({ products: 0, stores: 0, businesses: 0, people: 0 });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("rejects non-GET requests without querying the database", async () => {
    const baseUrl = await startServer();
    const response = await fetch(baseUrl, { method: "POST" });

    expect(response.status).toBe(405);
    expect(mocks.query).not.toHaveBeenCalled();
  });
});
