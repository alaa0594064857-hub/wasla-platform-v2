CREATE TABLE digital_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug varchar(180) NOT NULL UNIQUE,
  title_ar varchar(255) NOT NULL,
  title_en varchar(255) NOT NULL,
  description_ar text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  price_minor bigint NOT NULL CHECK (price_minor >= 0),
  currency varchar(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  publication_status varchar(20) NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  current_version_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE digital_product_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES digital_products(id) ON DELETE RESTRICT,
  version_number integer NOT NULL CHECK (version_number > 0),
  object_key text NOT NULL UNIQUE,
  original_filename varchar(255) NOT NULL,
  content_type varchar(127) NOT NULL CHECK (
    content_type IN (
      'application/zip',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
  ),
  byte_size bigint NOT NULL CHECK (byte_size > 0),
  sha256_hex varchar(64) NOT NULL CHECK (sha256_hex ~ '^[a-f0-9]{64}$'),
  scan_status varchar(20) NOT NULL DEFAULT 'pending'
    CHECK (scan_status IN ('pending', 'clean', 'blocked', 'unavailable')),
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz,
  UNIQUE (product_id, version_number)
);

CREATE UNIQUE INDEX digital_product_versions_id_product_unique
  ON digital_product_versions(id, product_id);

ALTER TABLE digital_products
  ADD CONSTRAINT digital_products_current_version_fk
  FOREIGN KEY (current_version_id, id)
  REFERENCES digital_product_versions(id, product_id)
  DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE digital_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  product_id uuid NOT NULL REFERENCES digital_products(id) ON DELETE RESTRICT,
  product_version_id uuid NOT NULL REFERENCES digital_product_versions(id) ON DELETE RESTRICT,
  amount_minor bigint NOT NULL CHECK (amount_minor >= 0),
  currency varchar(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status varchar(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'awaiting_payment', 'paid', 'failed', 'cancelled', 'refunded', 'disputed')),
  provider varchar(80),
  provider_order_reference varchar(255),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT digital_orders_product_version_product_fk
    FOREIGN KEY (product_version_id, product_id)
    REFERENCES digital_product_versions(id, product_id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX digital_orders_entitlement_identity_unique
  ON digital_orders(id, customer_user_id, product_id, product_version_id);
CREATE UNIQUE INDEX digital_orders_provider_reference_unique
  ON digital_orders(provider, provider_order_reference)
  WHERE provider IS NOT NULL AND provider_order_reference IS NOT NULL;
CREATE INDEX digital_orders_customer_created_idx
  ON digital_orders(customer_user_id, created_at DESC);

CREATE TABLE digital_payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider varchar(80) NOT NULL,
  provider_event_id varchar(255) NOT NULL,
  order_id uuid REFERENCES digital_orders(id) ON DELETE RESTRICT,
  event_type varchar(120) NOT NULL,
  amount_minor bigint CHECK (amount_minor IS NULL OR amount_minor >= 0),
  currency varchar(3) CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
  signature_verified boolean NOT NULL DEFAULT false,
  processing_status varchar(20) NOT NULL DEFAULT 'received'
    CHECK (processing_status IN ('received', 'processed', 'ignored', 'failed')),
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (provider, provider_event_id)
);

CREATE INDEX digital_payment_events_order_idx ON digital_payment_events(order_id);

CREATE TABLE digital_download_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES digital_orders(id) ON DELETE RESTRICT,
  customer_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  product_id uuid NOT NULL REFERENCES digital_products(id) ON DELETE RESTRICT,
  product_version_id uuid NOT NULL REFERENCES digital_product_versions(id) ON DELETE RESTRICT,
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoke_reason varchar(255),
  download_limit integer CHECK (download_limit IS NULL OR download_limit > 0),
  download_count integer NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT digital_download_entitlements_order_identity_fk
    FOREIGN KEY (order_id, customer_user_id, product_id, product_version_id)
    REFERENCES digital_orders(id, customer_user_id, product_id, product_version_id)
    ON DELETE RESTRICT
);

CREATE INDEX digital_download_entitlements_customer_idx
  ON digital_download_entitlements(customer_user_id, granted_at DESC);

CREATE TABLE digital_download_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entitlement_id uuid NOT NULL REFERENCES digital_download_entitlements(id) ON DELETE RESTRICT,
  customer_user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  outcome varchar(20) NOT NULL CHECK (outcome IN ('allowed', 'denied', 'failed')),
  reason_code varchar(80),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX digital_download_events_entitlement_created_idx
  ON digital_download_events(entitlement_id, created_at DESC);
