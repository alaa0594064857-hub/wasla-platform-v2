
import { sql } from "drizzle-orm";

import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const userStatusEnum = pgEnum("user_status", [
  "pending_verification",
  "active",
  "suspended",
  "deactivated",
]);

export const accountTypeEnum = pgEnum("account_type", [
  "individual",
  "company",
  "supplier",
  "manufacturer",
  "trader",
  "brand",
]);

export const accountStatusEnum = pgEnum("account_status", [
  "pending_verification",
  "active",
  "suspended",
  "deactivated",
]);

export const recordStatusEnum = pgEnum("record_status", [
  "active",
  "suspended",
  "deactivated",
]);

export const membershipStatusEnum = pgEnum("membership_status", [
  "invited",
  "active",
  "suspended",
  "revoked",
]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "unverified",
  "pending",
  "verified",
  "rejected",
]);

export const roleScopeEnum = pgEnum("role_scope", [
  "personal",
  "platform",
  "account",
  "store",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 160 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    image: text("image"),
    status: userStatusEnum("status")
      .default("pending_verification")
      .notNull(),
    preferredLocale: varchar("preferred_locale", { length: 5 })
      .default("ar")
      .notNull(),
    registrationType: varchar("registration_type", { length: 32 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
  ],
);

export const authIdentities = pgTable(
  "auth_identities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 80 }).notNull(),
    providerSubject: varchar("provider_subject", { length: 255 }).notNull(),
    email: varchar("email", { length: 320 }),
    emailVerifiedAt: timestamp("email_verified_at", {
      withTimezone: true,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("auth_identities_provider_subject_unique").on(
      table.provider,
      table.providerSubject,
    ),
    index("auth_identities_user_id_idx").on(table.userId),
    index("auth_identities_email_idx").on(table.email),
  ],
);

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: varchar("token", { length: 255 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipAddress: varchar("ip_address", { length: 255 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("auth_sessions_token_unique").on(table.token),
    index("auth_sessions_user_id_idx").on(table.userId),
  ],
);

export const authAccounts = pgTable(
  "auth_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: varchar("account_id", { length: 255 }).notNull(),
    providerId: varchar("provider_id", { length: 100 }).notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("auth_accounts_user_id_idx").on(table.userId),
    uniqueIndex("auth_accounts_provider_account_unique").on(
      table.providerId,
      table.accountId,
    ),
  ],
);

export const authVerifications = pgTable(
  "auth_verifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    identifier: varchar("identifier", { length: 255 }).notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("auth_verifications_identifier_idx").on(table.identifier),
  ],
);

export const profiles = pgTable("profiles", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  displayName: varchar("display_name", { length: 160 }).notNull(),
  avatarReference: text("avatar_reference"),
  bio: text("bio"),
  website: text("website"),
  socialLinks: jsonb("social_links").$type<Record<string, string>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountType: accountTypeEnum("account_type").notNull(),
    legalName: varchar("legal_name", { length: 255 }).notNull(),
    displayName: varchar("display_name", { length: 255 }).notNull(),
    status: accountStatusEnum("status")
      .default("pending_verification")
      .notNull(),
    countryCode: varchar("country_code", { length: 2 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("accounts_status_idx").on(table.status),
    index("accounts_type_idx").on(table.accountType),
  ],
);

export const businessProfiles = pgTable("business_profiles", {
  accountId: uuid("account_id")
    .primaryKey()
    .references(() => accounts.id, { onDelete: "cascade" }),
  description: text("description"),
  website: text("website"),
  logoReference: text("logo_reference"),
  contactInformation: jsonb("contact_information").$type<
    Record<string, unknown>
  >(),
  verificationStatus: verificationStatusEnum("verification_status")
    .default("unverified")
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
});

export const roles = pgTable(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 80 }).notNull(),
    scopeType: roleScopeEnum("scope_type").notNull(),
    description: text("description"),
    isSystemRole: boolean("is_system_role").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("roles_scope_name_unique").on(table.scopeType, table.name),
    uniqueIndex("roles_id_scope_unique").on(table.id, table.scopeType),
  ],
);

export const permissions = pgTable(
  "permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    permissionKey: varchar("permission_key", { length: 120 })
      .notNull()
      .unique(),
    description: text("description"),
    scopeType: roleScopeEnum("scope_type").notNull(),
  },
  (table) => [
    index("permissions_scope_idx").on(table.scopeType),
    uniqueIndex("permissions_id_scope_unique").on(
      table.id,
      table.scopeType,
    ),
  ],
);

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: uuid("role_id").notNull(),
    permissionId: uuid("permission_id").notNull(),
    scopeType: roleScopeEnum("scope_type").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.roleId, table.permissionId],
    }),
    foreignKey({
      name: "role_permissions_role_scope_fk",
      columns: [table.roleId, table.scopeType],
      foreignColumns: [roles.id, roles.scopeType],
    }).onDelete("cascade"),
    foreignKey({
      name: "role_permissions_permission_scope_fk",
      columns: [table.permissionId, table.scopeType],
      foreignColumns: [permissions.id, permissions.scopeType],
    }).onDelete("cascade"),
  ],
);

