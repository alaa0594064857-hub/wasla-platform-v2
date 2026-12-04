import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROLE_DEFINITIONS } from "@wasla/shared";

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  connect: vi.fn(),
  release: vi.fn(),
}));

vi.mock("./database.js", () => ({
  getDatabasePool: () => ({ connect: mocks.connect }),
}));

beforeEach(() => {
  mocks.query.mockReset();
  mocks.connect.mockReset();
  mocks.release.mockReset();
  mocks.query.mockImplementation(async (sql: unknown, params: unknown[] = []) => {
    const statement = String(sql);
    if (statement.includes("INSERT INTO permissions")) {
      return { rows: [{ id: "permission:" + String(params[0]) }] };
    }
    if (statement.includes("INSERT INTO roles")) {
      return { rows: [{ id: "role:" + String(params[0]) }] };
    }
    return { rows: [] };
  });
  mocks.connect.mockResolvedValue({ query: mocks.query, release: mocks.release });
});

describe("API authorization role parity", () => {
  it("provisions the same least-privilege support permissions as the shared role model", async () => {
    const { ensureAuthorizationRoles } = await import("./authorization-bootstrap.mjs");
    await ensureAuthorizationRoles();

    const sharedRole = ROLE_DEFINITIONS.find((role) => role.name === "support_admin");
    expect(sharedRole).toBeDefined();

    const assignedPermissionIds = mocks.query.mock.calls
      .filter(([sql, params]) => String(sql).includes("INSERT INTO role_permissions")
        && (params as unknown[])[0] === "role:support_admin")
      .map(([, params]) => (params as unknown[])[1]);

    const apiPermissions = assignedPermissionIds.map((id) => String(id).replace(/^permission:/, ""));
    expect(apiPermissions.sort()).toEqual([...(sharedRole?.permissions ?? [])].sort());
    expect(apiPermissions).not.toContain("platform.users.read");
    expect(apiPermissions).not.toContain("platform.support.case.assign");
  });
});
