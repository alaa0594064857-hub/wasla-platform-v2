# WASLA Digital Product Delivery — Secure Implementation Specification

Status: design specification only; not a production feature or payment approval.
Date: 2026-12-27

## Purpose

Prepare WASLA to sell its own digital products, beginning with the WASLA Smart Merchant Toolkit, without exposing paid files publicly or treating an unverified checkout redirect as proof of payment.

This document covers products owned and sold by WASLA. It does not authorize member-store digital downloads, third-party seller settlements, split payments, escrow, or payouts.

## Verified starting point

- The current API media helper is image-specific: JPEG, PNG and WebP, with image dimension and byte-size validation. Its adapter contract is not a digital-file delivery system.
- No dedicated digital-product entitlement, secure download endpoint, private file object lifecycle, or verified payment webhook was found in the reviewed `main` code.
- Subscription billing is explicitly disabled (`billingEnabled: false`); hosted checkout, signed provider webhook processing and automated reconciliation are not verified.
- Cloudflare R2 was not provisioned in the last recorded infrastructure checkpoint. Enabling R2, creating a bucket, or issuing storage credentials requires an explicit owner decision.
- The toolkit files exist as a local ZIP, XLSX and DOCX deliverable. They are not published in the repository or exposed through the public site.

## Required domain model

Keep the digital-product domain separate from subscriptions and physical official-store orders.

1. **Digital product** — WASLA-owned product ID, localized title/description, publication state, currency/price, current immutable version, and disclosure/refund policy reference.
2. **Digital product version** — private object key, original filename, MIME type, byte size, SHA-256 checksum, version number, upload/verification timestamps, and malware-scan state where scanning is available.
3. **Digital order** — customer ID, product/version snapshot, server-calculated amount and currency, provider reference, and lifecycle state.
4. **Payment event** — provider, unique provider event ID, order reference, amount/currency, verified event type, received/processed timestamps, and immutable audit metadata.
5. **Download entitlement** — customer, paid order, exact product version, grant/revocation timestamps, download limits/policy, and audit history.
6. **Download event** — entitlement, customer, timestamp, outcome, IP/security metadata minimized under the approved privacy policy, and abuse/rate-limit result.

Use database foreign keys, unique provider-event IDs, unique order references, and transactional state transitions. Never trust product price, customer ID, payment status, object key, or entitlement identity supplied by the browser.

## Private file storage

- Use a private object-storage bucket only; public bucket access and public object URLs are prohibited.
- Prefer the existing Cloudflare account's R2 only after the owner enables the product and approves the bucket/credential setup. Do not create paid infrastructure or alter account settings without approval.
- Keep storage credentials only in the deployment secret manager, never in source control, database rows, client bundles, or logs.
- Generate object keys on the server. Never accept an arbitrary client-provided storage key.
- Upload through a short-lived, content-length-limited signed upload, then verify the stored object's size, declared type, checksum and allowed file policy before marking a version ready.
- Preserve immutable versions. Replacing a toolkit must create a new version; never silently change the file a paid customer purchased.
- Allow only approved formats needed by the product (initially ZIP, XLSX and DOCX). Enforce strict size limits and safe download content-disposition headers. Do not execute or render uploaded files on the server.
- Do not use the image-only media helper or the public product-image URL field for customer download files.

## Payment and entitlement rules

- A checkout session must be created server-side for an authenticated customer and a currently published WASLA-owned digital product. The server loads price/currency from the database.
- A browser redirect, screenshot, client-side success flag, customer message or uploaded receipt is never payment proof.
- Grant a download entitlement only after a provider webhook has been cryptographically verified against the raw request body and the event matches the expected merchant account, order reference, amount, currency and final paid status.
- Process provider events idempotently using a unique event ID. Duplicate, replayed, delayed, out-of-order, refunded or disputed events must not grant duplicate access or silently reactivate revoked access.
- Persist an auditable event history. Refund, chargeback and dispute policy must explicitly define whether access is revoked, retained, or manually reviewed.
- Do not enable live checkout until the payment provider has approved WASLA's actual legal entity, product category, website, country and payout destination. Do not infer eligibility from an IBAN or from a provider supporting Türkiye generally.
- Ruul must not be used as the checkout provider for this product: its freelancer invoicing workflow is not a general digital-product storefront.
- Subscription billing and third-party member-store payments remain separate systems.

## Download authorization

- Require an authenticated session and verify that the requesting user owns an active entitlement for the exact product/version.
- Deny access by default. Check order/payment state and entitlement revocation on every download request.
- Prefer an authenticated download proxy if practical. If short-lived signed GET URLs are used, issue them only after authorization, with a very short expiry and no public listing; treat them as bearer links while valid.
- Apply per-entitlement rate limits and configurable download limits only after the policy is disclosed to the buyer. Record successful and denied attempts.
- Return safe attachment headers, prevent content sniffing, and avoid leaking object keys or storage-provider details.
- Test cross-account access, expired sessions, expired URLs, revoked/refunded entitlements, repeated webhook delivery, guessed IDs, and concurrent downloads.

## Arabic/English buyer journey

1. Product detail page clearly identifies WASLA as seller, file formats, included files, version, compatibility, language, price/currency, delivery method, support and refund terms.
2. Checkout summary repeats the exact product/version and final amount before the customer confirms.
3. The success page says payment is being verified until the signed webhook is processed; it must not claim paid or expose a download link early.
4. After verification, the buyer sees the purchased item in a secure library and receives a transactional notification.
5. Download page shows the purchased version, checksum, last download activity and support route.
6. Refund/dispute handling is explicit and reflected in entitlement state.

## Delivery milestones and release gates

### Milestone A — owner-approved infrastructure
- Owner enables R2 and approves a private bucket, least-privilege token, region/settings and budget.
- Configure secrets in Render; verify private access and signed upload/download behavior in a non-production test bucket.

### Milestone B — code and automated tests
- Implement digital-product/version/order/entitlement/event tables and migrations.
- Implement private upload, verification, product administration, provider-neutral payment adapter, signed webhook endpoint and secure download authorization.
- Add positive and negative API tests, idempotency tests, file-policy tests and cross-account authorization tests.
- Keep checkout disabled by default and do not expose a public download route.

### Milestone C — provider and end-to-end verification
- Obtain written/portal approval from a provider for WASLA's exact digital product and merchant setup.
- Configure test credentials and webhook signing secret through the secret manager.
- Complete buyer checkout, webhook verification, entitlement grant, download, duplicate webhook, refund and revoked-access tests with two separate accounts.
- Reconcile provider dashboard events against WASLA's order/payment ledger.

### Milestone D — explicit launch approval
- Complete jurisdiction-specific legal, tax, consumer, privacy, refund and support disclosures.
- Owner reviews the full test evidence and explicitly approves live enablement.
- Only then enable the production product listing and checkout.

## Current decision

**Not ready for paid sale or automated delivery.** The product files are prepared, but private storage, payment verification, entitlement enforcement and end-to-end purchase/download testing are not implemented or verified. Do not publish the ZIP as a public URL, enable checkout, create a live bucket, or deploy any payment/delivery code based only on this specification.
