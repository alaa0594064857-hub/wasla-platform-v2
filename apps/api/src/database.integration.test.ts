import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool } from "pg";
import { closeDatabaseConnection, ensureSupportTables, ensureMemberStoreOrderTables, ensureStoreProductsTable, ensureVerifiedReviewTables } from "./database.js";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required for integration tests");

const pool = new Pool({ connectionString: databaseUrl, max: 2 });

afterAll(async () => {
  await pool.end();
  await closeDatabaseConnection();
});

describe("WASLA support ticket category schema", () => {
  it("creates the support schema idempotently and allows account deletion requests", async () => {
    await ensureSupportTables();
    await ensureSupportTables();
    const result = await pool.query(
      "SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid = 'public.support_tickets'::regclass AND conname = 'support_tickets_category_check'",
    );
    expect(result.rowCount).toBe(1);
    expect(result.rows[0].definition).toContain("account_deletion");
    const tables = await pool.query(
      "SELECT to_regclass('public.support_messages') IS NOT NULL AS messages, to_regclass('public.support_ticket_events') IS NOT NULL AS events",
    );
    expect(tables.rows[0]).toMatchObject({ messages: true, events: true });
  });
});

describe("WASLA database role permission scope integrity", () => {
  it("allows a role and permission with the same scope", async () => {
    const roleId = randomUUID();
    const permissionId = randomUUID();
    try {
      await pool.query(
        `INSERT INTO roles (id, name, scope_type) VALUES ($1, $2, 'account')`,
        [roleId, `test_role_${roleId}`],
      );
      await pool.query(
        `INSERT INTO permissions (id, permission_key, scope_type) VALUES ($1, $2, 'account')`,
        [permissionId, `test.permission.${permissionId}`],
      );
      await pool.query(
        `INSERT INTO role_permissions (role_id, permission_id, scope_type) VALUES ($1, $2, 'account')`,
        [roleId, permissionId],
      );
      const result = await pool.query(
        `SELECT role_id FROM role_permissions WHERE role_id = $1 AND permission_id = $2`,
        [roleId, permissionId],
      );
      expect(result.rowCount).toBe(1);
    } finally {
      await pool.query("DELETE FROM roles WHERE id = $1", [roleId]);
      await pool.query("DELETE FROM permissions WHERE id = $1", [permissionId]);
    }
  });

  it("rejects a role and permission with different scopes", async () => {
    const roleId = randomUUID();
    const permissionId = randomUUID();
    try {
      await pool.query(
        `INSERT INTO roles (id, name, scope_type) VALUES ($1, $2, 'platform')`,
        [roleId, `test_role_${roleId}`],
      );
      await pool.query(
        `INSERT INTO permissions (id, permission_key, scope_type) VALUES ($1, $2, 'account')`,
        [permissionId, `test.permission.${permissionId}`],
      );
      await expect(
        pool.query(
          `INSERT INTO role_permissions (role_id, permission_id, scope_type) VALUES ($1, $2, 'platform')`,
          [roleId, permissionId],
        ),
      ).rejects.toThrow();
    } finally {
      await pool.query("DELETE FROM roles WHERE id = $1", [roleId]);
      await pool.query("DELETE FROM permissions WHERE id = $1", [permissionId]);
    }
  });

  it("bootstraps the full account/store role matrix idempotently", async () => {
    const { ensureAuthorizationRoles } = await import("./authorization-bootstrap.mjs");
    await ensureAuthorizationRoles();
    await ensureAuthorizationRoles();
    const result = await pool.query(
      `SELECT r.name AS role, p.permission_key
       FROM roles r
       INNER JOIN role_permissions rp ON rp.role_id = r.id AND rp.scope_type = r.scope_type
       INNER JOIN permissions p ON p.id = rp.permission_id AND p.scope_type = rp.scope_type
       WHERE (r.scope_type = 'account' AND r.name IN ('account_owner', 'account_admin', 'account_manager', 'account_employee', 'account_viewer'))
          OR (r.scope_type = 'store' AND r.name IN ('store_owner', 'store_admin', 'store_manager', 'store_employee'))
          OR (r.scope_type = 'platform' AND r.name = 'platform_owner')`,
    );
    const grants = new Set(result.rows.map((row) => `${row.role}:${row.permission_key}`));
    expect(grants.has("account_employee:account.product.create")).toBe(true);
    expect(grants.has("account_viewer:account.product.read")).toBe(true);
    expect(grants.has("store_manager:store.product.create")).toBe(true);
    expect(grants.has("store_employee:store.product.read")).toBe(true);
    expect(grants.has("store_employee:store.product.create")).toBe(false);
    expect(grants.has("platform_owner:platform.security.read")).toBe(true);
  });
});