export const accountMembers = pgTable(
  "account_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id").notNull(),
    roleScope: roleScopeEnum("role_scope").default("account").notNull(),
    status: membershipStatusEnum("status").default("invited").notNull(),
    invitedBy: uuid("invited_by").references(() => users.id, {
      onDelete: "set null",
    }),
    joinedAt: timestamp("joined_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("account_members_user_account_unique").on(
      table.userId,
      table.accountId,
    ),
    index("account_members_account_idx").on(table.accountId),
    foreignKey({
      name: "account_members_role_scope_fk",
      columns: [table.roleId, table.roleScope],
      foreignColumns: [roles.id, roles.scopeType],
    }).onDelete("restrict"),
    check(
      "account_members_role_scope_check",
      sql`${table.roleScope} = 'account'`,
    ),
  ],
);

export const stores = pgTable(
  "stores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 255 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull().unique(),
    status: recordStatusEnum("status").default("active").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("stores_account_id_idx").on(table.accountId),
    index("stores_status_idx").on(table.status),
  ],
);

export const storeMembers = pgTable(
  "store_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    storeId: uuid("store_id")
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id").notNull(),
    roleScope: roleScopeEnum("role_scope").default("store").notNull(),
    status: membershipStatusEnum("status").default("invited").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("store_members_user_store_unique").on(
      table.userId,
      table.storeId,
    ),
    index("store_members_store_idx").on(table.storeId),
    foreignKey({
      name: "store_members_role_scope_fk",
      columns: [table.roleId, table.roleScope],
      foreignColumns: [roles.id, roles.scopeType],
    }).onDelete("restrict"),
    check(
      "store_members_role_scope_check",
      sql`${table.roleScope} = 'store'`,
    ),
  ],
);

export const platformRoleAssignments = pgTable(
  "platform_role_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id").notNull(),
    roleScope: roleScopeEnum("role_scope").default("platform").notNull(),
    status: membershipStatusEnum("status").default("active").notNull(),
    assignedBy: uuid("assigned_by").references(() => users.id, {
      onDelete: "set null",
    }),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("platform_role_user_role_unique").on(
      table.userId,
      table.roleId,
    ),
    index("platform_role_user_idx").on(table.userId),
    foreignKey({
      name: "platform_role_scope_fk",
      columns: [table.roleId, table.roleScope],
      foreignColumns: [roles.id, roles.scopeType],
    }).onDelete("restrict"),
    check(
      "platform_role_scope_check",
      sql`${table.roleScope} = 'platform'`,
    ),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: varchar("action", { length: 120 }).notNull(),
    resourceType: varchar("resource_type", { length: 100 }).notNull(),
    resourceId: uuid("resource_id"),
    accountId: uuid("account_id").references(() => accounts.id, {
      onDelete: "set null",
    }),
    storeId: uuid("store_id").references(() => stores.id, {
      onDelete: "set null",
    }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("audit_logs_actor_idx").on(table.actorUserId),
    index("audit_logs_account_idx").on(table.accountId),
    index("audit_logs_store_idx").on(table.storeId),
    index("audit_logs_created_at_idx").on(table.createdAt),
  ],
);


