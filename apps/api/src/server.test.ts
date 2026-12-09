
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Server } from "node:http";
import { createWaslaServer, shouldEnforceSessionGuard } from "./server";
import { checkDatabaseConnection } from "./database.js";

vi.mock("./database.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./database.js")>();

  return {
    ...actual,
    checkDatabaseConnection: vi.fn(),
  };
});

let server: Server | undefined;

async function startTestServer(): Promise<string> {
  server = createWaslaServer();

  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();

  if (!address || typeof address === "string") {
    throw new Error("Could not determine test server address");
  }

  return `http://127.0.0.1:${address.port}`;
}

beforeEach(() => {
  vi.mocked(checkDatabaseConnection).mockResolvedValue(true);
});

afterEach(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => {
      server!.close((error) => {
        if (error) reject(error);
        else resolve();
      });
    });
  }

  server = undefined;
  vi.clearAllMocks();
});

describe("session guard routing", () => {
  it("skips the application session guard for Better Auth lifecycle routes", () => {
    expect(shouldEnforceSessionGuard("/api/auth")).toBe(false);
    expect(shouldEnforceSessionGuard("/api/auth/sign-in/email")).toBe(false);
    expect(shouldEnforceSessionGuard("/api/auth/verify-email")).toBe(false);
    expect(shouldEnforceSessionGuard("/api/auth/request-password-reset")).toBe(false);
  });

  it("skips the application session guard for public catalog reads, including requests with stale cookies", () => {
    expect(shouldEnforceSessionGuard("/api/public/stores")).toBe(false);
    expect(shouldEnforceSessionGuard("/api/public/stores/example-shop")).toBe(false);
    expect(shouldEnforceSessionGuard("/api/public/stores/example-shop/products")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/public/stores/example-shop/admin")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/public/stores/example-shop/delivery-settings", "GET")).toBe(false);
    expect(shouldEnforceSessionGuard("/api/public/stores/example-shop/delivery-settings", "PATCH")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/public/stores/example-shop/delivery-settings", "POST")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/public/products/123e4567-e89b-12d3-a456-426614174000")).toBe(false);
  });

  it("keeps the session guard enabled for application and similarly named routes", () => {
    expect(shouldEnforceSessionGuard("/api/stores")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/messages")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/authentication")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/auth-extra")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/public/messages")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/public/stores-admin")).toBe(true);
    expect(shouldEnforceSessionGuard("/api/public/products/not-a-uuid")).toBe(true);
  });
});

describe("WASLA API", () => {
  it("returns healthy status from GET /health", async () => {
    const baseUrl = await startTestServer();
    const response = await fetch(`${baseUrl}/health`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      service: "WASLA API",
      status: "healthy",
    });
  });

  it("applies baseline security headers to API responses", async () => {
    const baseUrl = await startTestServer();
    const response = await fetch(`${baseUrl}/unknown`);

    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("x-permitted-cross-domain-policies")).toBe("none");
  });

  it("rejects unsupported methods on /health", async () => {
    const baseUrl = await startTestServer();
    const response = await fetch(`${baseUrl}/health`, {
      method: "POST",
    });

    expect(response.status).toBe(405);
    expect(await response.json()).toEqual({
      success: false,
      error: "Method not allowed",
    });
  });

  it("returns ready status when the database connection succeeds", async () => {
    const baseUrl = await startTestServer();
    const response = await fetch(`${baseUrl}/ready`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      service: "WASLA API",
      status: "ready",
      database: "connected",
    });
    expect(checkDatabaseConnection).toHaveBeenCalledOnce();
  });

  it("returns 503 when the database connection fails", async () => {
    vi.mocked(checkDatabaseConnection).mockRejectedValueOnce(
      new Error("Database unavailable"),
    );

    const baseUrl = await startTestServer();
    const response = await fetch(`${baseUrl}/ready`);

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      success: false,
      service: "WASLA API",
      status: "not_ready",
      database: "unavailable",
    });
  });

  it("rejects unsupported methods on /ready", async () => {
    const baseUrl = await startTestServer();
    const response = await fetch(`${baseUrl}/ready`, {
      method: "POST",
    });

    expect(response.status).toBe(405);
    expect(await response.json()).toEqual({
      success: false,
      error: "Method not allowed",
    });
    expect(checkDatabaseConnection).not.toHaveBeenCalled();
  });

  it("responds to the Better Auth health endpoint", async () => {
    const baseUrl = await startTestServer();
    const response = await fetch(`${baseUrl}/api/auth/ok`);

    expect(response.status).toBe(200);
  });

  it("returns 404 for unknown routes", async () => {
    const baseUrl = await startTestServer();
    const response = await fetch(`${baseUrl}/unknown`);

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      success: false,
      error: "Route not found",
    });
  });
});