describe("WASLA member-store order lifecycle schema", () => {
  beforeAll(async () => {
    const { ensureMemberStoreReturnPolicyTables } = await import("./member-store-return-policy-schema.mjs");
    await ensureStoreProductsTable();
    await ensureMemberStoreOrderTables();
    await ensureMemberStoreReturnPolicyTables();
    await ensureVerifiedReviewTables();
    const { ensureMemberStoreAffiliateTables } = await import("./member-store-affiliates.mjs");
    await ensureMemberStoreAffiliateTables();
    // Startup bootstraps must remain safe when repeated after a restart.
    await ensureMemberStoreOrderTables();
    await ensureMemberStoreReturnPolicyTables();
    await ensureVerifiedReviewTables();
    await ensureMemberStoreAffiliateTables();
  });

  it("creates the event, review, return-policy and affiliate schema idempotently", async () => {
    const tables = await pool.query(
      `SELECT
        to_regclass('public.member_store_order_events') IS NOT NULL AS events,
        to_regclass('public.member_store_shipments') IS NOT NULL AS shipments,
        to_regclass('public.member_store_delivery_evidence') IS NOT NULL AS delivery_evidence,
        to_regclass('public.verified_product_reviews') IS NOT NULL AS verified_reviews,
        to_regclass('public.member_store_return_requests') IS NOT NULL AS return_requests,
        to_regclass('public.member_store_return_policy_versions') IS NOT NULL AS return_policy_versions,
        to_regclass('public.member_store_return_escalations') IS NOT NULL AS return_escalations,
        to_regclass('public.member_store_affiliate_programs') IS NOT NULL AS affiliate_programs,
        to_regclass('public.member_store_affiliate_applications') IS NOT NULL AS affiliate_applications,
        to_regclass('public.member_store_affiliate_links') IS NOT NULL AS affiliate_links,
        to_regclass('public.member_store_order_affiliate_attributions') IS NOT NULL AS affiliate_attributions,
        to_regclass('public.member_store_affiliate_commission_ledger') IS NOT NULL AS affiliate_ledger`,
    );
    expect(tables.rows[0]).toMatchObject({
      events: true,
      shipments: true,
      delivery_evidence: true,
      verified_reviews: true,
      return_requests: true,
      return_policy_versions: true,
      return_escalations: true,
      affiliate_programs: true,
      affiliate_applications: true,
      affiliate_links: true,
      affiliate_attributions: true,
      affiliate_ledger: true,
    });

    const triggers = await pool.query(
      `SELECT c.relname AS table_name, t.tgname AS trigger_name
       FROM pg_trigger t
       JOIN pg_class c ON c.oid=t.tgrelid
       WHERE NOT t.tgisinternal
         AND (c.relname,t.tgname) IN (
           ('member_store_orders','member_store_orders_capture_events'),
           ('member_store_order_events','member_store_order_events_immutable'),
           ('member_store_delivery_evidence','member_store_delivery_evidence_immutable'),
           ('member_store_affiliate_commission_ledger','member_store_affiliate_commission_ledger_immutable')
         )`,
    );
    const triggerNames = new Set(triggers.rows.map((row) => `${row.table_name}:${row.trigger_name}`));
    expect(triggerNames.has("member_store_orders:member_store_orders_capture_events")).toBe(true);
    expect(triggerNames.has("member_store_order_events:member_store_order_events_immutable")).toBe(true);
    expect(triggerNames.has("member_store_delivery_evidence:member_store_delivery_evidence_immutable")).toBe(true);
    expect(triggerNames.has("member_store_affiliate_commission_ledger:member_store_affiliate_commission_ledger_immutable")).toBe(true);
    expect(triggers.rowCount).toBe(4);

    const indexes = await pool.query(
      `SELECT indexname FROM pg_indexes
       WHERE schemaname='public'
         AND tablename='member_store_return_requests'
         AND indexname='member_store_return_requests_one_active_idx'`,
    );
    expect(indexes.rowCount).toBe(1);

    const statusConstraint = await pool.query(
      `SELECT pg_get_constraintdef(oid) AS definition
       FROM pg_constraint
       WHERE conrelid='public.member_store_orders'::regclass
         AND conname='member_store_orders_status_check'`,
    );
    expect(statusConstraint.rowCount).toBe(1);
    expect(statusConstraint.rows[0].definition).toContain("'shipped'");
    expect(statusConstraint.rows[0].definition).toContain("'completed'");

    const policyColumns = await pool.query(
      `SELECT table_name,column_name FROM information_schema.columns
       WHERE table_schema='public'
         AND ((table_name='stores' AND column_name IN ('return_policy','return_policy_version'))
           OR (table_name='member_store_orders' AND column_name IN ('return_policy_snapshot','return_policy_version','inventory_committed_at'))
           OR (table_name='member_store_return_requests' AND column_name IN ('items','restocked_at')))`,
    );
    const columns = new Set(policyColumns.rows.map((row) => `${row.table_name}:${row.column_name}`));
    expect(columns.has("stores:return_policy")).toBe(true);
    expect(columns.has("stores:return_policy_version")).toBe(true);
    expect(columns.has("member_store_orders:return_policy_snapshot")).toBe(true);
    expect(columns.has("member_store_orders:return_policy_version")).toBe(true);
    expect(columns.has("member_store_orders:inventory_committed_at")).toBe(true);
    expect(columns.has("member_store_return_requests:restocked_at")).toBe(true);
    expect(columns.has("member_store_return_requests:items")).toBe(true);
  });
});