// WASLA-owned digital products. These tables are separate from subscriptions
// and physical-store orders; payment confirmation must be verified server-side.
export const digitalProducts = pgTable(
  "digital_products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 180 }).notNull().unique(),
    titleAr: varchar("title_ar", { length: 255 }).notNull(),
    titleEn: varchar("title_en", { length: 255 }).notNull(),
    descriptionAr: text("description_ar").notNull().default(""),
    descriptionEn: text("description_en").notNull().default(""),
    priceMinor: bigint("price_minor", { mode: "number" }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    publicationStatus: varchar("publication_status", { length: 20 }).notNull().default("draft"),
    currentVersionId: uuid("current_version_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
);

export const digitalProductVersions = pgTable(
  "digital_product_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id").notNull().references(() => digitalProducts.id, { onDelete: "restrict" }),
    versionNumber: integer("version_number").notNull(),
    objectKey: text("object_key").notNull().unique(),
    originalFilename: varchar("original_filename", { length: 255 }).notNull(),
    contentType: varchar("content_type", { length: 127 }).notNull(),
    byteSize: bigint("byte_size", { mode: "number" }).notNull(),
    sha256Hex: varchar("sha256_hex", { length: 64 }).notNull(),
    scanStatus: varchar("scan_status", { length: 20 }).notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("digital_product_versions_id_product_unique").on(table.id, table.productId),
  ],
);

export const digitalOrders = pgTable(
  "digital_orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerUserId: uuid("customer_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    productId: uuid("product_id").notNull().references(() => digitalProducts.id, { onDelete: "restrict" }),
    productVersionId: uuid("product_version_id").notNull().references(() => digitalProductVersions.id, { onDelete: "restrict" }),
    amountMinor: bigint("amount_minor", { mode: "number" }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull(),
    status: varchar("status", { length: 24 }).notNull().default("pending"),
    provider: varchar("provider", { length: 80 }),
    providerOrderReference: varchar("provider_order_reference", { length: 255 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("digital_orders_entitlement_identity_unique").on(
      table.id, table.customerUserId, table.productId, table.productVersionId,
    ),
    foreignKey({
      name: "digital_orders_product_version_product_fk",
      columns: [table.productVersionId, table.productId],
      foreignColumns: [digitalProductVersions.id, digitalProductVersions.productId],
    }).onDelete("restrict"),
  ],
);

export const digitalPaymentEvents = pgTable(
  "digital_payment_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: varchar("provider", { length: 80 }).notNull(),
    providerEventId: varchar("provider_event_id", { length: 255 }).notNull(),
    orderId: uuid("order_id").references(() => digitalOrders.id, { onDelete: "restrict" }),
    eventType: varchar("event_type", { length: 120 }).notNull(),
    amountMinor: bigint("amount_minor", { mode: "number" }),
    currency: varchar("currency", { length: 3 }),
    signatureVerified: boolean("signature_verified").notNull().default(false),
    processingStatus: varchar("processing_status", { length: 20 }).notNull().default("received"),
    receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  },
);

export const digitalDownloadEntitlements = pgTable(
  "digital_download_entitlements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id").notNull().unique().references(() => digitalOrders.id, { onDelete: "restrict" }),
    customerUserId: uuid("customer_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    productId: uuid("product_id").notNull().references(() => digitalProducts.id, { onDelete: "restrict" }),
    productVersionId: uuid("product_version_id").notNull().references(() => digitalProductVersions.id, { onDelete: "restrict" }),
    grantedAt: timestamp("granted_at", { withTimezone: true }).defaultNow().notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    revokeReason: varchar("revoke_reason", { length: 255 }),
    downloadLimit: integer("download_limit"),
    downloadCount: integer("download_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    foreignKey({
      name: "digital_download_entitlements_order_identity_fk",
      columns: [table.orderId, table.customerUserId, table.productId, table.productVersionId],
      foreignColumns: [digitalOrders.id, digitalOrders.customerUserId, digitalOrders.productId, digitalOrders.productVersionId],
    }).onDelete("restrict"),
  ],
);

export const digitalDownloadEvents = pgTable(
  "digital_download_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entitlementId: uuid("entitlement_id").notNull().references(() => digitalDownloadEntitlements.id, { onDelete: "restrict" }),
    customerUserId: uuid("customer_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    outcome: varchar("outcome", { length: 20 }).notNull(),
    reasonCode: varchar("reason_code", { length: 80 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
);
