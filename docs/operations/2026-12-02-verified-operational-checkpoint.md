# WASLA V2 — Verified operational checkpoint (2026-12-02)

This checkpoint records the exact repository, Render and owner-export evidence reviewed on 2026-12-02. It is an operational snapshot, **not** a commercial launch certification. Older checkpoint statements must not override newer evidence below.

## Repository and deployments

- Repository: `alaa0594064857-hub/wasla-platform-v2`, branch `main`.
- Latest verified merged commit: `9af0780158b8fad6e21dc915a3f31b164348507c` (PR #277, mandatory owner source-audit gate for AI research approvals).
- GitHub's WASLA CI for PR #277 completed successfully. Its checks covered migrations, API tests/typecheck/build, web build, mobile typecheck and Expo configuration.
- Render's primary API and web deployments for this commit were reported `live`; both services are configured for automatic deployment from `main`.
- The scheduled AI worker `wasla-ai-scheduler` remains configured for every 15 minutes. The latest log entries available during this review were from 2026-12-01 21:45 UTC and show a successful cron run with `paused: false`, `seeded: 0`, and `processed: 0`. This confirms that the scheduler process ran, but does not demonstrate that a new specialist task was processed on that run. Do not describe the AI team as continuously completing work merely because the cron is scheduled.

## AI research review and approval

- The owner-only export supplied on 2026-12-01 contained nine saved first-week research results. They were marked `needs_owner_review`; the export itself explicitly states that legacy results require source audit and are not approved or published.
- PR #277 adds a server-side approval gate. Approval requires all five audit confirmations (`sourcesChecked`, `claimsSupported`, `datesChecked`, `scopeChecked`, `unknownsMarked`) and at least one HTTPS source URL. If the requirements are absent, the API returns HTTP 422 with `RESEARCH_AUDIT_REQUIRED` before changing the task status.
- Rejection remains available without an audit checklist. Approval records the checklist, submitted URLs and timestamp in the owner event metadata.
- This gate records owner confirmations and HTTPS URLs; it does **not** automatically verify the source contents or prove that every claim is true. A human must open and assess the sources before confirming the checklist.
- The nine legacy results must remain unapproved/unpublished until individually audited. Do not silently rewrite historical results or treat the source-audit gate as an automatic source verifier.

## Render database and service boundaries

- Render Postgres `wasla-db` is reported `available` and `not_suspended`, PostgreSQL 18, region Ohio, 1 GB disk, plan identifier `0.1c-256mb`. This is a paid plan (previously agreed at approximately USD 6/month), **not Free**. Older documents describing it as Free or expiring on 2026-12-04 are superseded by this current resource record.
- The database IP allowlist is empty. Read-only external SQL inspection was therefore not available in this review. Do not broaden the allowlist to `0.0.0.0/0` as a workaround.
- Primary API and web services remain on the Free plan. Their public ingress allowance is expected for public web services and is separate from the database allowlist; do not confuse the two.
- The legacy API service still exists with auto-deploy disabled. Do not delete it until dependencies and rollback needs are checked.
- No database plan, allowlist, environment secret, paid provider, DNS record, or production data was changed for this checkpoint.

## E2B QA decision

- Open PR #267 proposes a manually triggered isolated E2B security QA workflow. It requires a GitHub Actions repository secret named `E2B_API_KEY`.
- The owner has explicitly chosen not to add or configure that key. Therefore this workflow is not runnable in the current configuration and must not be merged as though its QA has been executed. Existing E2B credits do not authorize adding a key or consuming credits.

## Remaining release gates

1. Complete hosted, authenticated two-account acceptance tests for buyer and merchant flows, including negative cross-account authorization tests.
2. Verify production email sender status and real external mailbox delivery; DNS records alone are not delivery evidence.
3. Publish truthful public privacy, terms and support information only after the owner confirms legal entity, contact, jurisdiction and actual data practices.
4. Implement and verify durable media storage before treating profile image storage as scalable.
5. Keep subscriptions, payment collection, merchant payouts, refunds and custody of buyer/seller funds disabled until provider, legal, tax and owner approvals are complete.
6. Keep carrier/shipment status and fulfilment claims evidence-based; no carrier integration or guaranteed delivery should be implied without a verified provider.
7. Keep official-store and affiliate product listings unpublished until source rights, product facts, market eligibility, affiliate approval and customer disclosures are verified.

## Operating rule

Prefer deterministic, tested application workflows over AI-generated decisions. AI research and drafts remain advisory, source-backed and owner-reviewed. Never fabricate products, supplier identities, prices, stock, ratings, shipping, affiliate approval or revenue. Do not add paid services, secrets, keys or spend without the owner's explicit approval.
