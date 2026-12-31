# Digital product private delivery implementation

## Current baseline

The digital-product schema and download authorization policy are present:

- `digital_products`, immutable `digital_product_versions`, `digital_orders`,
  `digital_payment_events`, `digital_download_entitlements`, and
  `digital_download_events` are defined in migration 0013.
- `decideDigitalProductDownload` rejects missing, non-owner, unpaid, revoked,
  unpublished, unverified/unclean, non-current-version, and over-limit downloads.
- The policy deliberately returns a private object key only to trusted server
  code. It must never be serialized to a browser or converted into a public URL.

This is a data/policy foundation, not a live checkout or download implementation.
The production migration has not been run as part of this work.

## MVP architecture (provider-neutral)

Keep product files in a private object store. The application database stores
only the opaque object key and verified file metadata. Browser clients must not
receive storage credentials, object keys, bucket names, or permanent object URLs.

The API should depend on a narrow private-storage contract:

- `putPrivateObject`: accept a server-generated key and validated file stream;
  enforce the configured maximum size and content type; return byte count and
  SHA-256 digest.
- `headPrivateObject`: verify that the stored object exists and that its size
  and content type match the uploaded version metadata.
- `openPrivateObject`: return a readable stream for a server-authorized object.
- `deletePrivateObject`: delete only an object selected by trusted server code.

Do not reuse the current image-only media adapter for digital packages: its
content types, size limit, and image validation are intentionally different.
A separate adapter should share the same provider-neutral design principle.

## Upload and publication lifecycle

1. An authenticated, authorized owner creates a draft digital product.
2. The API generates the object key; the client cannot choose or overwrite it.
3. The package is uploaded to private storage using a short-lived, narrowly
   scoped upload authorization, or streamed through the API if that is safer
   for the selected provider.
4. The API verifies size, content type, and SHA-256 from the stored bytes.
5. The version remains unavailable while malware scanning is pending. Only a
   clean, verified version can become the current published version.
6. Versions are immutable. Replacing a package creates a new version and never
   changes the bytes associated with an existing version.

Do not publish or sell a package while scanning is pending, blocked, or
unavailable. If malware scanning is not configured, fail closed rather than
silently marking uploads clean.

## Payment and entitlement lifecycle

1. Create a pending order using the server-side product price and currency.
2. Do not trust a client-supplied amount, currency, product version, or payment
   status.
3. Verify the payment provider webhook signature before processing the event.
4. Match provider reference, order, amount, currency, and expected state.
5. Deduplicate by provider plus provider event ID. Replayed events must not
   create duplicate entitlements or mutate an already-finalized order.
6. Grant an entitlement only after verified successful payment.
7. Refunds, disputes, and administrative revocations must revoke or suspend
   download access according to an explicit policy.

No payment provider is selected in this MVP document. Do not add a paid provider
dependency or create a merchant account until the owner approves the provider
and its fees.

## Protected download lifecycle

For every download request:

1. Authenticate the customer.
2. Load the entitlement using both entitlement ID and authenticated customer ID.
3. Load and verify the linked order, product, and exact purchased version.
4. Apply `decideDigitalProductDownload`; fail closed for every denial reason.
5. Atomically reserve/increment the download count under a database transaction
   so concurrent requests cannot exceed the configured limit.
6. Write an audit event for allowed, denied, and failed attempts.
7. Stream bytes from private storage through the API with safe
   `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`,
   and private/no-store cache headers.
8. Never expose an object key, bucket URL, provider credential, or permanent
   public download link.

If a short-lived signed URL is ever used instead of API streaming, it must be
generated only after authorization, expire quickly, be restricted to GET, and
must not be persisted or logged. API streaming is preferred for the first MVP
because it keeps the storage location private.

## Required tests before release

- Anonymous, non-owner, unpaid, revoked, refunded/disputed, unpublished,
  blocked/pending scan, unverified, stale-version, and over-limit requests deny.
- Correct owner with paid order and clean current version can download.
- Concurrent requests cannot exceed the download limit.
- Replayed webhook event cannot duplicate payment processing or entitlement.
- Invalid webhook signature, amount mismatch, currency mismatch, and order
  reference mismatch cannot grant access.
- Storage failure and partial stream failure are audited and do not expose
  internal object metadata.
- Browser/API responses never contain object keys or storage URLs.

## Deployment and release gates

- Keep all work on a feature branch and open a reviewable pull request.
- Run unit, integration, typecheck, and build checks in CI.
- Configure private storage and secrets only after provider selection and owner
  approval; never commit credentials.
- Run migration 0013 in production only after a separate explicit approval and
  a verified backup/rollback plan.
- Do not merge to `main` or deploy production without explicit owner approval.