describe("WASLA digital product delivery relational integrity", () => {
  it("rejects orders whose version belongs to another product", async () => {
    const customerId = randomUUID();
    const productA = randomUUID();
    const productB = randomUUID();
    const versionA = randomUUID();
    const versionB = randomUUID();
    try {
      await pool.query(
        "INSERT INTO users (id, name, email) VALUES ($1, $2, $3)",
        [customerId, "Digital test customer", `digital-test-${customerId}@example.test`],
      );
      await pool.query(
        `INSERT INTO digital_products (id, slug, title_ar, title_en, price_minor, currency)
         VALUES ($1, $2, 'منتج أ', 'Product A', 1000, 'USD'),
                ($3, $4, 'منتج ب', 'Product B', 1000, 'USD')`,
        [productA, `digital-a-${productA}`, productB, `digital-b-${productB}`],
      );
      await pool.query(
        `INSERT INTO digital_product_versions
          (id, product_id, version_number, object_key, original_filename, content_type, byte_size, sha256_hex, scan_status)
         VALUES ($1, $2, 1, $3, 'a.zip', 'application/zip', 10, repeat('a', 64), 'clean'),
                ($4, $5, 1, $6, 'b.zip', 'application/zip', 10, repeat('b', 64), 'clean')`,
        [versionA, productA, `private/${versionA}`, versionB, productB, `private/${versionB}`],
      );
      await expect(
        pool.query(
          `INSERT INTO digital_orders
            (customer_user_id, product_id, product_version_id, amount_minor, currency)
           VALUES ($1, $2, $3, 1000, 'USD')`,
          [customerId, productA, versionB],
        ),
      ).rejects.toThrow();
    } finally {
      await pool.query("DELETE FROM digital_product_versions WHERE id = ANY($1::uuid[])", [[versionA, versionB]]);
      await pool.query("DELETE FROM digital_products WHERE id = ANY($1::uuid[])", [[productA, productB]]);
      await pool.query("DELETE FROM users WHERE id = $1", [customerId]);
    }
  });

  it("rejects an entitlement whose customer or product/version differs from its order", async () => {
    const customerA = randomUUID();
    const customerB = randomUUID();
    const productA = randomUUID();
    const productB = randomUUID();
    const versionA = randomUUID();
    const versionB = randomUUID();
    const orderId = randomUUID();
    try {
      await pool.query(
        "INSERT INTO users (id, name, email) VALUES ($1, 'Customer A', $2), ($3, 'Customer B', $4)",
        [customerA, `digital-a-${customerA}@example.test`, customerB, `digital-b-${customerB}@example.test`],
      );
      await pool.query(
        `INSERT INTO digital_products (id, slug, title_ar, title_en, price_minor, currency)
         VALUES ($1, $2, 'منتج أ', 'Product A', 1000, 'USD'),
                ($3, $4, 'منتج ب', 'Product B', 1000, 'USD')`,
        [productA, `digital-ent-a-${productA}`, productB, `digital-ent-b-${productB}`],
      );
      await pool.query(
        `INSERT INTO digital_product_versions
          (id, product_id, version_number, object_key, original_filename, content_type, byte_size, sha256_hex, scan_status)
         VALUES ($1, $2, 1, $3, 'a.zip', 'application/zip', 10, repeat('a', 64), 'clean'),
                ($4, $5, 1, $6, 'b.zip', 'application/zip', 10, repeat('b', 64), 'clean')`,
        [versionA, productA, `private/${versionA}`, versionB, productB, `private/${versionB}`],
      );
      await pool.query(
        `INSERT INTO digital_orders (id, customer_user_id, product_id, product_version_id, amount_minor, currency)
         VALUES ($1, $2, $3, $4, 1000, 'USD')`,
        [orderId, customerA, productA, versionA],
      );
      await expect(
        pool.query(
          `INSERT INTO digital_download_entitlements
            (order_id, customer_user_id, product_id, product_version_id)
           VALUES ($1, $2, $3, $4)`,
          [orderId, customerB, productA, versionA],
        ),
      ).rejects.toThrow();
      await expect(
        pool.query(
          `INSERT INTO digital_download_entitlements
            (order_id, customer_user_id, product_id, product_version_id)
           VALUES ($1, $2, $3, $4)`,
          [orderId, customerA, productB, versionB],
        ),
      ).rejects.toThrow();
    } finally {
      await pool.query("DELETE FROM digital_orders WHERE id = $1", [orderId]);
      await pool.query("DELETE FROM digital_product_versions WHERE id = ANY($1::uuid[])", [[versionA, versionB]]);
      await pool.query("DELETE FROM digital_products WHERE id = ANY($1::uuid[])", [[productA, productB]]);
      await pool.query("DELETE FROM users WHERE id = ANY($1::uuid[])", [[customerA, customerB]]);
    }
  });
});
