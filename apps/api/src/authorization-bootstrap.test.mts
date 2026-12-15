import { beforeEach, describe, expect, it, vi } from "vitest";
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

    const expectedPermissions = [
      "platform.support.queue.read",
      "platform.support.case.reply",
      "platform.support.case.status",
      "platform.support.reports.read",
    ];

    const assignedPermissionIds = mocks.query.mock.calls
      .filter(([sql, params]) => String(sql).includes("INSERT INTO role_permissions")
        && (params as unknown[])[0] === "role:support_admin")
      .map(([, params]) => (params as unknown[])[1]);

    const apiPermissions = assignedPermissionIds.map((id) => String(id).replace(/^permission:/, ""));
    expect(apiPermissions.sort()).toEqual([...expectedPermissions].sort());
    expect(apiPermissions).not.toContain("platform.users.read");
    expect(apiPermissions).not.toContain("platform.support.case.assign");
  });

  it("keeps owner and platform-admin support access in sync with the shared role model", async () => {
    const { ensureAuthorizationRoles } = await import("./authorization-bootstrap.mjs");
    await ensureAuthorizationRoles();

    const expectedSupportPermissions = [
      "platform.support.queue.read",
      "platform.support.case.reply",
      "platform.support.case.assign",
      "platform.support.case.status",
      "platform.support.reports.read",
    ];

    for (const roleName of ["platform_owner", "platform_admin"]) {
      const roleId = "role:" + roleName;
      const assignedPermissionIds = mocks.query.mock.calls
        .filter(([sql, params]) => String(sql).includes("INSERT INTO role_permissions")
          && (params as unknown[])[0] === roleId)
        .map(([, params]) => (params as unknown[])[1]);
      const apiPermissions = assignedPermissionIds.map((id) => String(id).replace(/^permission:/, ""));
      for (const permission of expectedSupportPermissions) {
        expect(apiPermissions).toContain(permission);
      }
    }
  });

  it("grants sensitive customer-order details only to explicitly authorized account and store roles", async () => {
    const { ensureAuthorizationRoles } = await import("./authorization-bootstrap.mjs");
    await ensureAuthorizationRoles();

    const permissionsFor = (roleName: string) => mocks.query.mock.calls
      .filter(([sql, params]) => String(sql).includes("INSERT INTO role_permissions")
        && (params as unknown[])[0] === "role:" + roleName)
      .map(([, params]) => String((params as unknown[])[1]).replace(/^permission:/, ""));

    for (const roleName of ["account_owner", "account_admin", "account_manager"]) {
      expect(permissionsFor(roleName)).toContain("account.order.customer_details.read");
    }
    for (const roleName of ["account_employee", "account_viewer"]) {
      expect(permissionsFor(roleName)).not.toContain("account.order.customer_details.read");
    }

    for (const roleName of ["store_owner", "store_admin", "store_manager"]) {
      expect(permissionsFor(roleName)).toContain("store.order.customer_details.read");
    }
    expect(permissionsFor("store_employee")).not.toContain("store.order.customer_details.read");
  });
});
