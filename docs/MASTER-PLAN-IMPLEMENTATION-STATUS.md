# WASLA V2 — Verified operational checkpoint (2026-11-29)

This dated checkpoint records the latest read-only production and repository evidence available on 2026-11-29. It supersedes older deployment and infrastructure observations below where dates conflict. It is **not** a commercial launch certification.

## Current verified state

- Repository `main` is at `e452ff6372a80dbb009758b852376aae268e6422` after PRs #232 and #233. PR #233's full WASLA CI run `46263221991` passed on head `22bbaa1a9e9f8e684753188aeb6b67f6b3b86c01`; it aligns merchant product publication across web and mobile. The API/web builds, TypeScript checks, migrations in CI, mobile typecheck and Expo config validation passed.
- The active Render API and web services are both on the Free plan in Ohio. After PR #233, API deploy `dep-dc61prq9lscs73fv2f3g` is confirmed `live` on `e452ff6`; web deploy `dep-dc61pri9lscs73fv2f10` is also confirmed `live` on the same commit. The web build completed, all 60 static pages generated, Next.js reported ready, and Render logged `Your service is live`. Render Free services can spin down after inactivity; a cold wake can take about a minute. Therefore `live` does not mean always-on production availability.
- A second legacy API service named `wasla-api` still exists on Free with auto-deploy disabled and no retained logs/events in the sampled seven-day window. It has not been deleted; verify no client, environment variable, webhook or old link depends on it before cleanup.
- Render PostgreSQL `wasla-db` is `available` and `not_suspended`, on legacy Basic 256 MB with a 1 GB disk. Its current `ipAllowList` is empty. The external read-only SQL connector is blocked by this list; that does not prove internal API connectivity is blocked or that the whole network posture is secure. Separately, a fresh Render service inventory shows the active API and web services each allow `0.0.0.0/0` ingress (`everywhere`), and the legacy `wasla-api` service has the same broad ingress allowance. These service ingress rules are distinct from the database allowlist and require a deliberate review; do not narrow them until public user traffic and trusted integrations are mapped. The database Free-plan expiry/deletion date previously shown is 2026-12-04; confirm the current Recovery/plan page and choose an owner-approved retention plan before that date.
- Render inventory confirms the `wasla-ai-scheduler` cron job is active on a 15-minute schedule. Recent successful cron runs repeatedly report `seeded: 0` and `processed: 0`, with `waitingForSearchProvider: false`; this indicates the worker runs but no task is being processed in those runs. This is not proof of a broken queue, but no actual specialist task execution has been verified. The queue, owner assignment, provider cooldown and task history remain unverified because production SQL inspection is blocked.
- Cloudflare has a separate `wasla-web-preview` Worker. Read-only API evidence shows version 6 deployed at 100% on 2026-11-28, with the account `workers.dev` subdomain and this script's subdomain/preview URLs enabled. It is separate from the Render production web service; no production route or `wasla.trade` attachment was configured or changed during this review. Browser-level authentication, API proxy and owner-chat acceptance checks remain open.
- The `wasla.trade` DNS zone is active and its root A / `www` CNAME point to the current Render web service. Resend-related DKIM, return-path CNAME and DMARC records are present. This does not prove Resend's domain status is `verified`, the production sender is configured, or a real external mailbox received a message.
- Cloudflare R2 bucket listing returns error 10042 asking to enable R2 in the Dashboard. No bucket, token or paid storage resource was created. Current profile media can fall back to database data URLs; durable object storage is not verified.
- The repository has no dedicated public `/privacy`, `/terms` or `/legal` App Router page at the reviewed paths. Do not invent legal entity, jurisdiction, address, tax, refund, retention or privacy claims. Owner-confirmed facts and jurisdiction-specific review are required before publishing legal terms.
- Sampled API/web request-log queries returned no records, and sampled API application logs did not show a current 5xx event. Empty request-log results are not proof that every user journey works. Hosted authenticated two-account testing remains necessary.
- The weekly on-demand AI activity summary is already present on current `main`; stale PR #136 was closed as superseded because its branch conflicted with current `main`.

## Open acceptance work

1. **#231 — AI scheduler:** verify queue counts by status, owner role/seed keys, provider cooldown/last success, task history and owner-review actions. Do not create duplicate tasks, run production work manually, publish products or consume paid provider usage without authorization.
2. **#199 — PostgreSQL recovery/network:** verify the actual plan/recovery window, backup/snapshot evidence, isolated restore drill, external access review, disk/capacity and a tested runbook. Do not change the allowlist, plan or database without owner approval.
3. **#198 — Production email:** verify Resend's domain status, intended sender configuration, external delivery, reset/resend/expiry flows. DNS records alone are insufficient.
4. **#200 — Media storage:** enable R2 in the Cloudflare Dashboard only after owner approval; then provision a least-privilege bucket/token and verify uploads, access controls, cleanup and migration behavior.
5. **#197 — Member-store journey:** complete a real two-account flow with a genuinely verified business, public store and published in-stock product. Product publication should not require owner pre-approval; business verification remains a separate public-visibility gate.
6. **#196 — Sponsored subscriptions:** implementation and billing activation remain separate. No checkout, pledge-based entitlement, payment integration or payout should be enabled without explicit owner approval and verified legal/billing details.

## Owner decisions / blockers

- Render Free availability and the PostgreSQL expiry are material launch risks. Any plan upgrade or billing change requires the owner's explicit decision.
- The legacy API may be redundant, but deletion is deferred until dependencies are confirmed.
- R2 activation, production email verification, public legal disclosures, real business verification, provider usage and restore testing require owner access, evidence or approval.
- No production data, account, DNS, secret, billing plan, paid provider, or database setting was changed for this checkpoint.

---

# WASLA V2 — Master Plan Implementation Status

Last reviewed: 2026-11-21
Repository: `alaa0594064857-hub/wasla-platform-v2` (`main`)

## Latest verified checkpoint — 2026-11-21

This checkpoint supersedes older deployment and database observations below where dates conflict. It records verified state only; it is not a launch-readiness certification.

- The latest confirmed production deployment observed on 2026-11-20 was commit `2279888d8589ca7e84140a6c7cce00f35376e519`; Render reported the API and web services live. A successful deploy does not establish end-to-end correctness.
- The Render PostgreSQL service `wasla-db` remains on the Free plan, with a scheduled expiry/deletion date of 2026-12-04 unless the owner changes the plan. No upgrade or paid resource change is authorized by this checkpoint.
- The latest read-only production data review found one member store, zero member-store products, zero official-store products, zero trade opportunities, zero brokerage agreements, zero product inquiries, zero member-store orders, zero official-store orders, zero messages and zero affiliate clicks. The only business account remained `pending_verification`; the one store record was active. These counts are point-in-time observations, not live guarantees.
- The affiliate program record for Amazon/Türkiye was `pending_approval`; its five affiliate items were drafts. No affiliate approval, live outbound earning link, sale or payout was verified.
- The AI task scheduler cron was present and scheduled, but recent logs showed runs with `processed: 0` and intermittent connection timeouts. Do not treat the scheduled job as proof that specialist tasks are executing successfully.
- PR #179 contains owner approve/reject controls for AI task results, status-count corrections, stale-error display cleanup and bounded retry improvements. Its CI run #44910865460 passed all listed checks, but PR #179 remained a draft and was not merged or deployed. Do not merge without owner approval.
- PR #176's member-store delivery/pickup workflow is merged and was included in the 2026-11-20 deployment. It records a fulfilment snapshot and does not collect payment, reserve inventory or integrate a carrier.
- Public product and store catalogues expose only active stores and published, in-stock products. The production catalogue had no products at the time of the review, so a functioning page does not yet mean customers can buy products.
- Public `/terms` and `/privacy` pages were not found at the expected App Router paths during this review. Do not publish invented legal terms or privacy promises; these require the owner's legal entity/contact details, actual data practices and jurisdiction-specific review.
- The authenticated support centre exists at `/support`; it redirects unauthenticated visitors to sign-in. A public support/contact entry point and public legal disclosures remain to be designed and reviewed.
- No production payment gateway, merchant payout flow, carrier integration, refund processing, verified email sender/domain, scalable media object storage, or native Android/iOS store release was verified.

### Immediate no-cost work priorities

1. Keep PR #179 separate until the owner reviews and explicitly authorizes merging.
2. Complete hosted two-account acceptance tests for registration, account verification, shop ownership, product publication, order request, messaging and cross-account privacy before advertising these workflows as operational.
3. Prepare truthful, owner-reviewed legal/privacy/support content before public commercial launch; do not invent company identity, address, tax details, retention periods or refund terms.
4. Keep affiliate items unpublished until the program approves the publisher and the platform can legally receive and invoice payouts in the owner's tax jurisdiction.
5. Resolve the Free database expiry before 2026-12-04; any paid upgrade requires the owner's explicit decision.

---


Last reviewed: 2026-11-10
Repository: `alaa0594064857-hub/wasla-platform-v2` (`main`)

This is an evidence-based implementation tracker, not a claim that the platform is commercially launch-ready. A feature is marked **Implemented** only where code exists and/or its production deployment or database state was verified. A live deployment does not by itself prove a complete end-to-end user journey.

## Product principles — approved

- Bilingual Arabic and English, with RTL/LTR support.
- Global commerce platform, serving individual sellers, traders, businesses, suppliers, factories, and brands.
- No central WASLA inventory.
- Member merchants own their products, customer payments, fulfilment, and shipping.
- WASLA does not take member sales commissions, hold merchant funds, split payments, or pay out merchants.
- WASLA revenue is separate: membership subscriptions and sales from the official WASLA Store.
- Official WASLA Store is separate from member-owned stores and is intended to be managed by an AI operations manager under the human platform owner's authority.
- The official-store catalogue may unify verified equivalent products from multiple external sources into one WASLA listing, while preserving separate supplier offers, variants, source provenance, image rights, costs and fulfilment records.
- Private member messages are not automatically visible to platform administrators or the official-store AI.

## Official-store customer experience and sourcing — approved principles

- Customers see WASLA as the store and their direct point of contact. Supplier marketplace names, supplier identities, supplier product URLs, sourcing notes, supplier purchase references, supplier costs and internal fulfilment communications are private operational data and must never appear in public product APIs, customer pages, receipts, order tracking or customer support messages.
- Supplier discovery is source-agnostic: local Turkish manufacturers, wholesalers, shops and distributors are eligible, as are verified suppliers in other countries and marketplaces such as Alibaba. Choose by product match, supplier reliability, landed cost, delivery and legal feasibility—not by marketplace brand.
- Suppliers may fulfil orders directly to customers, but the customer-facing experience, order communications and after-sales support remain branded and managed by WASLA.
- A product may only be listed with specifications supported by evidence. Verify supplier identity, exact model/variant/material/size/compatibility and other material attributes, current price and availability, shipping terms and direct-shipping commitment. Sample inspection or an independent inspection is preferred for material/high-risk products.
- Do not silently substitute a different model, material, size, configuration or quality grade. If the exact advertised item is unavailable, pause the offer or obtain the customer's explicit agreement to a clearly described alternative before payment/dispatch.
- Show only confirmed product availability to customers. Do not expose internal states such as awaiting supplier confirmation. Provide legally required seller, shipping, customs, returns and consumer-rights disclosures; brand consistency must never become concealment of legally material information.

## Status by area

| Area | Status | Evidence / remaining work |
|---|---|---|
| Fresh V2 repository and deployment | Implemented | Separate V2 repository; API and web services deploy from `main`. |
| Authentication foundation | Implemented, needs end-to-end retest | Better Auth integration and account flows exist; email delivery is still limited by Resend test-mode/domain verification. |
| Unified user profile | Implemented, needs retest | Profile route and user identity/profile services exist. |
| Business accounts and membership | Implemented foundation | Accounts, business profiles, account members and role/permission tables exist; full workflows need broader testing. |
| Member stores | Implemented foundation | Member store management and store tables exist. |
| Member product catalog | Implemented foundation | Product schema and seller-owned checkout URL exist; real product lifecycle needs testing. |
| Public store and product pages | Implemented foundation | Public catalog API and bilingual public pages exist; no production product records were available during prior review. |
| Member direct messages | Implemented foundation + request hardening merged | Private conversation API and bilingual inbox exist. PR #4 adds malformed/oversized JSON handling and unauthenticated-access regression coverage; current main CI and API quality checks passed. Hosted two-account and cross-account isolation verification remain; current Render deploys are blocked by exhausted pipeline minutes. |
| Product inquiries | Implemented foundation + concurrency hardening merged | Separate inquiry/reply/status API and bilingual seller inbox exist. PR #5 locks the inquiry before replying, rechecks open status in the transaction, and adds concurrency/body-size regression tests; current main CI and API quality checks passed. Hosted two-account verification remains; current Render deploys are blocked by exhausted pipeline minutes. |
| Network/follows | Implemented foundation | Network tables and services exist; broader interaction tests remain. |
| Platform owner console | Implemented, read-only areas | Owner authorization, user directory and live account/store overview exist; many management actions are deliberately not enabled. |
| Platform security/audit | Partial | Owner authorization and audit foundations exist; security review and full audit coverage remain. |
| Subscription billing data model | Implemented foundation, verified in Render DB | Four tables exist: `subscription_plans`, `subscriptions`, `subscription_invoices`, `subscription_payment_events`. All are empty; no plans, subscriptions, invoices, or payment events have been created. |
| Subscription plan administration and manual lifecycle | Partial — plan administration deployed; lifecycle merged, deployment pending | Owner-only plan API and bilingual `/owner/subscriptions` console were previously confirmed live. PR #9 adds owner-only manual subscription assignment/status transitions, an audited event history, HTTPS evidence requirements for paid activation, trial-period validation, and a bilingual `/owner/subscription-lifecycle` page. PR #9 passed API tests, database migrations/constraints, TypeScript checks, API build and Web build before merging to `main` (2026-11-08). No checkout, provider webhook, billing collection or browser-redirect activation is enabled. The current `main` deployment includes the merged lifecycle code; Render API and web are both `Live` on commit `4874b76b1ad67c946cc8ffcb22a870a47460356a` (2026-11-29). This does not enable checkout or prove the owner lifecycle browser journey. |
| Subscription payment provider | Not implemented | Deferred until legal entity, operating jurisdiction, provider eligibility, pricing, tax and settlement requirements are confirmed. No live billing. |
| Sponsored subscriptions | Specification committed; implementation not started | `docs/architecture/sponsored-subscriptions.md` defines sponsor-interest intake, beneficiary consent, owner verification, payment-evidence states, privacy boundaries, audit events, and implementation/acceptance criteria. No sponsor intake, sponsorship records, or payment collection are live. |
| Official WASLA Store | Partial — private sourcing, source registry, import review, offer approval and destination pricing foundations; hosted verification pending | Public catalogue and owner sourcing console `/owner/official-store/sourcing` were previously confirmed deployed. Public catalogue queries exclude supplier identity/contact, source URLs, sourcing notes and supplier costs, and expose only published, active, available/limited products with confirmed direct shipping. Code now includes canonical product identity/matching, separate supplier offers, source-specific price/shipping/availability/quote data, image-rights provenance, and an owner-only data-source registry with permission evidence and approval states. The import adapter accepts authorized Shopify payloads and normalized merchant feeds; PR #38 separates the ingestion adapter from the actual marketplace/source platform and requires an approved owner-scoped registry record when an external marketplace such as Alibaba is named. PR #39 adds a bilingual owner UI to select the original platform and approved registry entry. Imported candidates remain unverified and owner-review-only; images are not copied or published. This is not a live Alibaba API connector, arbitrary-site crawler or automated supplier discovery service. Source-offer CRUD/review, pricing approval, and customer quote flows have code foundations; hosted authenticated owner/customer E2E tests, final deployment, checkout, supplier purchasing, tracking, returns and refunds remain incomplete. No live external marketplace discovery, tax/customs estimator or end-to-end sales workflow is verified. |
| Official-store pricing and approval | Implemented foundation deployed; owner E2E test pending | Owner-only preview is bound to a product and an approved source offer; supplier and shipping costs/currencies are loaded server-side and cannot be overridden by the browser. The server revalidates offer/product linkage, direct shipping, supplier identity/specifications, MOQ=1, quote expiry and destination coverage. Preview records expire after 30 minutes and are single-use for explicit owner approval. Active price approvals are stored per product and destination, with currency precision preserved to six decimal places and an audit event. First publication is blocked until at least one current destination-specific price is approved against a currently valid verified offer. Public catalogue requires a destination country and returns only products with an active approved price for that country; customer requests and order snapshots use that approved price and matching source offer. Owner product list displays active destination prices. Render API/web builds succeeded on earlier commits; final deployment of current changes and authenticated owner/customer E2E verification remain pending. No live FX feed or tax/customs estimator; FX provenance is manually supplied and verified taxes/customs/fees must be entered per destination. |
| Official-store AI operations manager | AI copilot foundation implemented; autonomous operations not implemented | Owner-only bilingual copilot uses Google Gemini through a server-side provider adapter. It receives a limited read-only snapshot of official-store products, supplier offers and order requests, stores an audit record, and supports an owner pause/resume control. Product-draft creation is separately gated. The API requires `GEMINI_API_KEY`; secret configuration and hosted runtime verification remain pending. PR #40 adds regression tests for owner authorization, pause control, missing-key handling, invalid model output, and ensuring AI-generated product drafts are private/unpublished with a zero-value placeholder and no invented supplier/stock/shipping/image/payment facts. PR #40 passed API tests/build and full WASLA CI (migrations, constraints, TypeScript and web build) and is merged to `main`. The copilot cannot crawl marketplaces, discover or verify suppliers independently, contact suppliers, approve prices, publish products, create orders, purchase goods, collect payments or issue refunds. Remaining work: authorized source connectors, supplier evidence verification, robust variant matching, scoped tools, owner approvals and full operational workflow. |
| Official-store customer requests and owner order desk | Partial — request/order desk and final customer quote approval code deployed; hosted E2E pending; no checkout | Authenticated customer request creation and own-request history are implemented; requests require a published product with an active owner-approved price for the exact destination and revalidate the matching supplier offer, MOQ=1, quote expiry and destination coverage. The owner can record evidence-backed supplier availability confirmation/rejection, issue a final customer quote after supplier confirmation, and the customer can explicitly accept or reject it. The final-quote workflow revalidates the original offer and does not trigger payment or supplier purchasing. Payment remains disabled; supplier purchasing, shipping/tracking, returns/refunds and legal/provider prerequisites are not complete. End-to-end owner/customer verification remains required. |
| Orders and order management | Partial foundations; PRs #51–#61 merged, hosted verification pending | PRs #51–#61 are merged into `main` through merge commit `4167fbefd5faf9d84b9230d0edb6a31d47572fdd` (2026-11-10). The merged scope includes shipment-detail entry, buyer receipt confirmation, verified-purchase reviews and moderation, buyer complaints and merchant responses, append-only order events, normalized shipment/evidence records, carrier-webhook security/normalization foundations, returns/exchanges, versioned return-policy snapshots and support escalation, PostgreSQL schema/idempotency integration checks, stock commitment on merchant acceptance, buyer/merchant cancellation with safe inventory restoration, optional return restocking, and item/quantity-specific partial returns. These are code-level workflows, not proof of hosted production behavior. No carrier provider is connected; independent proof-of-delivery, payment capture/refunds, replacement dispatch and hosted buyer/merchant/admin acceptance remain incomplete. |
| Trade/deal management | Partial — deal negotiation, private opportunities, owner review/history, bilateral brokerage agreements and manual commission invoicing foundations implemented; hosted verification pending | `apps/api/src/trade.mts` provides account-scoped deal negotiation. `apps/api/src/trade-opportunities.mts` provides private buyer/supplier submissions, active-account/member authorization, owner review, deterministic indicative matching and review events. PR #33 adds transactional in-app submitter notifications for approval/rejection/closure; PR #34 adds an owner-only bilingual history of the latest 100 final decisions. `apps/api/src/trade-brokerage-agreements.mts` provides owner-prepared terms, party-scoped reads, separate buyer/supplier acceptance or rejection, expiry and event history; PR #35 adds transactional in-app notifications when terms are prepared, one party acts, and both parties activate the agreement. The commission ledger calculates percentage commission snapshots, protects duplicate agreement/trade references, and records audit events. PR #36 adds invoice lifecycle regression tests; PR #37 routes `invoiced`/`paid` state changes exclusively through the dedicated manual invoice workflow and requires a reasoned waiver with no open/paid invoice. Owner pages include `/owner/trade/opportunities`, `/owner/trade/matches`, `/owner/trade/agreements`, and the commission ledger/invoice workspaces; business page `/trade/agreements`. PRs #33–#37 are merged to `main` and their CI/API-quality checks passed. Brokerage activation is acknowledgement only, not legal advice or a guarantee of enforceability. WASLA does not collect trade funds, run escrow or split payments; payment evidence is a manual owner attestation. No live external supplier discovery/verification, supplier outreach, tax-certified invoice delivery, commission payment collection, full dispute workflow or hosted two-account E2E verification is complete. The current `main` commit `4874b76b1ad67c946cc8ffcb22a870a47460356a` is deployed `Live` to both Render API and web services (2026-11-29). This confirms deployment only, not hosted two-account E2E or commercial readiness.
| Notifications | Partial foundation; member-store request events added | Authenticated inbox/read-state workflow exists. PR #20 adds transactional in-app notifications for authorized active store/account order managers when a buyer submits a member-store request, and for the buyer when the merchant accepts or rejects it. External push/email delivery, additional event coverage and hosted unread/read verification remain. |
| Ratings and reviews | Implemented foundation; hosted verification pending | Verified-purchase review submission, one-review-per-order/product eligibility, moderation, edit history, buyer reports/appeals and moderated seller responses are included in the merged order-lifecycle work. Public responses expose published reviews without buyer identity. Hosted buyer/merchant/moderator acceptance, review-report resolution coverage and production deployment remain to be verified. |
| Complaints and disputes | Implemented foundation; hosted verification pending | Member-store order complaint workflow, merchant responses and moderator decisions are merged in PR #52 and included in the order lifecycle work. This is an in-app case workflow, not chargeback handling, payment dispute resolution or refund processing. Hosted role-based buyer/merchant/admin acceptance and operational policy review remain. |
| Mobile applications | Partial foundation — broad bilingual Android/iOS feature set implemented; CI verified; not launch-ready | `apps/mobile` uses Expo SDK 58 / React Native 0.88 and Better Auth Expo v1.7.18 with SecureStore. Source includes authentication/registration/password-reset request, profile editing with native device photo selection (PR #66), business/store management, member product management, public member-store discovery, buyer order requests and cancellation, merchant order review, private messages, in-app notifications, and trade opportunities. PR #65 adds Node 22 mobile typecheck and Expo config validation to the full CI workflow. PR #66 adds Expo ImagePicker `~58.0.10`; selected JPG/PNG/WEBP photos are cropped, previewed and sent as bounded data URLs through the existing profile API. Pre-merge API, web and WASLA Quality Checks all passed. Still outstanding: post-merge main CI confirmation, hosted API deployment and real two-account flows, push-token registration/native push delivery, scalable object-storage media pipeline (base64-in-Postgres is only a compatibility fallback), EAS Android/iOS builds, physical-device tests, app icon/splash/privacy/store metadata, accessibility and store review. No EAS build or device verification has occurred. |
| Internationalization completeness | Partial | Arabic/English and RTL/LTR exist in several areas; every route, email, validation and workflow needs a localization audit. |
| Automated tests and release quality gates | Current-main CI and API quality checks passed on 2026-11-10; hosted acceptance still pending | After PR #62 merged, GitHub Actions completed successfully on main commit `467fbcd128afe706644da2cc04b665ddd6f5f05c`: WASLA CI run `42731323561` and WASLA API quality checks run `42731323979`. These results verify the repository quality workflows on that commit, not hosted buyer/merchant/admin journeys, cross-account isolation, accessibility, complete localization, Render deployment or production readiness. |
| Domain and brand finalization | Deferred | No domain purchase yet; continue using current Render URLs while development proceeds. |

## Latest operational checkpoint — 2026-11-08

- PR #7 (official-store final customer quote and explicit customer accept/reject) and PR #8 (audited AI-manager pause/resume controls) are merged into `main`.
- PR #4 (private-message request validation) and PR #5 (atomic product-inquiry replies) are merged into `main`; current-main CI and API-quality workflows passed on commit `3b9a1002781fa56fad63070af442d41a0fd2c35b`.
- PR #9 (audited manual subscription lifecycle) is merged into `main` as `cabd9da8ee535fd3274cd1b531405695184fb6ad`. Both GitHub CI workflows passed on its pre-merge head, including API tests, database migrations/constraints, TypeScript checks and API/Web production builds.
- PR #12 (owner-only AI Manager audit history) is merged into `main` as `f455572dd0016bc2df6e72530d7e9b89d8640834`. Both GitHub CI and API-quality workflows passed on its head; the API returns only the latest 20 audit entries for the authenticated owner, and the bilingual owner UI shows bounded previews and timestamps.
- The AI owner copilot uses a Google Gemini provider adapter and a limited read-only snapshot. It is advisory only; supplier discovery/crawling, supplier contact, automatic publication, order creation, purchasing, payments and refunds are not enabled. The server requires `GEMINI_API_KEY`; configure it as a Render secret before expecting the AI endpoint to operate. Never commit or paste the key into source control/chat.
- Render API and Web deployments for the current `main` commit are failing with `pipeline_minutes_exhausted`. This is a Render workspace build-minute limit, not a TypeScript or application build failure. Do not repeatedly trigger deploys, change the spend limit, or enable automatic minute purchases without the owner's explicit approval.
- The previous live Render deployments remain on an older commit. Features merged after that deployment—including final customer quotes, AI pause/resume, message/inquiry hardening and manual subscription lifecycle—must not be described as live until both API and Web deployments succeed and hosted checks pass.
- Historical clarification: PR #10 was closed without merging because its branch was divergent and carried overlapping migration history; it must not be treated as an active candidate. Member-store order-request, inventory-control, buyer-cancellation, merchant-decision-note and notification foundations were subsequently merged through PRs #14–#20, with delivery, reviews, complaints, event history, returns and inventory lifecycle extensions merged through PRs #51–#61. Remaining storefront/cart capabilities must be assessed against current `main` and are not implied complete by closing PR #10.

### Release boundary

The platform is not ready for paid commercial launch today. Legal entity/jurisdiction, payment-provider eligibility and credentials, verified email sender/domain, supplier purchasing/fulfilment/tracking integrations, returns/refunds/disputes, tax/customs and consumer disclosures, production backup/restore, and hosted end-to-end acceptance are still outstanding. Keep payment collection and autonomous supplier transactions disabled.

## Product opportunity assessment — first owner-only tool committed (2026-11-07)

- Added bilingual owner page at `/owner/official-store/opportunities`, linked from the supplier source-offers console.
- Added owner-permission-gated API `POST /api/platform/official-store/opportunities/assess`.
- Transparent preliminary score: demand evidence strength/freshness (40 points), gross margin before unentered costs (25 points), and supplier readiness checks (10 points).
- Requires an HTTPS demand evidence URL and date, target market, explicit currency, selling price and cost inputs. Missing supplier/specification evidence and unconfirmed direct shipping/returns are surfaced as blockers.
- Assessments are persisted in owner-scoped history and can be retrieved for later review. The score is preliminary and transparent; it is not independently verified market intelligence or net profit.
- It does not fetch Amazon/marketplace data, verify suppliers independently, publish products, contact suppliers, create orders or make payments. Costs must be entered in one currency; use the pricing preview with documented FX inputs before comparing currencies.
- The bilingual owner page, assessment API and persistence foundation are deployed. Authenticated production CRUD and authorization-boundary end-to-end tests remain.

## Immediate build order

1. Verify database initialization and readiness after every schema change. Latest official-store sourcing schema migration is confirmed in Render Postgres (2026-11-07); web and API deploys for commit `6d5e7d92a18af1701dde89496721a05cd4f7d8b9` are both `live`.
2. Subscription plan management and the safe public plan catalogue are deployed; next verify owner authorization, create/update behavior and public-catalogue filtering in production. Keep payment collection disabled.
3. Build subscription lifecycle and entitlements with audited manual state changes; never mark a paid subscription active from a browser redirect.
4. Recheck public official-store catalogue/homepage deployments and test owner product CRUD/permissions; then implement AI sourcing/product lifecycle, supplier confirmation and owner policy controls.
5. Validate and connect the owner-only pricing preview to source offers and product administration; then implement persisted pricing rules, approved FX-rate sourcing, price/stock/shipping refresh and customer-price publication gates. Continue external catalogue aggregation with canonical WASLA product records linked to multiple independently verified source offers; robust duplicate/variant matching; bilingual fact-grounded content; image-rights provenance; and exact-source order linkage.
6. Implement official-store order/event foundations and the AI Store Manager workflow: scoped product research, supplier evidence, bilingual listings, publication policy, customer enquiries, order coordination and owner escalation. Keep live payment disabled until legal/provider prerequisites are approved.
7. Complete the owner command center for subscriptions, official store, security and audit.
8. Test messaging and inquiries with two distinct accounts and verify that each party can access only their own records.
9. Test member product publishing and seller-owned checkout link end to end.
10. Extend the existing Trade foundation with buyer requests, supplier opportunities, authorized matching, human-reviewed introductions, brokerage agreements and a separate commission ledger; then complete order workflows, notifications, ratings and complaints.
11. Run full security, privacy, performance, accessibility, bilingual and deployment checks.
12. Only then prepare legal/provider onboarding, public launch, domain purchase and investor/accelerator presentation.

## Release gates

WASLA must not be described as commercially ready until all of the following are true:

- A real user can register, verify email, sign in, manage a profile, and recover access.
- Business/store owners can create and manage their own stores and products.
- A buyer can view a public product and complete the seller-owned purchase path.
- Messages and inquiries work between separate accounts with verified authorization boundaries.
- The official store is separate from member stores and has a tested order workflow.
- Subscription plans, billing records, provider webhook verification, idempotency and customer entitlements are tested before paid billing is enabled.
- Owner actions are permission-gated and audited.
- Privacy, tax, consumer protection, payment-provider and jurisdiction requirements are reviewed before commercial launch.

## Explicit non-goals / safeguards

- Do not create fake customers, products, orders, reviews, revenue or analytics.
- Do not alter or remove the original platform owner's role or existing company/store records.
- Do not move V1 HTML files into V2.
- Do not route member merchant payments through WASLA.
- Do not activate subscriptions or trials without an approved policy and trusted evidence.
- Do not claim that an architecture decision is an implemented feature.

## Product opportunity discovery — strategic target approved (2026-11-07)

WASLA's official-store sourcing roadmap includes a reverse-sourcing / product-opportunity capability: begin with evidence of customer demand or product traction in relevant markets, identify the exact product and variants, then discover and compare suitable manufacturers, wholesalers, distributors and authorized marketplace suppliers. The goal is a WASLA-branded customer experience with supplier identity, sourcing links, supplier costs and internal fulfilment notes kept private, while preserving legally required seller, origin, shipping, customs, returns and consumer disclosures.

### Required workflow and safeguards

1. **Demand discovery:** collect product and category signals from permitted, documented sources (official marketplace APIs, licensed data providers, authorized merchant feeds, supplier catalogs and owner-provided research). Do not assume Amazon provides unrestricted access to sales rank, sales volume, reviews or competitor data; do not scrape or bypass access controls, rate limits, CAPTCHAs or terms.
2. **Evidence and freshness:** store each signal with source, retrieval time, market/country, currency, metric definition, coverage and confidence. Clearly distinguish observed facts, estimates and owner-entered assumptions. Never invent sales volume, demand, trend or profit.
3. **Canonical product identity:** match exact GTIN/brand/model/MPN and material attributes; preserve size, color, model and bundle variants separately. Similar-looking products are not interchangeable.
4. **Supplier discovery:** search local Turkish suppliers and international manufacturers, wholesalers, distributors and marketplaces without preferring a marketplace brand. Preserve independent offers and source evidence for each supplier.
5. **Landed-cost and margin analysis:** include supplier price, shipping, currency conversion with timestamp/source, customs, taxes, duties, payment and fulfilment costs where applicable. Flag missing costs; never label gross margin as net profit.
6. **Risk and feasibility:** assess supplier identity, specification match, quote validity, MOQ, stock, direct-shipping commitment, destination coverage, delivery estimate, returns capability, product restrictions and legal/import feasibility.
7. **Human approval gates:** AI may research, normalize, compare, summarize and recommend. It may not publish listings, promise availability, contact/commit to suppliers, place purchase orders, charge customers or pay suppliers without explicit owner policy and appropriate human approval.
8. **Customer experience:** WASLA remains the customer's store and support contact; internal supplier details remain private, but legally material disclosures are always provided.

### Delivery stages (not yet implemented)

- Stage A: documented source connectors and evidence model; manual/authorized imports first.
- Stage B: demand-signal ingestion and freshness/confidence tracking by target market.
- Stage C: product opportunity scoring with transparent factor breakdown and missing-data warnings.
- Stage D: canonical product/variant matching and multi-supplier comparison.
- Stage E: landed-cost, margin, risk and delivery feasibility ranking.
- Stage F: owner review queue and approved listing workflow; later order orchestration after legal/payment/returns readiness.

**Current implementation status:** this is an approved strategic target and design requirement only. Existing Shopify/authorized merchant-feed candidate import, deterministic product matching, supplier offer administration and pricing preview are groundwork; they do not yet provide Amazon data access, live market research, autonomous supplier discovery, AI scoring or automated purchasing.


## AI Store Manager — customer sales and end-to-end operations requirement (approved 2026-11-07)

A detailed operating specification is now recorded at `docs/architecture/ai-store-manager-operating-spec.md`. The requirement is one dedicated, bilingual WASLA AI Store Manager coordinating product/catalogue, sales conversations, supplier sourcing, pricing, order desk, procurement/fulfilment, customer care and operational reporting through separate least-privilege tools. It must use polished consultative sales language, answer from verified catalogue/policy data, preserve conversation context, avoid false claims or human impersonation, and keep internal supplier identity/costs private while retaining legally required customer disclosures.

The complete post-payment workflow is specified: signed provider webhook verification, exact amount/currency/order matching, idempotent payment and order events, supplier/variant/quote reconfirmation, controlled supplier purchase request, supplier acceptance, tracking, delivery, after-sales, and exception handling. Customer screenshots and browser redirects are never payment proof. Refunds, disputes, new suppliers, exceptional pricing, material substitutions and out-of-policy purchases require human approval. The model cannot write arbitrary order states or execute unrestricted database/payment actions.

**Implementation status: specification approved; runtime not implemented.** Existing product inquiries and messages are foundations only. The API currently has no configured LLM runtime/provider adapter, no dedicated AI service identity/tool policy/audit layer for this manager, and official-store checkout, payment provider, order lifecycle, supplier purchase and tracking integrations are not live. No AI-generated customer replies or autonomous transactions are claimed. Build sequence: AI foundation and kill switch; official-store-only bilingual sales inbox; grounded catalogue tools; audited order state machine; payment sandbox/webhook verification after legal/provider approval; supplier fulfilment and tracking; then end-to-end release gates.


## Continuous trend intelligence and opportunity radar — approved requirement (2026-11-07)

The AI Store Manager must proactively monitor permitted demand and trend signals across target markets and categories, detect emerging/accelerating/mature/declining opportunities, validate purchase intent across independent sources, identify exact products and variants, compare eligible suppliers, estimate landed cost and contribution margin, and rank opportunities for owner action. The owner dashboard must expose evidence, source freshness, confidence, competition, supplier readiness, delivery lead time, risk flags, score breakdown and recommended next action. A viral post alone is not proof of demand.

The detailed requirements, source controls, scoring dimensions, workflow and automation boundaries are specified in `docs/architecture/ai-store-manager-operating-spec.md`, section 10. The radar may ingest only approved APIs/licensed feeds/authorized integrations and permitted WASLA first-party events; it must not invent metrics or scrape/bypass access controls. It may score, rank, alert and prepare private drafts, but may not independently buy, publish, change live prices or commit supplier spend outside explicit owner-approved controls.

**Implementation status: requirement documented; continuous trend ingestion, signal aggregation, velocity/stage estimation and automated opportunity dashboard are not yet implemented.** Existing manual opportunity assessment and source registry are groundwork only. Required delivery stages: authorized signal connectors and event instrumentation; normalized timestamped observations; cross-source trend aggregation; transparent scoring and confidence; owner radar UI; tests for stale/conflicting/low-coverage signals; then controlled draft preparation.


### Product research provider shortlist (documented, not connected)

The AI Store Manager specification now includes a connector-evaluation shortlist: Google Trends, TikTok Creative Center/eligible TikTok commerce tools, Amazon Product Opportunity Explorer and category trend pages, Exploding Topics, Meta Ad Library, and authorized Shopify/merchant/supplier feeds. These are candidate sources only; none is represented as integrated by this documentation change. Before connection, validate official API/feed access, account eligibility, commercial-use and redistribution rights, market coverage, metric definitions, cost and refresh limits. Use triangulated demand evidence; social attention or low supplier cost alone is not sufficient proof of a profitable opportunity. Details are in section 10 of `docs/architecture/ai-store-manager-operating-spec.md`.


### Supplier-direct retail without pre-held inventory — requirement clarified (2026-11-07)

WASLA's official store may source an eligible item from an external supplier (illustrative supplier price $5), prepare a WASLA listing at a customer price (illustrative $15 only if cost/risk analysis supports it), and arrange supplier-direct shipment after a valid order and verified payment. No inventory needs to be purchased in advance for this model. The supplier's exact item/variant, offer, stock, current price, shipping-to-destination, delivery estimate, returns and direct-fulfilment permission must be reconfirmed before purchase. The customer must receive all legally required seller, origin, customs, delivery and returns disclosures.

Supplier photos/descriptions are not automatically reusable: store rights evidence and use them only with permission/license or another valid legal basis; otherwise create original or properly licensed WASLA media. Compute contribution margin after shipping, FX/payment costs, taxes/duties, returns and other known costs; do not describe the supplier/customer price difference as net profit. Never silently substitute a variant or supplier after customer consent. Supplier purchasing, payment and tracking integrations remain gated by verified payment, approved spending policy, idempotency and owner approval for new suppliers/exceptions.

Detailed operating controls are in section 10 of `docs/architecture/ai-store-manager-operating-spec.md`. **Status: requirement documented; end-to-end supplier-direct fulfilment is not yet implemented.** Existing supplier offers/import candidates/pricing preview are foundations only.


## Latest operational checkpoint — 2026-11-07

Both Render services are confirmed live on the latest commit `168b29f63a1bd308a633f8cb4e22597fdf27590e`: API `dep-dbnh6prm5ojs73fe6np0` and web `dep-dbnh6ptfi0pc73aitbsg`. The API build completed successfully and its runtime log reports `WASLA API listening on port 10000`; the web build completed and Next.js reports `Ready`. This confirms deployment and process startup, not a complete authenticated business journey.

### Supplier candidate-to-offer workflow — deployed foundation

- Imported candidates can be reviewed, returned for more evidence or rejected in the owner console.
- An eligible candidate can prefill the supplier-offer form. The owner still selects the canonical WASLA product and reviews the offer details/evidence before submitting.
- The API validates that supplier name, source platform, HTTPS product URL, currency and supplier price match the candidate record before linking it to a private supplier offer.
- A successful link marks the candidate `converted`; the new offer remains `needs_review`. Linking does not publish a product, charge a customer, place a supplier order or expose supplier data publicly.
- API and web builds/deployments are confirmed live. Authenticated production CRUD, candidate-to-offer database linkage, rollback/duplicate behavior and public-data leakage tests are still required.

### Current launch classification

- **Ready for:** continued owner testing, internal demonstration and carefully controlled inquiry-based pilot after access/security checks.
- **Not ready for paid commercial launch:** live checkout/payment provider and webhook handling, official-store order lifecycle, supplier purchase and acceptance, shipping/tracking, returns/refunds/disputes and legal/tax/consumer disclosures are not implemented or verified end to end.
- **Not ready to claim autonomous AI operations:** AI runtime/provider, live authorized trend/source connectors, automated supplier discovery/verification, AI product enrichment/publication and autonomous order orchestration are not implemented.
- **Domain/brand:** continue using Render URLs while validating the product. The WASLA name remains subject to final brand/domain/trademark checks; do not spend the limited domain budget until the chosen name is confirmed.

### Immediate one-hour work priority

1. Verify API health and key owner routes against the deployed services; confirm authenticated access and role boundaries.
2. Exercise supplier candidate review and candidate-to-offer linkage with a real owner session and safe test records; inspect resulting statuses and confirm public catalogue isolation.
3. Test registration/login/profile, public catalogue and member inquiry/message flows with separate test accounts where test credentials are available.
4. Record any blockers clearly. Keep payment collection, supplier purchases and public product publication disabled unless their required controls are independently verified.

Do not describe the platform as commercially launch-ready based only on successful builds or live service status.

## Deployment checkpoint — 2026-11-07 (candidate-link integrity)

- Commit: `f57dddc2fd552ad3fbe3f9c8a5f2fb0fff3a6de3`.
- Render API deployment `dep-dbnhbgvb9u1s73clvhqg`: confirmed `live`; build succeeded and runtime log reports `WASLA API listening on port 10000`.
- Render Web deployment `dep-dbnhbgvb9u1s73clvhng`: confirmed `live`; Next.js production build compiled, TypeScript passed, and all 28 static pages generated.
- Database schema now ensures `official_store_product_source_offers.sourcing_candidate_id` exists and has a partial unique index, preventing more than one source offer from being linked to the same non-null sourcing candidate.
- Candidate-to-offer creation remains transactional: candidate row lock, field-match validation, offer insert, candidate conversion, and commit/rollback.
- Scope remains private owner workflow. Offers are created as `needs_review`; no catalogue publication, customer checkout, supplier purchase, or payment is triggered.
- Verification boundary: deployment/build/runtime were confirmed. An authenticated owner-session end-to-end CRUD test has not yet been completed. Do not mark the candidate-link workflow production-verified until that test and negative authorization/duplicate-link tests pass.
- Next QA priority: run automated API test suite in CI or a controlled test environment, then execute authenticated owner tests for candidate review/linking, and negative tests for wrong owner, mismatched candidate details, rejected/converted candidates, and duplicate source-offer links.

## Security review checkpoint — 2026-11-07 (candidate review and platform authorization)

- API deployment for commit `2273300deafa7699e917d267eb3463d6471a8fc0` is confirmed Live on Render: `dep-dbnhgvvig07c739hsm00`. The matching Web deployment is confirmed Live: `dep-dbnhgvoqr7gs73a9tccg`.
- Candidate review transitions now execute in a database transaction: candidate state update and activity-log insertion commit or roll back together. A candidate in `rejected` or `converted` state cannot be changed by the review endpoint; missing candidates return 404 and terminal candidates return 409.
- Candidate-to-offer conversion remains transactionally locked and protected by a partial unique index, preventing duplicate links. The offer stays private and `needs_review`; no publication, payment, checkout, or supplier purchase occurs.
- Code inspection confirms the reviewed official-store endpoints call `authorizePlatformPermission`, which derives the actor from the Better Auth session, checks active user + verified email, and resolves effective platform permissions from active platform-scoped role assignments. Client-supplied user IDs/role claims are not used as the actor.
- Data-source registry GET/PATCH is scoped to `created_by`; opportunity history is scoped to `owner_user_id`; candidate enrichment is stored per `owner_user_id`. Sourcing candidates and source offers are intentionally platform-wide internal records guarded by `platform.manage`, not private per-member resources.
- Review scope included platform authorization, source offers, candidate enrichment/review, authorized import candidates, data-source registry, opportunity assessments, and relevant route wiring.
- Verification limitation: this is a source-code review plus successful production builds/deployments, not a live authenticated penetration test. Negative tests for unauthenticated requests, insufficient roles, cross-owner data access, mismatched candidate details, duplicate conversion, and terminal-state mutation still need to be run with controlled test accounts. Do not describe the workflow as fully security-tested.
- Commercial readiness remains unchanged: payment/webhooks, order fulfilment orchestration, returns/refunds/disputes, legal/tax/consumer disclosures, live authorized demand connectors, and the autonomous AI manager are not complete or production-verified.


## Deployment checkpoint — 2026-11-07 (supplier evidence prefill)

- Commit: `e6c79a98baf2dbcad016e94f800e464d7e73e3fb` (`feat: prefill supplier proof when linking reviewed candidates`).
- GitHub Actions run `42376645700` completed successfully. The quality job passed shared/API tests, database migrations and constraints, TypeScript checks, API build and web build.
- Render API deployment `dep-dbnic0vb9u1s73cmv44g` is confirmed `live`; Render Web deployment `dep-dbnic0vb9u1s73cmv420` is confirmed `live`. Both deploys reference the same commit.
- When linking a reviewed candidate to a supplier offer, the owner form now pre-fills supplier-evidence and product-specification evidence URLs from the candidate enrichment result when those evidence items exist.
- Evidence remains explicitly unverified. The owner must open and review the evidence and make the required identity/specification/direct-shipping confirmations. Prefill does not verify a supplier, approve an offer, publish a product or place an order.
- Verification boundary: CI and production deployment are confirmed. Authenticated owner-session browser/database end-to-end testing remains outstanding.



## QA hardening checkpoint — 2026-11-07 (member stores, messages, profile and audit integrity)

- Product-based private messaging now resolves the seller on the server from an active product; the public product payload no longer exposes an internal seller user ID. The resolution supports an active verified store owner, then store manager, then account owner/manager. The caller cannot start a conversation with themselves.
- Added automated tests for product-based seller resolution, self-conversation rejection and mutually exclusive recipient/product inputs.
- Member product creation and updates now commit the product mutation and audit-log row in the same database transaction.
- Store detail updates now commit the store mutation and audit-log row atomically.
- Product inquiry replies and their transition to `replied` are now atomic.
- Store listing now includes a store-only member even when that user has no separate account membership. Added a regression test for this authorization/visibility case.
- Product media and seller checkout URLs now pass strict URL parsing and must use HTTPS.
- Profile fields `bio`, `website` and `social_links` are represented in the Drizzle schema and added through migration `0004_extend_profiles.sql`. Runtime profile requests no longer execute schema-changing ALTER TABLE statements. Production already contains these columns; the migration is idempotent.
- GitHub Actions run `42399529081` passed all quality steps, including API tests, migrations, database constraints, TypeScript checks and API/web builds. Runs `42400123571`, `42400180878` and `42400200853` also passed all quality steps after the subsequent hardening changes.
- Render API and Web deployments for commit `9a9f114771e374fd132b562b34cae65e87581b0d` were confirmed Live. Later seller-manager routing and URL-validation changes are in the deployment queue and must be checked before being marked Live.
- Verification boundary: CI tests and deployment checks do not replace authenticated two-account browser testing. No fake customer, product, inquiry or order records were created. Supplier private data remains restricted to owner-side workflows; public catalog and legal disclosure review remain separate launch gates.


## Production authorization bootstrap checkpoint — 2026-11-07

- Production inspection found that several account/store roles and permission links existed in shared source definitions but had not been provisioned in the live database. This would have prevented normal account invitations and caused operation-level permission checks to deny valid store employees/managers.
- Added an idempotent startup bootstrap for the complete 14-role/51-permission shared authorization matrix. It updates role/permission definitions and links only; it does not create users, memberships or role assignments. Existing platform-owner bootstrap still runs afterward to grant the owner's additional platform security/audit permissions.
- The API now runs authorization bootstrap before opening its listener. This avoids relying on a one-time manual seed command in production.
- Production database verification after deployment confirms account_owner, account_admin, account_manager, account_employee, account_viewer, store_owner, store_admin, store_manager and store_employee role permission links. Employee/viewer read/create boundaries match the shared role definitions. The configured owner account remains active, verified and assigned platform_owner.
- Store products API now checks the appropriate scoped permission per operation: read for GET, create for POST, update for PATCH. Store detail updates and store listing also use scoped permissions instead of hard-coded role-name allowlists.
- Integration coverage verifies the role bootstrap is idempotent and that employee/viewer/store roles receive the intended permission boundaries.
- GitHub Actions run `42401768346` passed API tests, database migrations, authorization seed idempotency, database integration tests, TypeScript checks and API/Web builds.
- Render API deployment `dep-dbnmtafavr4c73al87l0` for commit `d122cf03738333273981347476eb0c82522fc6bb` is confirmed Live; runtime logs confirm the API listener started successfully. The owner assignment and production permission matrix were re-read after startup.
- Verification boundary: role data and startup were verified against production. Full browser-based tests of invitation acceptance and every role's UI actions with separate accounts are still required.


## Messaging and in-app notifications checkpoint — 2026-11-07

- Messaging now stores a separate last-read timestamp for each conversation participant. Opening a conversation updates only the signed-in participant's read timestamp; conversation lists return accurate unread counts, and the message workspace displays an unread badge.
- Conversation lists and message threads now use the member's saved profile display name and avatar when available, falling back to the authentication profile.
- Added a private in-app notification center with user-scoped listing, unread totals, mark-one-read and mark-all-read actions. The API never returns another user's notifications; mark-read updates are scoped to the signed-in user.
- The workspace header shows the unread notification count and refreshes it when notification state changes.
- In-app notifications are created transactionally for account invitations, incoming private messages, product inquiries and replies, and friend requests/acceptance. Invitation senders are also notified when an invitation is accepted or declined.
- Added versioned migrations `0004_extend_profiles.sql`, `0005_message_read_receipts.sql` and `0006_notifications.sql`; all are registered in Drizzle's migration journal. Startup schema checks remain idempotent for existing deployments.
- Added regression tests for private notification listing, read ownership, read-all scoping, message read receipts, unread-count query behavior and profile-aware conversation display.
- GitHub Actions run `42403323245` passed API tests, migrations on a fresh database, authorization seeding, database constraints, TypeScript checks and API/Web builds.
- Render API deployment for commit `0186745fb41f219468ca0fc2f65c3042dea5790b` is Live and its logs confirm successful startup. The notification schema and message read-receipt columns were verified in the production database.
- Scope boundary: this is an in-app notification system. Push notifications and email delivery for these event types are not implemented. No synthetic production notifications were created; the live notification table currently contains no event rows because there has been no real invitation/message/inquiry/friend activity yet.


## WASLA Trade foundation checkpoint — 2026-11-07

- Added the initial two-account trade-deal model: initiator and counterparty accounts, deal terms, optional line items, pending responder, lifecycle status and append-only event history.
- Added permissioned API endpoints to list deals, create private drafts, view authorized deal details and perform server-validated propose/counter/accept/decline/cancel/complete transitions.
- Drafts are private to the initiating account until proposed. Counterparties must have an active verified account member with `account.trade.negotiate` before a deal can be created for them.
- Scoped permissions are enforced for deal creation, negotiation, acceptance, cancellation and completion. Every state transition, event, audit entry and counterparty notification is written in a transaction.
- Trade acceptance is an internal human decision only. It does not create an order, charge a payment, reserve inventory, contact a supplier or trigger fulfillment.
- Added the bilingual `/trade` workspace and navigation entry. It supports business search, creating drafts, proposing, countering, accepting, declining, cancelling and marking an accepted deal complete.
- Added trade notification type support and migrations `0007_trade_deals.sql` and `0008_trade_notifications.sql`.
- Automated tests cover permissioned draft creation, counterparty readiness and draft privacy. GitHub Actions run `42404147925` passed API tests, migrations, authorization seeding, database constraints, TypeScript checks and API/Web builds.
- Production database confirms all three trade tables and the trade notification type constraint exist. The live trade tables contain zero deal/item/event rows; no fake commercial activity was inserted.
- Render API and Web deployments for commit `64eac6fa9c498af528409a841071458a9f4f0fa5` are confirmed Live. A follow-up API hardening change ensures cancelling an unproposed private draft does not notify or reveal it to the counterparty; that deployment is queued.
- Remaining Trade release gates: authenticated two-account end-to-end tests, review of real counterparty onboarding and deal permissions, richer line-item editing/counter-proposal history UI, and legal review before anyone treats a recorded acceptance as a binding contract.


## Platform audit viewer checkpoint — 2026-11-07

- Added `GET /api/platform/audit`, protected by the server-side `platform.audit.read` permission and bounded to a maximum of 100 recent entries.
- Added bilingual `/owner/audit` read-only page and a link from the owner security panel.
- The viewer displays action, resource type, account/store labels, actor email and timestamp. It deliberately omits raw metadata so unrelated private details are not surfaced by default.
- Regression tests verify the permission check, query bound and that denied requests do not read audit data.
- GitHub Actions run `42404850292` passed API tests, migrations, authorization seed, database constraints, TypeScript checks and API/Web builds.
- Render API deployment for commit `8fa91273e74c57524faa2df91d65a88ea64b28bf` is Live; runtime logs confirm the API listener started. Web deployment for commit `0df8e311bcc0d768a0b41f7590a76c11dbe614a9` is Live.
- The production audit table contains real historical entries; the endpoint has not been exercised in an authenticated browser session yet.


## Orders and fulfillment readiness checkpoint — 2026-11-07

- Added `docs/architecture/orders-and-fulfillment-operating-spec.md` to define separate member-store and official-store order models, no-central-inventory boundaries, verified payment rules, supplier-direct fulfillment evidence and release gates.
- Order/payment execution remains intentionally unimplemented. The payment provider, merchant-of-record model, settlement countries/currencies and approved legal entity are not yet selected. No payment or order status may be fabricated before a verified provider/merchant event exists.
- This is a genuine launch dependency, not a coding task to guess around. The schema/API can be implemented against the approved provider-neutral lifecycle, but live checkout and paid-state transitions remain blocked until provider credentials, signed webhook specifications and jurisdiction decisions are available.


## Privacy regression coverage checkpoint — 2026-11-07

- Added public-catalog regression tests proving the product and store-listing projections do not select or expose private supplier/source-offer fields and only return active public records.
- Added private-message regression coverage proving a non-participant receives no conversation content and the handler stops after the participant-membership check.
- Added product-inquiry regression coverage proving replies are restricted to inquiry participants, status changes are restricted to the assigned seller recipient, and the inbox is scoped to the signed-in seller.
- Included all new tests in the API CI test command.
- GitHub Actions run `42405555405` passed: API tests, database migrations/authorization seed/constraints, API TypeScript check, API build and Web build.
- Render API deployment for commit `8a2befac29f46ab7c07fc8766c6ccb7b3ff92fb4` is Live. The matching Web deployment is being checked separately; these commits change tests only, not customer-facing Web functionality.
- These are automated authorization/privacy regression tests; authenticated multi-user production browser testing remains a separate release gate.


## Official-store supplier and publication gate checkpoint — 2026-11-07

- Found and fixed a publication-path gap: the old public catalogue depended on a product-level `supplier_dropship_confirmed` flag that no owner product API could set. That could leave otherwise reviewed products permanently invisible, or encourage an unsafe manual database workaround.
- Public visibility now requires an actual linked `official_store_product_source_offers` row that is approved, currently available/limited, direct-to-customer confirmed, supplier-identity verified, specification verified, MOQ exactly one, has shipping cost/currency, non-empty destination-country array, delivery estimates, a future-valid quote and a verification timestamp.
- The public response still selects only customer-facing product fields; supplier name, source URL, supplier cost, shipping cost and private evidence are not returned.
- JSON destination validation uses a guarded CASE expression to avoid errors if legacy/malformed JSON is not an array.
- Added tests for the official-store public gate, approved data-source ownership/evidence rules, supplier imports remaining unverified and owner-review-only, and the earlier member-catalog/message/inquiry privacy checks.
- GitHub Actions run `42406174257` passed API tests, migrations/authorization seed/database constraints, API TypeScript check and API/Web builds. Earlier source import tests passed in run `42405875587`; data-source registry tests passed in run `42405772990`; official-store public-gate tests passed in run `42406066645`.
- Confirmed both official-store product and source-offer tables exist in the production Render database. No actual products or supplier offers are present yet, so the new publication gate has been verified by automated tests, not by a live customer product listing.


## Supplier-offer approval regression checkpoint — 2026-11-07

- Added API regression tests proving an offer cannot be approved without verified supplier identity, exact specifications, supplier/product evidence, direct-to-customer shipping, MOQ, current quote and availability.
- Added a test proving material changes cannot be combined with approval in the same request; the changed offer must be saved and reviewed in a separate action.
- Added the new tests to the standard API CI command. GitHub Actions run `42406409120` completed successfully, including API tests, database migration/authorization/constraint checks, API TypeScript check and API/Web builds.
- No supplier candidates, source offers or official-store products exist in the production database at this time. No fabricated records were added.


## Trade workspace multi-item checkpoint — 2026-11-07

- Expanded the WASLA Trade draft form from one optional line item to a repeatable multi-item list with add/remove controls and a 50-item UI cap matching the API limit.
- Each entered item requires a title, positive quantity and valid unit price; blank optional rows are ignored. The API remains authoritative and calculates the deal total from line items.
- Updated the trade operating specification to describe the V2 workflow (not V1) and the multiple-item limit.
- GitHub Actions run `42406523238` passed all API tests, database migration/authorization/constraint checks, TypeScript checks and both API and Web builds.
- The trade UI change is committed and awaiting its Render Web deployment verification.


## Navigation and membership catalogue checkpoint — 2026-11-07

- Corrected the public homepage so WASLA Trade and Messages link to their implemented workspaces instead of displaying "Coming soon".
- The WASLA AI card now links to the owner-only AI room and is clearly labelled "Owner only" / "خاص بالمالك"; this does not grant public users owner access.
- Added a bilingual `/plans` page backed by the existing public subscription-plan catalogue endpoint. It displays only active public plans and clearly states that enrollment/payment are not enabled. When no approved plans exist, it shows an honest empty state rather than invented prices or trial terms.
- Added a homepage link to the plans catalogue.
- GitHub Actions run `42406790981` passed API tests, migration/authorization/constraint checks, TypeScript checks and API/Web builds.
- Render Web deployment for these latest homepage and plans changes is still pending verification. Do not treat the code commit or successful build as proof that the live site has updated.


## Official WASLA Store order desk checkpoint — 2026-11-07

- Added an owner-only read-only API at `/api/platform/official-store/orders` with bounded list (100 orders) and detail/event-history lookup (250 events).
- API requires `platform.manage`, rejects write methods, validates order IDs, uses no-store/security headers and does not change order/payment/fulfillment state.
- Added bilingual owner page at `/owner/official-store/orders`, linked from official-store administration. It displays operational status and internal order/event details and explicitly warns that payment, supplier purchase and shipping are not enabled.
- Added regression tests for permission enforcement, bounded read-only listing, event history and write-method rejection; included them in the API CI test command.
- This is an operational visibility layer only. It does not create customer orders, collect payments, contact suppliers, purchase goods, generate tracking or confirm delivery. The production database currently has order tables but no live order workflow; keep checkout disabled until provider/legal/fulfillment gates are implemented.
- GitHub Actions run `42408902806` passed all API tests, database checks, TypeScript and API/Web builds. Render Web and API deployments for the order-desk code were verified live before the subsequent owner-metrics changes.


## Owner command-center live official-store indicators — 2026-11-07

- Extended the live owner overview API with real counts from the separate official-store order, product and source-offer tables, including orders/offers needing review.
- Updated the owner command-center "Orders" room to open the official-store order desk and display these live counts; it is explicitly labelled as official-store-only, not member-store sales.
- Added tests for the new metrics and permission gate. GitHub Actions run `42409112994` passed API tests, migrations, authorization seed, database constraints, API TypeScript and API/Web builds.
- Production database check at this checkpoint: 0 official-store orders, 0 official products, 0 source offers, 0 orders needing review, 0 offers needing review. The dashboard therefore reports real zeros, not fabricated activity.
- GitHub Actions run `42409112994` passed all tests, migrations, authorization seed, database constraints, TypeScript and API/Web builds. The API deployment containing the new metrics was verified live; the Web deployment containing the dashboard room was verified live.


## Public official-store delivery disclosure checkpoint — 2026-11-07

- Public official-store catalogue now selects the most recently verified currently-approved supplier offer that meets the existing strict publication gates, and exposes only customer-safe delivery countries and estimated delivery-day range.
- Supplier identity, supplier price, source URL, source reference, internal shipping cost and other sourcing details remain excluded from the public response.
- The bilingual product-details dialog displays delivery destinations and estimated delivery time before any future order confirmation.
- Regression tests assert the public response includes delivery information while excluding supplier/source/private cost fields.
- GitHub Actions run `42409560966` passed API tests, migrations, authorization seeding, DB constraints, API TypeScript/build and Web build.
- Render deployments for the latest API and Web commit are in progress; do not call this checkpoint live until both deployments report Live.
- This remains catalogue disclosure only; it does not create orders, collect payment, place supplier purchases or enable shipping.


## Customer official-store request workflow — 2026-11-07

- Added authenticated `POST /api/official-store/orders` to create a supplier-confirmation request only after explicit customer confirmation.
- The API rechecks the published product, active official store, current approved offer, supplier identity/specification verification, direct-to-customer confirmation, quote validity, MOQ=1 and destination-country coverage inside a transaction.
- The request is recorded as `awaiting_supplier`, `payment_status=not_enabled`, `supplier_purchase_status=not_placed`, and `owner_review_required=true`. A customer-attributed audit event stores the source-offer reference and explicitly records that no payment or supplier purchase occurred.
- Added authenticated `GET /api/official-store/orders` scoped to the signed-in customer; customer can only read their own requests.
- Added bilingual storefront request controls and a bilingual `/account/orders` history page. Customer sees that this is a confirmation request, not a completed purchase.
- Added tests for unauthenticated access, customer data scoping, explicit consent, verified-offer transaction, destination coverage and event logging.
- GitHub Actions run `42410336574` passed all API tests, migrations, authorization seeding, database constraints, API and Web TypeScript/build checks.
- API deployment for the request flow is Live at commit `aecb3b56e4df4b46e33a82c90ed0616c273759dd`. Web deployment for the request form is Live at the same commit. The bilingual customer request-history page is deployed Live. The owner-only order desk now displays the delivery destination country without exposing the full shipping address.
- Payment, supplier purchasing, confirmed checkout, carrier booking and shipment tracking remain disabled. The flow is a request for verification and owner review only.

## WASLA Trade implementation status correction — 2026-11-07

- The repository contains a bilingual `/trade` workspace, `apps/api/src/trade.mts`, API route `/api/trade/deals`, database schema initialization and `trade.test.ts`.
- Trade is implemented as a deal proposal/negotiation workflow with account-scoped permissions and event history; it is not accurate to label the module "not started".
- Settlement, payment collection, escrow, legal contract signing and fulfilment integration remain outside the implemented Trade foundation and require separate approved integrations and policies.


## Final verification — customer request history and owner destination visibility

- The customer `/account/orders` page is Live on the Web service.
- Owner order desk API now exposes only the destination country; the full shipping address, customer note and supplier order/tracking URLs remain excluded from the generic owner details panel.
- API and Web deployments for commit `5b8f197f4d5e6d594e589adf48984e73435c81c2` are both verified Live.
- GitHub Actions run `42410548912` passed all checks, including API tests, database migrations/constraints, API TypeScript/build and Web build.


## Owner supplier confirmation review and customer notifications — 2026-11-07

- Added owner-only `PATCH /api/platform/official-store/orders/:id/supplier-confirmation`.
- Owner must enter a review note; an acceptance requires an HTTPS evidence URL and revalidation of the exact original source offer, approved status, stock/availability, verified supplier identity/specifications, direct-shipping flag, MOQ, current quote validity and destination.
- Acceptance is blocked if the original offer, supplier identity, supplier cost, shipping cost/currencies or destination coverage changed. The customer must approve any materially changed quote through a future explicit flow; no silent supplier or price substitution.
- Accepted supplier confirmation moves the request to `awaiting_payment` while payment remains `not_enabled`, supplier purchase remains `not_placed`, and owner review remains required. Rejected/expired requests are closed without payment or procurement.
- Owner decision is recorded as a human-attributed order event with note and evidence URL. Customer receives an in-app notification linking to `/account/orders`.
- Added separate supplier item-cost currency and supplier-shipping currency fields; both are persisted and compared independently to avoid mixing currencies.
- Added API tests for owner permission, required evidence, exact-offer revalidation, price-change rejection, payment/purchase remaining disabled, and customer notifications.
- Functional API and Web code is deployed Live on Render; final CI run `42411107317` has passed API tests, DB migration/constraints and API TypeScript/build; Web build is still completing at the time of this update.


## Owner AI order-desk context — 2026-11-07

- Extended the owner-only Gemini assistant's read-only snapshot to include up to 50 recent official-store order requests alongside up to 30 products and 50 supplier offers.
- The order snapshot includes order number, product title, quantity, listed price/currency, destination country, supplier-confirmation status, payment status, shipping status, owner-review flag and supplier-purchase status.
- It deliberately excludes customer user IDs, email, name, phone, full address and customer notes. Supplier/cost context remains owner-only.
- Updated AI system guidance and capability metadata: it may analyze included order requests but cannot create orders, contact suppliers, collect payments or claim purchasing/fulfilment.
- Added tests for owner authorization, bounded order reads, no customer PII in the query/context, and explicit read-only capability/limitations.
- API deployment for commit `b652a3ed1d2cd9c99c3e68c4da634f00c3cc707d` is Live. GitHub Actions run `42411367873` passed all API tests, DB migration/constraints, TypeScript checks and API/Web builds.


## Member-store checkout transparency and URL hardening — 2026-11-07

- Public member-product details now disclose that checkout is completed with the member seller and that the seller is responsible for collecting payment, fulfilment, delivery, returns and after-sales service. This preserves the approved no-platform-custody/no-commission model.
- Member product image, video and external checkout URLs now require HTTPS, reject embedded URL credentials, and reject localhost/.local destinations.
- Added API regression tests for insecure HTTP, credential-bearing HTTPS, localhost and local-domain checkout URLs.
- GitHub Actions run `42411603607` passed API tests, DB migrations/constraints, API TypeScript/build and Web build. Render deployment verification is in progress.


## Supplier-confirmed pre-quote state — 2026-11-07

- Added explicit `supplier_confirmed` official-store request state. A supplier acceptance no longer moves the request to `awaiting_payment`.
- The owner must still prepare a final customer quote and obtain customer approval; payment remains disabled, no purchase is placed, and owner review remains required.
- Customer history now says the supplier confirmed availability but the final quote is pending. Owner review confirmation message and AI guidance reflect the same boundary.
- API schema initialization safely replaces the order-status check constraint to include the new state. CI validates the API tests and builds.
- API and Web deployments for commit `91c2aed900c39b0dce51a1813565804d861594b5` are both verified Live. GitHub Actions run `42411813187` passed all tests, database migration/constraint checks, TypeScript checks and both builds.


## Expanded live owner dashboard metrics — 2026-11-07

- Extended the owner overview API with actual counts for member products/active products, message conversations, product inquiries, WASLA Trade deals, subscription plans/active plans and subscriptions/active subscriptions.
- Added bilingual owner dashboard rooms for the member product catalogue, messages, Trade, subscriptions and product inquiries. Trade/messages/subscriptions link to their existing workspaces; metrics expose counts only and do not reveal private message contents.
- Added explanatory safeguards: a Trade deal record does not mean settlement/payment; subscription counts do not mean billing is enabled; member checkout remains seller-owned.
- Corrected the subscription-plan active metric to use the real `is_active` schema field.
- Production database snapshot at this checkpoint: member products 0, conversations 0, product inquiries 0, Trade deals 0, subscription plans 0, subscriptions 0. No fabricated activity was inserted.
- GitHub Actions run `42412206991` passed API tests, migrations, authorization seeding, DB constraints, TypeScript checks and API/Web builds. API and Web deployments for commit `237f5dd8e8d29bf1bbef792f93e88f61aea8e638` are both verified Live.


## WASLA Trade brokerage direction — architecture approved (2026-11-08)

- Added `docs/architecture/wasla-trade-brokerage-and-opportunity-engine.md` defining the managed B2B brokerage workflow: buyer/supplier opportunity intake, authorized source discovery, evidence provenance, matching, human-reviewed introductions, explicit fee agreements, commission milestones, invoicing and dispute handling.
- Added architecture decision 23. Ordinary self-managed member-to-member deals remain commission-free. A fee applies only to a separate WASLA-sourced brokerage engagement with explicit, advance acceptance by the responsible payer(s); no hidden or retroactive commission.
- Initial brokerage model excludes escrow, custody, split payments, trade finance and WASLA acting as importer/exporter. Underlying buyer/supplier settlement remains outside WASLA until a separately approved legal/payment design exists.
- Corrected the Trade status above: a deal negotiation API and bilingual workspace exist in the repository, but this does not prove production deployment or end-to-end operation. Automated discovery, brokerage agreements, commission ledger and fee collection are not implemented.


## WASLA Trade brokerage commission ledger — implementation checkpoint (2026-11-08)

- Added an owner-only commission register linked to mutually accepted active brokerage agreements. Each entry captures a trade reference, trade value/currency, the agreed rate and payer snapshot, and a database-calculated commission amount.
- Duplicate trade references are blocked per agreement. Trade currency must match the agreement commission currency; no unverified FX conversion is performed. Amounts are stored to six decimal places.
- Added a bilingual owner page at `/owner/trade/commission-ledger`, linked from brokerage agreement administration. Statuses are recorded, invoiced, paid or waived; marking paid requires an HTTPS evidence URL and is a manual owner attestation.
- Added an event history table for entry creation and status changes. This is an internal ledger only: WASLA does not invoice externally, collect, transfer, split or hold funds. It does not independently verify the underlying completed trade; the owner must review evidence before recording.
- Production deployment and authenticated end-to-end testing remain pending verification.


## Brokerage commission invoice register — implementation checkpoint (2026-11-08)

- Added owner-only invoice draft records linked to commission ledger entries, with generated reference numbers, recipient party/name/email, amount/currency snapshot and optional due date.
- Invoice issuance, cancellation and payment-evidence status are manual. Issuing an invoice updates its linked commission entry to invoiced; recording payment requires an HTTPS evidence URL and updates the linked entry to paid.
- One open invoice per commission entry is enforced. The invoice recipient party must match the agreement's payer setting. When payer is both, the invoice remains the full total commission and is not split automatically.
- Added bilingual owner workspace at `/owner/trade/commission-invoices`, linked from the commission ledger. These are internal invoice records, not certified tax invoices, and no email delivery, payment collection, transfer, tax calculation or legal compliance is provided.
- Production deployment and authenticated end-to-end verification remain pending.


## Unified Trade audit feed — implementation checkpoint (2026-11-08)

- Extended the existing owner-only `GET /api/platform/audit` feed to combine platform audit logs with buyer/supplier opportunity events, brokerage agreement events, commission ledger events and commission invoice events.
- The unified feed preserves event time, event source, event/resource identifier, actor email, account context and relevant status/note details. It remains read-only, permission-gated by `platform.audit.read`, bounded to at most 100 events, and does not expose private message bodies or supplier contact/source details.
- Updated the bilingual `/owner/audit` page to show the unified Trade lifecycle event stream.
- Added regression assertions that all four Trade event families are included and the query remains bounded.
- The production Render database contains all nine source tables, and the unified read-only SQL query executed successfully against production. Current event counts are platform (excluding repeated bootstrap noise): 3; Trade opportunities: 0; brokerage agreements: 0; commission ledger: 0; commission invoices: 0. The zero Trade counts reflect no real lifecycle records yet, not missing tables.
- Fixed owner-role bootstrap so an already-active assignment is not rewritten or logged on every API startup; the audit feed retains only the latest bootstrap event to prevent historical startup noise from hiding operational events.
- Render deployment for the unified audit API and Web page was verified Live for the initial code commit; subsequent noise-filter and bootstrap-idempotency fixes are deploying. Authenticated owner-session UI testing remains outstanding.


## Authentication and customer-order review checkpoint — 2026-11-08

- Corrected Better Auth production defaults: API base URL now falls back to the deployed Render API URL, and trusted origins include the current deployed WASLA web origin plus localhost for local development. Explicit environment values still take precedence. The purchased custom domain must be added to `BETTER_AUTH_URL` and `BETTER_AUTH_TRUSTED_ORIGINS` when connected.
- Corrected the authentication architecture document: email verification is enabled and required in code, while actual verification/password-reset delivery remains dependent on Resend configuration and a verified sender/domain. No claim of successful external email delivery is made.
- Fixed supplier confirmation review: its locked order query now selects the customer user ID used by the notification insert. Added regression assertions for the selected field and notification recipient.
- Existing customer order history page is present at `/account/orders`; owner order desk remains read-only except for evidence-backed manual supplier confirmation/rejection. Payment, supplier purchase and shipping remain disabled.
- API Render deployment for the auth defaults is confirmed live; the subsequent supplier-review/test update was still deploying at checkpoint time. Authenticated customer/owner end-to-end tests and real email delivery remain outstanding.


## Account, store and communication hardening — 2026-11-08

- Store creation now authorizes the active account membership through the `account.business.update` permission instead of a hard-coded role-name list. This aligns the endpoint with the shared authorization matrix and includes account administrators who hold the permission. Regression test added.
- Product-based private messages now resolve recipients across store-specific owner/admin/manager memberships and account owner/admin/manager memberships. Recipient discovery also searches actual store memberships rather than assuming every store manager is an account member. Regression coverage added.
- Product inquiry recipient routing now includes store administrators and account administrators in addition to store owners/managers and account owners/managers. Regression coverage added.
- Added direct owner-console navigation to WASLA AI, unified audit, Trade commission ledger and commission invoices.
- Store-creation permission update and the owner-console navigation change are deploying; message routing code is deployed live, while the inquiry-routing test/code update is in the current deployment queue. No two-account live browser test has yet been performed.


## Supplier candidate-to-offer safety gate — 2026-11-08

- Strengthened the transactional candidate-to-source-offer link: a linked candidate must already be owner-approved and verified, with explicit supplier identity and exact specification attestations, confirmed direct-to-customer shipping, MOQ exactly one, a future-valid quote, supplier and specification HTTPS evidence, and exact supplier/platform/source URL/price/currency match with the new offer.
- Candidate rows remain locked during validation and linking; duplicate source-offer linkage remains protected by the existing unique constraint. The source offer is still created as `needs_review`; linking does not publish the product or initiate a purchase.
- Added positive and negative validator tests for unapproved, unverified, mismatched, expired, missing-evidence and MOQ>1 candidates.
- Updated the owner source-offer screen to show the link action only after the imported candidate's approved/verified/single-unit conditions are present.
- An intermediate API build failed on a strict TypeScript function signature mismatch; that typing issue was corrected in commit `0226c083f04e703f3c5e67bf0f4ab1e2eac99878`. The corrected API and web deployments were still in progress/queued at the last check; do not mark this checkpoint live until both are confirmed.
- No authenticated owner end-to-end conversion test has been completed yet.


## Official-store pricing hardening — 2026-11-08

- FX timestamps are rejected when older than 24 hours or more than five minutes in the future. The same freshness rule applies to supplier, shipping and additional-cost conversions.
- Added unit tests for fresh, stale, future and invalid FX timestamps. The API build initially caught an ESM/CommonJS test import mismatch; changed the test to dynamic import and the corrected API commit `bcedb18b9e0ad40b8696270d06fae879fe962e01` is confirmed Live.
- Owner pricing preview now distinguishes markup on landed cost from gross margin percentage of sale price.
- Owner pricing UI accepts up to 20 separately itemized cost lines, allowing distinct verified tax, customs, payment-fee and other cost entries. Web deployment was still in progress at the last check.
- No destination tax/customs automation or live FX feed exists. Owners must enter verified destination-specific costs and fresh sourced FX rates; a preview is not a published customer price.


## Destination-scoped landed-cost preview — 2026-11-08

- Pricing preview now requires an explicit uppercase two-letter destination code (for example, `TR` or `US`) and returns that country with the preview result.
- The owner interface collects the destination country before calculation; the owner must enter verified country-specific taxes, customs, payment fees and other costs as separate lines. The system does not infer tax or customs liabilities.
- API commit `aff1297dcb0265dbb3c848649ffe7602479c5b03` and web build for the same branch head completed successfully; Render app logs confirm both services Live at 00:07 UTC on 2026-11-08.


## Supplier-bound official-store pricing preview — 2026-11-08

- Pricing preview now requires a product ID and an approved source-offer ID. The API loads supplier price, supplier currency, shipping cost and shipping currency from the database offer; client-supplied supplier/shipping cost values are ignored.
- Before calculating, the API rechecks offer/product linkage, approved status, available/limited state, direct-to-customer confirmation, supplier identity and specification verification, MOQ=1, shipping cost/currency, unexpired quote, last verification timestamp, and destination-country coverage.
- The owner UI offers only verified, current, single-unit offers that cover the selected destination; supplier/shipping amount and currency fields are read-only and populated from the selected offer.
- API and web deployment for commit `12d9a625bc941044f278b016034ab46a8a56740c` were both confirmed Live by Render (2026-11-08).
- The calculation remains a preview only. Explicit owner price approval and destination-specific public price enforcement are still pending; this feature does not publish or change the catalogue price.


## Owner-approved destination pricing and publication gate — 2026-11-08

- Added persistent, expiring price-preview records and single-use owner approval records per product and two-letter destination country.
- Approval rechecks the current supplier offer inside a transaction and records the approving owner, source offer, destination, currency, price and calculation breakdown in the official-store activity log.
- The public catalogue is destination-first: a customer must select a country; only products with a current active price approval for that country and the same currently verified source offer are returned. Supplier name, source URL and supplier costs are not exposed.
- Customer confirmation requests now require that same active destination approval and snapshot its price/currency alongside the matching offer. Product publication is blocked until at least one current destination-specific approval exists.
- Owner product administration displays currently valid approved prices by destination; legacy product price is explicitly labelled reference-only.
- The unified owner audit feed now includes official-store activity events.
- Render API and web build/deploy checks are still in progress for the latest commits. No authenticated owner/customer end-to-end test has been completed; this is a deployed implementation checkpoint, not a claim that live sales are ready.


## Member-store order request foundation — 2026-11-08

- PR #14 merged to `main` as `2a749f42b8b0d2dafe62f46d42eac8f687cc7578`.
- Added authenticated `GET/POST /api/stores/:slug/orders` and merchant status updates at `PATCH /api/stores/:slug/orders/:orderId`.
- Buyers can submit bounded order requests for active products. The request stores immutable title/SKU/price/currency/quantity snapshots and a bounded buyer note.
- Added idempotency-key handling, buyer-owned order history, account/store permission checks for merchant order visibility and decisions, and audit events written transactionally for merchant status changes.
- Merchant decisions are limited to accepting or rejecting pending requests. No paid, shipped or delivered state is claimed.
- The implementation does not capture payment, reserve/decrement member stock, contact suppliers, purchase goods or trigger fulfilment. Member merchants remain responsible for inventory, payment, fulfilment and shipping under the approved model.
- GitHub Actions run `42484341003` passed API tests, database migrations/constraints, authorization seeding, TypeScript checks, API build and Web build before merge.
- This is an API foundation only. A bilingual buyer/merchant order interface, authenticated two-account end-to-end tests, payment-provider integration and shipping/returns workflows remain outstanding. Render deployment remains blocked by exhausted pipeline minutes, so the merged feature is not yet live on the hosted site.


## Member-store order request interface — 2026-11-08

- PR #15 merged to `main` as `8c8b41e349a22d8c8f7d7eb3dc6ab5d90d0e7de8`.
- Public member-product pages now collect a quantity and submit an authenticated order request to the member store, with an idempotency key to protect against duplicate submissions.
- Added bilingual `/store/:slug/orders` page for buyers to review their own requests and for authorized store/account merchants to review and accept or reject pending requests.
- The UI explains that this is a request workflow, not paid checkout: no payment is collected, no stock is reserved/decremented, and no shipment or supplier purchase is triggered.
- GitHub Actions CI run `42484679521` and API quality run `42484679484` both passed before merge, including API tests, database checks, TypeScript/API build and Web production build.
- Render deployment remains blocked by exhausted pipeline minutes. These merged UI/API changes are not live until deployed and verified on the hosted services. Two-account browser testing and merchant acceptance testing remain outstanding.

## Member-store order request journey — 2026-11-08

- PR #14: authenticated member-store order request API, buyer/merchant scoped reads, merchant accept/reject actions, idempotency support, and transactional audit events.
- PR #15: bilingual product-page order request flow and buyer/merchant order list at `/store/:slug/orders`.
- PR #16: bilingual navigation link from the public member-store page to its order list.
- PR #16 CI and API quality workflows both passed before merge. All three PRs are merged to `main`.
- These are order requests, not paid purchases. They do not collect payment, reserve/decrement stock, contact suppliers, purchase goods, or perform shipping/fulfilment.


## Member-store inventory quantity controls — 2026-11-08

- PR #17 merged to `main` as `bd7b9a09f00cb5056a5adf28dd91afb70be7aee6`.
- Added bilingual inventory quantity input and save controls to the member-store management page.
- Merchants can update their own product stock quantity through the existing permission-protected product API; input must be a non-negative whole number.
- The UI updates the displayed quantity after a successful response. No automatic stock reservation or decrement occurs when a buyer submits an order request; merchant inventory remains merchant-controlled.
- GitHub Actions CI run `42485664972` and API-quality run `42485664976` both passed on the final PR head. This included API tests, database migrations/constraints, authorization seeding, TypeScript checks, API build and Web production build.
- Render deployment remains blocked by exhausted pipeline minutes. The merged inventory controls are not yet live on the hosted site. Merchant/buyer end-to-end browser testing remains outstanding.


## Member-store inventory controls merge verification — 2026-11-08

- PR #17 is merged to `main` as `bd7b9a09f00cb5056a5adf28dd91afb70be7aee6`.
- Final-head GitHub CI run `42485664972` and API-quality run `42485664976` both completed successfully. CI included API tests, database migrations/constraints, authorization seeding, TypeScript checks, API build and Web production build.
- Inventory quantity controls are committed and validated in GitHub, but are not deployed to Render because the workspace has exhausted pipeline build minutes. Do not describe them as live until deployment and hosted verification succeed.


## Buyer cancellation for member-store requests — 2026-11-08

- PR #18 merged to `main` as `c0d7acf79c08615c1ac40c096e9b485890a09217`.
- Final-head API quality run `42486225387` and CI run `42486225384` completed successfully, including API tests, database migrations/constraints, TypeScript checks, API build, and Web production build.
- Buyers can cancel only their own requests while they remain pending merchant review. Merchant accept/reject remains permission-controlled; the existing audit trail records status changes.
- This does not trigger payment, stock changes, supplier purchase, or shipment. The change is merged to GitHub but is not live on Render until deployment succeeds; Render build minutes remain exhausted.


## Member-store request workflow updates — 2026-11-08

- PR #18 merged as `c0d7acf79c08615c1ac40c096e9b485890a09217`: a buyer may cancel only their own request while it is pending merchant review. CI and API quality checks passed, including the web production build.
- PR #19 merged as `4541b1ee9a96ee4fba0c70d49fed89438d065121`: merchants may add an optional bilingual note (up to 2,000 characters) when accepting or rejecting a pending member-store request. The note uses the existing validated API field and audit event. Both API quality and CI workflows passed, including the web production build.
- These remain request-management features only. No payment, stock reservation/decrement, supplier purchasing, shipping, or refunds are triggered. The commits are on GitHub `main`; Render deployment is still pending because pipeline build minutes are exhausted.


## Member-store order notifications — 2026-11-08

- PR #20 merged to `main` as `56358139b7dfe5281e3245462ee7edadd4892992`.
- When a buyer submits a member-store order request, the API creates in-app notifications in the same transaction for active store/account members holding the relevant order-read or order-manage permissions; the buyer is excluded from this recipient set.
- When an authorized merchant accepts or rejects the request, the buyer receives an in-app notification. Buyer cancellation does not notify the cancelling buyer.
- The notification inbox copy is bilingual. Regression tests cover manager recipient filtering and buyer notification on merchant decision.
- Final-head GitHub API-quality run `42487629390` and CI run `42487629273` both passed. CI includes API tests, migrations/constraints, authorization seeding, TypeScript checks, API build and Web production build.
- This is in-app notification persistence only; no external push/email delivery is claimed. Render deployment remains blocked by exhausted pipeline build minutes, so PR #20 is merged to GitHub but not live on the hosted services. Hosted two-account verification remains outstanding.


## Member-store cancellation notifications — 2026-11-08

- PR #21 merged to `main` as `d0ef51c2af51fe925b46b9e9cab24288073defb3`.
- When a buyer cancels their own member-store request while it is pending merchant review, active store/account members with order-read or order-manage permissions receive an in-app notification in the same transaction as the status change and audit event. The buyer is excluded.
- Existing buyer cancellation eligibility and merchant permissions are unchanged. No payment, stock reservation/decrement, supplier purchase or shipping is triggered.
- Final-head GitHub CI run `42488876434` and API-quality run `42488876367` both passed, including API tests, migrations/constraints, TypeScript checks, API build and Web production build.
- Notifications remain in-app only; external push/email delivery and hosted two-account verification remain outstanding. Render deployment is still blocked by exhausted pipeline build minutes, so this change is merged to GitHub but not live on hosted services.


## Notification-center copy clarification — 2026-11-08

- PR #22 merged to `main` as `9e96528cf6b706345dd745ef6a0f61772f6d2ef7`.
- Updated the Arabic and English notification-center introduction to explicitly include member-store order updates as well as official-store updates.
- No API, authorization, notification delivery or order-state behavior changed.
- Final-head CI run `42489226922` and API-quality run `42489226826` both passed; CI included API tests, database migrations/constraints, TypeScript checks, API build and Web production build.
- The copy update is merged to GitHub; Render deployment remains blocked by exhausted pipeline build minutes, so it is not yet live on the hosted site.


## Merchant order stock snapshot visibility — 2026-11-08

- PR #23 merged to `main` as `5c846d43e6a14e7d18906c6b177760533821316a`.
- Authorized merchant order-review screens now show the stock quantity recorded when the buyer submitted the request, labelled as a reference-only historical snapshot. Buyers do not see this internal merchant information.
- No current inventory is inferred from the snapshot, and no stock reservation or automatic decrement is introduced.
- Final-head GitHub CI run `42489437709` and API-quality run `42489437713` both completed successfully. CI included API tests, migrations/constraints, authorization seeding, TypeScript checks, API build and Web production build.
- The change is merged to GitHub but is not live on Render while pipeline build minutes remain exhausted. Hosted merchant/buyer verification remains outstanding.


## Notification access regression coverage — 2026-11-08

- PR #24 merged to `main` as `6f1c76de87e000fa7033ff7464aea404fd21fc55`.
- Added API regression tests proving unauthenticated requests cannot read private in-app notifications and do not trigger private database queries.
- Added coverage that unsupported HTTP methods are rejected before session or database access.
- API-quality run `42489957996` and CI run `42489957877` both completed successfully. CI covered shared-package tests/type checks, API tests, migrations, authorization seeding, database constraints, TypeScript checks, API build, and Web production build.
- Tests only; no runtime behavior or database schema changed. This merged commit is on GitHub and is not yet deployed to Render because pipeline build minutes remain exhausted.


## Notification open/read reliability — 2026-11-08

- PR #25 merged to `main` as `3f819b376febc4cacdcf235b9f31d77d05a9ce04`.
- Opening an unread notification now waits for the mark-as-read request before navigating to its internal destination.
- The notification center now surfaces network/server failures instead of silently ignoring them and updates the unread count after a successful read.
- Final-head CI run `42490606318` and API-quality run `42490606208` both completed successfully. CI included shared-package checks, API tests, migrations/constraints, authorization seeding, TypeScript checks, API build and Web production build.
- UI-only change; no database schema, permissions, or order/payment behavior changed. The commit is merged to GitHub but is not live on Render because pipeline build minutes remain exhausted.


## Notification mark-all-read feedback — 2026-11-08

- PR #26 merged to `main` as `d1923c5ff2166f1ce530e562132da17e59d4e16e`.
- The notification center prevents duplicate mark-all-read submissions, displays a bilingual in-progress label and disables the action while the request is running.
- Network/server failures now produce a bilingual error message, and the loading state is reliably reset.
- Final-head CI run `42490860737` and API-quality run `42490860638` both completed successfully. CI covered shared-package tests/type checks, API tests, migrations, authorization seeding, database constraints, TypeScript checks, API build and Web production build.
- UI-only change; no API, database, permissions, or order/payment behavior changed. The change is merged to GitHub but is not live on Render because pipeline build minutes remain exhausted.


## Notification navigation failure handling — 2026-11-08

- PR #27 merged to `main` as `1b9f0db49216d1d64e4ca4801eb2f50030ba5ea3`.
- Opening an unread notification now navigates only after the mark-as-read request succeeds. If the request fails, the user stays in the notification center and sees the existing bilingual error feedback.
- Already-read notifications continue to open directly.
- Final-head CI run `42491533006` and API-quality run `42491532984` both completed successfully. CI covered shared-package tests/type checks, API tests, migrations, authorization seeding, database constraints, TypeScript checks, API build and Web production build.
- UI-only change; no API, database, permissions, or order/payment behavior changed. The change is merged to GitHub but is not live on Render because pipeline build minutes remain exhausted.

## Brokerage agreement authorization regression coverage — 2026-11-08

- PR #28 merged to `main` as `9dd342f7a2b366e9db38820af2a657b2024f9a0c`.
- Added API regression coverage proving unauthenticated requests cannot access brokerage agreements and users outside the buyer/supplier business accounts cannot accept terms.
- Added coverage that the first party's acceptance leaves the agreement pending until the other party accepts; the test also guards against payment execution in this acceptance path.
- Final-head API-quality run `42492171109` and CI run `42492171125` both completed successfully. CI included shared-package tests/type checks, API tests, migrations, authorization seeding, database constraints, TypeScript checks, API build and Web production build.
- Tests only; no runtime behavior, schema, payment, or permission rules changed. This is merged to GitHub `main` but is not live on Render because pipeline build minutes remain exhausted.
- Remaining trade verification: add explicit regression cases for the second party's acceptance and activation, rejection, expiry, inactive account membership, and account members lacking trade permission; then perform hosted two-account verification after deployment is possible.

## Brokerage agreement lifecycle regression follow-up — 2026-11-08

- Follow-up tests were added for second-party acceptance and activation, rejection, expiry handling, and inactive account/member authorization.
- The initial test run exposed an assertion-order issue in the rejection test; this was a test expectation issue, not a production behavior change.
- PR #29 corrected the test to assert the agreement status update before the audit-event insert. It merged to `main` as `8b7b5f65f4697b8d71d3e46ef0b41636c1f518ca`.
- Final-head WASLA CI run `42492922203` and API-quality run `42492922186` both completed successfully. CI covered shared-package tests/type checks, API tests, migrations, authorization seeding, database constraints, TypeScript checks, API build and Web production build.
- Test-only change; no runtime behavior, schema, authorization, payment, or order behavior changed.
- Remaining: add explicit coverage for an active account member who lacks the required trade permission, then complete hosted two-account verification after Render deployment is possible. Render pipeline build minutes remain exhausted; this commit is not live on hosted services.


## Trade permission regression coverage — 2026-11-08

- PR #30 merged to `main` as `ef6250208bb8d7f93f7590390cb73322dd78b637`.
- Added an API regression test proving an active account member without `account.trade.create` is denied with 403; the test verifies permission-scoped authorization, transaction rollback and database-client release.
- Final-head API-quality run `42493219799` and CI run `42493219533` both completed successfully.
- Test-only change; no production behavior, schema, payment, or order flow changed.
- The merged commit is on GitHub but is not live on Render because pipeline build minutes remain exhausted. Hosted two-account verification remains outstanding.


## Brokerage agreement read authorization hardening — 2026-11-08

- PR #31 merged to `main` as `18d4e81bbb11f9a5edf07a339043b574ed4b6ff5`.
- Agreement detail reads and account-scoped agreement listings now require both active account status and active membership, in addition to the existing `account.trade.read` permission.
- Added regression tests for detail and list access when the account is inactive.
- Final-head API-quality run `42493654320` and CI run `42493654345` both completed successfully.
- No schema, payment, or order behavior changed. This commit is merged to GitHub but is not live on Render while pipeline build minutes remain exhausted. Hosted two-account verification remains outstanding.

## Trade opportunity list authorization hardening — 2026-11-08

- PR #32 merged to `main` as `a586cad7af4badffa20bd0aa25b115749f637e02`.
- Member-facing opportunity listings now require an active account, active account membership, and the existing `account.trade.read` permission.
- Added regression coverage for inactive-account authorization and unauthenticated access without querying private opportunity data.
- Final-head API-quality run `42493941527` and CI run `42493941511` both completed successfully. CI covered shared-package tests/type checks, API tests, migrations, authorization seeding, database constraints, TypeScript checks, API build and Web production build.
- No payment, supplier outreach, or order behavior changed. The commit is merged to GitHub but is not live on Render because pipeline build minutes remain exhausted. Hosted two-account verification remains outstanding.


## Trade opportunity review notifications — 2026-11-08

- PR #33 merged to `main` as `bfc2f0b42c0c66f474390e2c3c4a7cc99f21f94d`.
- Platform-owner review decisions for buyer requests and supplier offers persist the existing decision event and create an in-app notification for the original submitter in the same database transaction.
- Arabic and English notification titles and decision text cover approval, rejection and closure; the optional review note is included in the notification.
- Review updates now apply only while the opportunity is `pending_review`, preventing a second decision, duplicate event and duplicate notification after the first decision.
- Added API regression tests for all three outcomes and for rejecting a repeated decision without creating another event or notification.
- Final-head WASLA CI run `42497649973` and API-quality run `42497649966` both completed successfully.
- The notification uses the existing in-app `trade_deal` notification category and links to the Trade workspace. This does not add email or push delivery.
- Merged to GitHub `main`; not deployed to Render because pipeline build minutes remain exhausted. Hosted two-account verification remains outstanding.


### Latest trade-review checkpoint — 2026-11-08

- PR #33 (`bfc2f0b42c0c66f474390e2c3c4a7cc99f21f94`) merged: opportunity submitters receive an in-app notification after an owner records an approval, rejection or closure. Decision/event/notification writes share the review transaction.
- PR #34 (`994fcca26fb8c91ab6ff040d60d7b505a5958c2f`) merged: owner-only API and bilingual console history show the latest 100 final opportunity review decisions. Unauthorized and unauthenticated access are covered by API tests.
- Both PRs passed WASLA CI and API Quality checks before merge. These code changes are in `main`, not yet verified on the hosted Render deployment because build minutes are exhausted. Do not describe them as live.


## Brokerage agreement party notifications — 2026-11-08

- PR #35 merged to `main` as `df86ffe58fe71f5849461200933c4e9e8ea8f0f2`.
- Buyer and supplier opportunity submitters are notified when a brokerage agreement is prepared for acceptance; the other party is notified when one party accepts or rejects; both parties are notified when the agreement becomes active.
- Notifications are created in the same database transaction as the agreement/event updates and link to the internal Trade agreements workspace.
- API regression tests cover first acceptance, second acceptance/activation and rejection notifications. Final-head API Quality run `42499043998` and WASLA CI run `42499044079` both completed successfully, including API tests, TypeScript checks, API build and Web production build.
- This is in GitHub `main`; it is not deployed or hosted-verified on Render because pipeline build minutes remain exhausted. No trade funds, escrow or payments are collected by this workflow.


## Brokerage commission invoice lifecycle regression coverage — 2026-11-08

- PR #36 merged to `main` as `cb1c92a8c5c5e140688ffc8607f01381f438ca82`.
- Added seven API regression tests for invoice authentication, numbered draft creation and commission amount snapshots, payer-party validation, invoice-to-ledger synchronization on issue, HTTPS payment evidence, blocking payment of drafts, and restoring a commission entry to recorded when an issued invoice is cancelled.
- Added the new test file to the API test script. Final-head API Quality run `42499320588` and WASLA CI run `42499320600` both completed successfully. CI covered API tests, migrations, authorization seeding, database constraints, TypeScript checks, API build and Web production build.
- Test coverage only; no runtime or database behavior changed. Still pending: dedicated commission-ledger API tests, authenticated owner end-to-end testing and hosted verification after Render deployment is available.


## Commission ledger and invoice state-boundary hardening — 2026-11-08

- PR #37 merged to `main` as `0d1dacd6eb3f2eb3c91c18dbdfd3016bfa411050`.
- The commission ledger can no longer mark entries invoiced or paid directly. Those transitions are now controlled by the dedicated invoice lifecycle.
- Waivers require an owner reason and are allowed only for a recorded entry with no open or paid invoice. The bilingual ledger UI reflects this boundary and no longer offers direct paid/invoiced controls.
- Added API regression coverage for unauthenticated access, blocking direct invoice/payment state changes, required waiver reasons, open/paid invoice protection and waiver event history.
- Final-head API Quality run `42499573576` and WASLA CI run `42499573311` both completed successfully, including API tests, TypeScript checks, API build and Web production build.
- Merged to GitHub `main`; not deployed or verified on Render because pipeline build minutes remain exhausted. No payment collection or funds movement was added.


## External supplier import provenance hardening — 2026-11-08

- PR #38 merged to `main` as `1cb7258fa60b18d135160f8e2680f2a2a05fcb59`.
- The normalized ingestion adapter (`merchant_feed` or `shopify`) is now stored separately from the actual source platform (for example, Alibaba.com), so sourcing candidates retain correct provenance.
- Naming an external source platform requires an approved owner-scoped data-source registry entry matching that platform. Unregistered external platforms are rejected before import.
- Added API regression coverage for missing approval and an approved Alibaba-labelled merchant-feed import. All API tests and builds passed in API Quality run `42499828765` and WASLA CI run `42499828796`; CI also passed migrations, database constraints, TypeScript checks and Web production build.
- This does not implement a live Alibaba API connector or marketplace crawler. No scraping, publication or purchasing was added; imported candidates remain unverified and owner-review-only.
- Merged to GitHub `main`; hosted deployment verification remains pending because Render build minutes are exhausted.


## Approved external marketplace import UI — 2026-11-08

- PR #39 merged to `main` as `d3d0047a199292a892832e85da5f14375598aec8`.
- The bilingual owner source-offers workspace now separates ingestion format (Shopify or normalized merchant feed) from the original marketplace/platform name.
- Approved data-source registry entries are selectable across providers; choosing one sets the original platform and registry ID together. External marketplaces require an approved registry record, enforced server-side by PR #38.
- The UI explicitly states that this workflow imports owner-provided authorized data; it does not crawl or connect to Alibaba or any marketplace automatically.
- WASLA CI run `42500024539` and API Quality run `42500024516` passed, including API tests, TypeScript checks, API build and Web production build.
- PRs #38 and #39 are merged to GitHub `main`; Render deployment and owner-side live import verification remain pending. No marketplace credentials, scraping, purchases or public product publication were added.


## AI product-draft safety regression coverage — 2026-11-08

- PR #40 merged to `main` as `33a4209ee13c7642ef78ac46afbd041810c18729`.
- Added API tests for platform-owner authorization, owner pause control, missing Gemini secret, valid Gemini function-call output, and rejecting free-form/invalid model responses before database writes.
- Successful draft path is verified to insert a private `draft` product with a zero-value USD placeholder and a transactional audit event; supplier, stock, shipping, image rights, purchase and payment are not invented or created.
- API Quality run `42500594606` passed API tests and API build. WASLA CI run `42500594605` passed shared tests/typecheck, API tests, migrations, authorization seed, database constraints, API TypeScript/build and Web production build.
- Gemini secret and hosted runtime remain unconfigured/unverified; changes are merged to GitHub `main` but not deployed to Render while build minutes are exhausted.


## Official-store customer privacy regression coverage — 2026-11-08

- PR #41 merged to `main` as `09d9e5ec72cb1f4c21cde74333d118bfa4f7b177`.
- Strengthened customer order-history tests to verify the query is scoped to the authenticated customer and excludes supplier names, source platform, supplier costs, supplier order URLs and supplier tracking URLs.
- The customer response payload is also checked for these private supplier/source fields; supplier operational details remain confined to the owner-side order desk.
- Final-head WASLA CI run `42500811962` and API Quality run `42500812016` both completed successfully.
- Test-only change; no runtime behavior or schema changed. Merged to GitHub `main`; not deployed or hosted-verified on Render because pipeline build minutes remain exhausted.


## Official-store supplier review idempotency regression coverage — 2026-11-08

- PR #42 merged to `main` as `4dd87678bd2f570bbbf4ecf8e2c3b8e9d3a3d3e7`.
- Added regression coverage proving a supplier confirmation request that has already been decided cannot receive a second conflicting review.
- The repeated review returns HTTP 409, rolls back the transaction, creates no duplicate notification and releases the database client.
- Final-head WASLA CI run `42502446786` and API Quality run `42502446958` both completed successfully. CI passed shared/API tests, migrations, authorization seed, database constraints, TypeScript checks, API build and Web production build.
- Test-only change; no runtime behavior, schema, payment, procurement or fulfilment behavior changed. Merged to GitHub `main`; Render deployment and hosted owner/customer verification remain pending while pipeline build minutes are exhausted.


## Official-store expired supplier confirmation regression coverage — 2026-11-08

- PR #43 merged to `main` as `6bedbcf556006676070ca5cc6f750ce422bc190d`.
- Added regression coverage for the explicit `expired` supplier-confirmation decision.
- Confirms the request is recorded as `expired` (not `rejected`), closed safely, customer notified, and payment/purchasing remain disabled.
- Final-head WASLA CI run `42502623751` and API Quality run `42502623750` both passed.
- Test-only change; no runtime behavior or schema changed. Render deployment and hosted verification remain pending due exhausted build minutes.


## Official-store final customer quote decision regression coverage — 2026-11-08

- PR #44 merged to `main` as `fee02dab1e4322e581f6b495073267f97b88c708`.
- Added handler-level regression tests for customer ownership isolation (another customer's quote returns 404), rejection of duplicate decisions (409 with rollback and no event), expiry of overdue quotes (expired status and system event), and acceptance of a pending unexpired quote.
- Acceptance is explicitly verified to keep `paymentEnabled: false` and `supplierPurchasePlaced: false`; the event type is checked through its parameterized SQL value.
- Final-head WASLA CI run `42506039900` and API Quality run `42506039977` both passed.
- Test-only change; no runtime behavior or schema changed. Merged to GitHub `main`; Render deployment and hosted customer/owner verification remain pending while build minutes are exhausted.


## Official-store final quote issuance safety regression coverage — 2026-11-08

- PR #45 merged to `main` as `14e1b058fe7fe5fd260f14f7d888322514ad03c7`.
- Added handler-level tests verifying platform management authorization before database access, supplier reconfirmation before quote issuance, exact currently approved/verified supplier offer validation including direct-to-customer destination-country shipping, and protection against replacing an unexpired customer-pending quote.
- Successful issuance test verifies customer notification and that payment and supplier purchasing remain disabled.
- Final-head API Quality run `42506482225` and WASLA CI run `42506482264` both passed.
- Test-only change; no runtime behavior or schema changed. Merged to GitHub `main`; Render deployment and hosted owner/customer verification remain pending while build minutes are exhausted.


## Mobile foundation checkpoint — 2026-11-09

- Added the initial Expo SDK 58 / React Native 0.88 workspace at `apps/mobile`, with Android package and iOS bundle identifier `com.wasla.app`.
- Added bilingual Arabic/English starter UI and a typed API client for the public official-store catalogue. The app requests destination-specific catalogue data from `/api/official-store/products?country=XX` using the configured WASLA API base URL.
- The mobile workspace is source-code foundation only. No dependency installation, TypeScript check, Android/iOS build, device test, authenticated session flow or store submission has been completed.
- Next mobile sequence: validate dependency graph and typecheck; implement supported secure Better Auth Expo session storage; add authenticated endpoint clients and navigation; then implement screens and push notifications before EAS builds and physical-device QA.
- Current Render deployment remains blocked by workspace build-pipeline minutes. Do not repeatedly trigger hosted builds or enable paid minute purchases without the owner's approval.


## Mobile foundation checkpoint — 2026-11-09 (continued)

- GitHub Actions completed successfully for the authenticated mobile business-account/store API client commit `9d63bf70e9300bd0daccad0a347958b338472c9b`.
- Added `apps/mobile/src/BusinessHub.tsx`, a bilingual account/store management screen, and mounted it in the signed-in app flow.
- The screen uses existing server contracts: account types company/supplier/manufacturer/trader/brand, and store creation tied to a selected business account. Server-side authentication and permission checks remain authoritative.
- UI integration CI runs were still pending when this checkpoint was written. Do not treat the new screen as validated until those runs complete successfully.
- No Render deployment, Expo build, physical-device test, or live authenticated end-to-end test was performed.


## Mobile member commerce checkpoint — 2026-11-09

- The profile/business hub UI repair and member product-management UI/API integration passed both GitHub Actions workflows on commit `23d16893e1656773f792fad4e1f946d5653f9696` (runs `42543361925` and `42543361958`).
- The mobile member product screen supports listing products, creating drafts, and activating/deactivating products through the existing authenticated store-product routes. Product creation validates price, currency, and stock; server-side permissions remain authoritative.
- Added `apps/mobile/src/store-orders.ts` for the existing authenticated member-store order GET/PATCH routes.
- Extended the bilingual BusinessHub screen with order loading and merchant accept/reject actions. The server sends the buyer a notification when the merchant reviews an order; the mobile client does not bypass the server's order-state or permission checks.
- GitHub Actions for the order client and UI integration are running on commit `de23f2984c76f2c82245ef7557245f3d4d7f5924`; do not mark this checkpoint validated until both workflows finish successfully.
- This is source-code integration only. No live account/order E2E, physical-device test, Expo Android/iOS build, Render deployment, or store submission has been performed. Render remains blocked by the workspace build-pipeline minute limit; do not enable paid usage without owner approval.


## Mobile buyer storefront and order-request checkpoint — 2026-11-09

- Added `apps/mobile/src/MemberStorefront.tsx` and mounted it in the signed-in mobile app. Buyers can enter a member-store slug, load its public store/catalogue, select quantities, add a note, and submit a member-store order request.
- The request uses the existing authenticated `POST /api/stores/:slug/orders` contract and an idempotency key. The UI confirms the order number and clearly states that the request awaits merchant review; it does not collect payment or reserve stock.
- The existing BusinessHub remains the merchant-side workflow for reviewing and accepting/rejecting member-store requests.
- Final-head GitHub Actions on commit `48501b28f3f44c6edf1e448595c822e3ef10dc29` both passed: WASLA CI run `42545343826` and API quality run `42545343839`.
- CI success validates the repository checks, not a live mobile session or hosted deployment. Expo Android/iOS builds, physical-device QA, hosted two-account E2E, push notifications, checkout/payment, shipping/tracking, returns/refunds, and store submission remain outstanding.
- Render deployment remains blocked by exhausted workspace pipeline minutes. No paid minute purchase or spend-limit change was made.


## Mobile registration checkpoint — 2026-11-09

- Added bilingual email/password registration UI to `apps/mobile/App.tsx`, including the six API-supported account types: buyer, company, supplier, manufacturer, trader, and brand.
- Registration submits the required `registrationType` and selected `preferredLocale` to Better Auth, then displays a check-your-email confirmation. Existing sign-in remains available.
- Updated the mobile README with the required production email/auth environment configuration and verification testing requirements.
- GitHub Actions runs for the mobile registration change are still in progress at container initialization; this change is not marked as CI-verified yet. Physical-device registration, email delivery, deep-link verification, and session tests remain outstanding.


## Mobile password recovery checkpoint — 2026-11-09

- Added a bilingual "Forgot password?" action to the mobile sign-in screen. It requests a reset email through Better Auth and uses the existing web app reset page as the completion destination.
- Added `EXPO_PUBLIC_WASLA_WEB_URL` to the mobile environment example, alongside the API URL setting.
- Confirmed the web app already contains `/forgot-password` and `/reset-password` pages; password entry and token completion remain on the existing web flow rather than pretending native deep-link completion is implemented.
- CI for the registration checkpoint: API quality checks passed. Mobile workflow passed on the prior pre-registration checkpoint; latest registration/password-reset mobile workflow is still queued/in progress and must pass before marking these latest mobile changes verified.
- Actual email delivery, hosted deployment, and end-to-end reset link test remain pending.


## Mobile consolidated feature checkpoint — 2026-11-09

This checkpoint supersedes the earlier mobile notes above where they describe features as not yet implemented. Those earlier entries are retained as historical progress records.

- Current mobile source includes bilingual authentication/registration/password-reset request, profile editing, business-account and member-store management, member product management, buyer storefront/order requests, merchant order review, private messaging, notifications, and trade-opportunity screens.
- Current integration commit observed in GitHub Actions: `ad8eb006a03f919b60a02cb34d8efe49bccb1162`; WASLA CI run `42599440993` completed successfully. API quality run `42599440981` was previously reported successful; verify fresh workflow state before release.
- Refreshed `apps/mobile/README.md` to describe the implemented source features and the remaining release gates.
- Still not verified: EAS Android/iOS build, physical-device launch, real email delivery and verification, live two-account end-to-end flows, push notifications, native image picker/upload, payment/checkout, and production store submission.
- Member-store order requests still do not collect payment or reserve stock. Official-store sourcing remains separate and must keep supplier identities, supplier URLs, sourcing notes and internal costs private from customers.
- Render deployments remain blocked by exhausted build-pipeline minutes. No paid minutes or EAS build were triggered.


## Mobile media and push readiness review — 2026-11-09

- Repository tree review found no dedicated object-storage adapter, signed-upload endpoint, media service, Expo push-token registration endpoint, or native push-delivery integration.
- The existing profile API accepts an HTTPS avatar URL or a base64 image data URI and stores the reference in the `profiles.avatar_reference` column. This is a compatibility fallback, not a scalable media-storage architecture; do not expand base64/database image storage as the long-term upload solution.
- The current notification API is an in-app notification inbox (list/read/read-all). It does not register devices or deliver operating-system push notifications.
- No image-picker or push-notifications Expo package is currently present in `apps/mobile/package.json`; no app icon/splash asset files are present in the mobile workspace.
- Safe implementation requires selecting/configuring an object-storage provider and private credentials before signed uploads can be implemented. Push delivery requires an Expo project/EAS project identity, device-token table/API, consent flow, and delivery/error handling. Do not invent credentials or expose storage secrets in the mobile bundle.
- Next implementation gate: confirm storage provider/credentials and Expo project ownership/configuration; then implement signed upload and push registration as separate tested server/mobile changes. No provider, account, spend or build has been created by this review.


## API profile regression and privacy checkpoint — 2026-11-09

- Added `apps/api/src/profile.test.mts` with coverage for authentication, per-user profile scoping, malformed JSON, avatar URL validation, and authenticated profile updates.
- Added the profile regression suite to the API test command in `apps/api/package.json`.
- Malformed JSON sent to `PATCH /api/profile` now returns HTTP 400 with a safe validation message rather than HTTP 500.
- GitHub Actions verification for commit `83a7c63e985d415e014b4759a889fc483d28969f`: **WASLA API quality checks — success**; **WASLA CI — success**. This confirms automated tests/build/type checks only; it does not replace real device, live email, payment, or production deployment tests.
- Reviewed public member catalog projections and official-store customer order responses: public catalog selects only customer-facing product/store fields and does not select supplier names, supplier costs, or source-offer references; customer order list/create responses do not return supplier identity or supplier cost fields. Internal supplier sourcing data remains in protected server/database workflows.
- Outstanding: external image storage and native image picker; push delivery; live email verification/reset test; Android/iOS EAS builds and physical-device tests; payment/shipping integrations and end-to-end production verification.


## Notification action safety checkpoint — 2026-11-09

- Added regression tests for notification action URLs: external HTTPS URLs, protocol-relative URLs, JavaScript URLs, and backslash-based host confusion are rejected before database insertion; a valid internal application path is accepted.
- The notification regression suite passed in CI (10 tests in the suite at the time of the run).
- Corrected TypeScript-only test typing issues discovered by the first CI attempt. Latest verified commit: `95c2179354070f28f29a1a750041931534464300`.
- GitHub Actions: **WASLA API quality checks — success** (run `42601289203`); **WASLA CI — success** (run `42601289246`).
- These checks verify repository tests, type checks, and builds. They do not yet constitute live email/push delivery, mobile device, payment, shipping, or production end-to-end verification.


## Official-store payment, procurement and fulfilment boundary review — 2026-11-09

- Reviewed `official-store-customer-orders.mts`, `official-store-order-review.mts`, `official-store-final-quotes.mts`, `official-store-pricing.mts`, `official-store-orders.mts`, and their handler-level regression suites.
- Confirmed the current sequence is an inquiry and approval workflow only: customer request → owner evidence-backed supplier reconfirmation → owner issues a time-limited final quote → customer accepts/rejects. Acceptance records a decision and notification only.
- Confirmed no payment provider checkout/session, signed payment webhook, payment capture/refund action, supplier purchase API/action, shipment booking, carrier integration, or customer tracking update workflow is implemented. The owner order desk is explicitly read-only; payment and supplier-purchase states remain disabled/not placed.
- Customer request history returns customer-facing product, quote and status fields only; supplier identity, source platform, source URLs, internal costs and supplier tracking/purchase references remain excluded from customer responses. Supplier operations remain owner-only.
- Important launch boundary: do not advertise the official store as paid checkout, completed fulfilment, or live shipment tracking. Before commercial launch, implement and test a compliant payment provider/webhook flow, idempotent supplier procurement after verified payment, shipment/tracking events and customer-safe status updates, plus cancellation/returns/refunds/disputes and jurisdiction-specific disclosures.
- Found and fixed a monetary precision validation gap in final quote issuance. Precision now follows the ISO currency's minor-unit digits (for example JPY=0, USD=2, KWD=3); values with excess precision are rejected rather than silently rounded. The initial two-decimal-only guard was superseded because it would incorrectly reject valid zero- and three-decimal currencies. Added regression coverage for USD, JPY and KWD.
- Commits: `35f73243666363e2232741218e1f8136b76fe42e` (API validation fix), `4dfec4bfb8ef98583c2790ccee18f475791d2dec` (precision regression test).
- WASLA CI passed on both commits (runs `42603218312` and `42603225014`). API Quality was still running/queued at the time of this note (runs `42603218521` and `42603224633`); do not mark the final quote precision change fully verified until the latest API Quality run completes successfully.
- No Render deployment, paid service change, payment provider, supplier purchase, shipping integration or EAS build was initiated.

## Official-store customer response privacy and currency precision — 2026-11-09

- Extended customer order-history regression coverage to ensure provider payment references and internal supplier procurement references/status are not selected or returned to customers. The owner-only order desk remains the private operational view.
- Final quote amount validation now uses the currency's minor-unit precision rather than assuming every currency has two decimal places. Regression cases cover JPY (0), USD (2), and KWD (3) decimal precision, plus excess-precision rejection.
- Relevant commits: `5dcbd27a3eb9948ed06bada2cce4f503616faabd` (customer privacy tests), `b69d5383839d706e867f9f566db8f8e774e3bde4` and `72a9b43d9f6fc91a769d8606fc012ed538736ee1` (currency precision implementation/tests), `bfaf9b30d810eaa5951a8c92f6e9c0b6f9be049b` (test call-site correction).
- Final-head CI/API Quality checks are queued or running; verify the latest head before treating this checkpoint as passed.
- No payment integration, procurement, shipment booking, Render deployment, paid spend or EAS build was enabled.


## Mobile buyer member-store order management — 2026-11-09

- Added a typed buyer cancellation client for pending member-store order requests. The API only permits cancellation by the original buyer while the request remains pending.
- The mobile member-store storefront now lets signed-in buyers load their own requests for the selected store, view bilingual status and subtotal, and cancel a pending request.
- The storefront filters the shared store-order response by the authenticated buyer ID before displaying buyer requests.
- Submission confirmation is preserved after refreshing the request list.
- API tests and API build passed on the prior revision (192 tests). The tuple-spread issue in the mobile status-label helper was corrected, and both WASLA CI and API quality checks passed on commit c5534f712042e096b688254ea897fee6b4775a9c.
- A subsequent storefront-switching fix clears the previous store's products, buyer requests, quantities, and note when loading another store; CI for that final UI cleanup is queued.
- No payment is collected, no inventory is reserved, and no deployment or paid build was triggered for this checkpoint.

## Public member-store discovery API — 2026-11-09

- Added `GET /api/public/stores` for a public directory of active member stores, with optional text search (`q`) and two-letter country filter (`country`).
- The directory returns a maximum of 50 active stores, their public business description/site, country, and count of active products. It does not return supplier identities, sourcing references, supplier costs, or procurement links.
- Added API tests for active-store filtering, bounded results, public-field privacy, country validation, and GET-only behavior.
- GitHub Actions validation for this checkpoint is pending; do not treat the directory as production-verified until both API quality and main CI pass.

- Mobile buyer storefront now includes a bilingual searchable directory for active member stores. Buyers can search by store/business name, see active product counts and country, then open a selected store without manually knowing its slug. The directory UI uses only the public directory response; request/order flow remains unchanged.
- The API directory checkpoint and the mobile directory UI both require the latest GitHub CI/API quality runs to pass before being considered verified.

- Improved the mobile member-store directory with an optional two-letter country filter (for example, TR) and a clear empty-state hint. The UI validates the country code before calling the already-tested public directory endpoint.
- CI and API quality checks are pending for this small mobile UX update.

- Follow-up storefront polish: corrected the introductory copy to describe store discovery rather than requiring a slug, and displayed the public business description in each directory result. No supplier-only fields are added to the customer view.
- The previous country-filter checkpoint passed both WASLA CI and API quality checks. This copy/UI polish is awaiting its own CI run.

## Member-store order currency precision — 2026-11-09

- Member-store order totals are now calculated with integer minor units (BigInt), not floating-point multiplication and unconditional two-decimal rounding.
- The currency's ISO fraction digits are determined through `Intl.NumberFormat`: e.g. USD=2, JPY=0, KWD=3.
- Orders reject unsupported currencies and prices with excess fractional digits; persisted subtotal and audit metadata use the correct currency precision.
- Added API tests for USD, JPY, KWD totals and invalid JPY fractional precision.
- Final-head verification completed successfully on commit `f83fcb070901fed3447108240bff1dd3bbd1abed`: WASLA CI run `42609797066` and API Quality run `42609796915` both succeeded, including API tests/build, mobile TypeScript checks, and Expo public app-config validation.
- Render Web and API auto-deploy attempts for the latest main commit failed with the workspace `pipeline_minutes_exhausted` limit. This is a hosted build-capacity block; the successful GitHub checks do not mean the latest code is live on Render.
- No paid build minutes, automatic purchases, or service-plan changes were enabled.


## Member-store order lifecycle — integrated implementation (2026-11-10)

The following integration history is superseded by the completed merge of PRs #51–#61 into `main`. The earlier draft/branch-only statements below are historical snapshots and must not be read as the current repository state.

### Implemented code foundations now merged

- Merchant shipment-detail entry and buyer-only receipt confirmation, with transactional notifications and server-side order-state checks.
- Verified-purchase reviews, review edit history, buyer reports/appeals, seller responses and platform moderation controls.
- Buyer order complaints, merchant responses, moderator decisions and append-only order event history.
- Normalized shipment and delivery-evidence records, plus internal carrier-webhook signature verification and provider-neutral event normalization.
- Buyer return/exchange requests, merchant approval/rejection, versioned store return-policy snapshots and support-escalation records.
- PostgreSQL schema integration checks, idempotent bootstrap behavior and database constraints/triggers.
- Inventory commitment when a merchant accepts an order; buyer or merchant cancellation before shipment with guarded inventory restoration.
- Optional restocking after a physical return is received, and immutable product/quantity snapshots for partial returns.

### Verification and operational boundaries

- PRs #51–#61 are merged into `main` through commit `4167fbefd5faf9d84b9230d0edb6a31d47572fdd`.
- PR #62 reconciled the implementation-status document. PR #63 recorded successful post-merge CI and was subsequently merged; current main commit at this checkpoint is `462468f32abbbbb1a3b6914a3dd6fa4cf1fed7c7`.
- The two post-merge workflows on the PR #62 merge commit passed: WASLA CI run `42731323561` and WASLA API quality run `42731323979`.
- PR #63's documentation-only checks also passed: WASLA CI run `42732967590` and WASLA API quality run `42732967874`.
- Fresh workflows have started on current main commit `462468f32abbbbb1a3b6914a3dd6fa4cf1fed7c7`; their final results must be checked before stating that current-main CI is green.
- These checks validate repository workflows, not hosted end-to-end user journeys or production operation.
- No carrier-native provider adapter/account is connected. A normalized `delivered` event is not independently verified proof of delivery.
- No payment capture, refund/reversal, chargeback integration, replacement dispatch or supplier procurement is enabled.
- Hosted buyer/merchant/admin acceptance and cross-account authorization-isolation testing remain outstanding.
- Render deployment remains blocked by the previously observed pipeline-minute limit. No paid-minute purchase, spend-limit change, production database mutation or deployment was performed.

### Release gate — required before commercial launch

1. Complete authenticated hosted journeys for buyer, merchant and platform administrator, including negative cross-account access tests.
2. Select an eligible carrier/provider, implement its native authenticated adapter, and verify shipment-to-order matching, idempotency and independently sourced delivery evidence.
3. Confirm legal entity, operating jurisdiction, payment-provider eligibility, merchant/payment responsibilities, applicable consumer rights, tax/customs disclosures and refund obligations before implementing any payment or refund provider.
4. Complete web and mobile end-to-end, device, accessibility, Arabic/English localization, security and privacy checks.
5. Deploy only after explicit owner approval and available build capacity, then repeat hosted acceptance tests against the deployed commit.



## Mobile native profile-photo selection — 2026-11-10

- PR #64 reconciled historical order-lifecycle documentation; PR #65 added Node.js 22 mobile TypeScript and Expo public-config checks to the full repository CI workflow. Both were merged after all PR checks passed.
- PR #66 added Expo SDK 58-compatible `expo-image-picker` (`~58.0.10`) and its app config plugin. Signed-in mobile users can request photo-library permission, choose and crop a JPG/PNG/WEBP profile photo, preview it, remove it, and save it through the authenticated profile API in Arabic or English.
- The image payload is bounded on the client and uses the existing profile API's accepted data-URL format. The existing API stores this in `profiles.avatar_reference`; this is a compatibility implementation, not the final scalable media architecture. Dedicated object storage, signed uploads, image lifecycle/cleanup and CDN delivery remain future work.
- PR #66 pre-merge checks passed: API (including API tests/build, mobile typecheck and Expo config validation), web, and WASLA Quality Checks (including database migrations/constraints and web build).
- PR #66 merged to `main` as `3e0924684e7bd1ab8fc32ca42b90d60842dcb4bf`. Post-merge main workflows started: API/CI run `42795940556` and WASLA Quality Checks run `42795940073`; verify their final conclusions before recording main as green.
- Still not verified: physical Android/iOS photo-picker behavior, EAS development/production builds, hosted profile save/read, push-notification consent/token/delivery, and production object-storage uploads.
- No EAS build, Render deployment, paid-minute purchase, or spend-limit change was triggered.


## Mobile push registration and post-merge verification — 2026-11-10

- PR #69 adds opt-in Expo push-token registration to the signed-in mobile app. Permission is requested only after the user explicitly selects the enable-notifications action; registration is sent to the authenticated API and the token is stored in device secure storage. Sign-out attempts to unregister the device token.
- The API registration endpoint supports authenticated device registration and owner-scoped removal. This is device-token registration only: it does not send operating-system push notifications.
- PR #69 was merged to `main` as `9f8177b1ddf4eec6a4fa48d622b17bd60ad0ad60`. Post-merge WASLA CI run `42800306493` (API and web jobs) and WASLA Quality Checks run `42800306051` both completed successfully.
- Remaining push gates: configure the real EAS project ID in the app, configure eligible APNs/FCM credentials through Expo, build the app, and verify permission, registration, delivery and sign-out on physical Android/iOS devices. No credentials, EAS project, build or live push delivery were configured as part of PR #69.

## Profile media storage architecture decision — 2026-11-10

- The current `profiles.avatar_reference` compatibility path accepts bounded image data URLs and HTTPS URLs. Base64 image data in PostgreSQL is not the target architecture and must not be expanded as a long-term storage strategy.
- Adopt a provider-neutral, S3-compatible object-storage integration as the target design. The API should issue short-lived, authenticated, user-scoped presigned upload requests; clients upload directly to object storage; the API verifies object ownership, content type, byte size and successful upload before saving a stable media reference. Public avatar delivery should use a controlled CDN/custom media URL, not expose bucket credentials or arbitrary object-store URLs.
- Enforce an image allowlist (JPEG, PNG, WebP), strict byte and dimension limits, generated opaque object keys, per-user authorization, upload expiry, and server-side verification. Do not trust client-provided MIME type or object key. Prevent cross-user overwrite and path traversal.
- Replace/delete flows must update the profile reference transactionally and clean up superseded objects only after the database update succeeds. Add orphan-upload cleanup with a bounded lifecycle policy; retain safe fallback behavior for existing avatar references during migration.
- Provider selection, bucket/CDN creation, credentials, billing and production activation are deliberately deferred pending owner approval. No provider has been connected and no object-storage upload is implemented by this architecture note.
- Required verification before release: API authorization and expiry tests, MIME/size/dimension validation, upload-completion verification, cross-account isolation, cleanup/idempotency, cache behavior, and hosted upload/read tests.

## Profile media validation and storage foundation — 2026-11-10

- PR #71 tightened the profile avatar allowlist to PNG, JPEG and WebP and added a regression test rejecting GIF data URLs. It merged as `9064b913e22109575cbe4539b29646ea91084ca5`; post-merge WASLA CI run `42809114919` and API quality run `42809114834` both completed successfully.
- PR #72 added a provider-neutral `MediaStorageAdapter` contract for presigned upload creation, server-side object metadata verification and object deletion; generated opaque owner-scoped object keys; and strict profile data-URL validation for canonical base64, declared MIME type versus actual PNG/JPEG/WebP file signatures, and a 3 MiB byte limit. Existing HTTPS avatar references remain supported.
- PR #72 merged as `646715bc98b0993c938aafc354b602b7e93deea6`. Pre-merge WASLA CI run `42814817151` and API quality run `42814816924` passed; post-merge WASLA CI run `42815065539` and API quality run `42815065394` also completed successfully.
- This is a secure foundation only. There is no concrete S3-compatible provider adapter, upload-intent/completion API, bucket, CDN, production credential, object-storage upload, migration of existing base64 avatars, or physical-device upload test. No paid provider was selected or activated.
- Remaining work: choose a provider with owner approval; implement and test its signed-upload adapter and authenticated upload lifecycle; verify owner isolation, expiry, actual object metadata, dimensions and byte limits; add cleanup/orphan lifecycle; migrate existing avatar references safely; then run hosted and physical-device acceptance tests. Keep the existing profile path as a compatibility fallback until migration is verified.


## Profile media validation follow-up — 2026-11-10

- PR #74 added header-based dimension parsing for PNG, JPEG and WebP, rejecting unreadable/truncated dimension headers, zero dimensions, either dimension above 4096 pixels, and images above 16 megapixels. PR checks and post-merge main workflows both passed; PR #74 merged as `1c9279490885362f45c0005560251c8f0ac1039e`.
- This is bounded metadata/header validation only. It is not full image decoding, CRC/bitstream validation, malware scanning or image re-encoding. Do not treat it as proof that an uploaded file is fully decodable. A production media pipeline still needs a maintained decoder/re-encoder and upload lifecycle tests.
- No object-storage provider, bucket, CDN, upload-intent/completion endpoint, credentials, production migration or paid service has been activated. Render deployment remains separate and has not been performed.


## Profile media format regression coverage and main CI — 2026-11-10

- PR #75 added regression tests for JPEG SOF and WebP VP8X dimension parsing through the profile-image validation path, and documented the scope and limitations of header-based validation. It merged to `main` as `35c27014b27a0fb38dfe20b8f5a212c50d633ad3`.
- PR #75 checks passed: WASLA API quality run `42820051155` (API and web) and WASLA CI run `42820051273` (WASLA Quality Checks).
- Post-merge main checks also completed successfully: WASLA CI run `42820385478` and WASLA API quality run `42820385559` (API and web).
- The media implementation still performs bounded format/signature/dimension metadata checks, not complete decoding or safe re-encoding. A production-ready media pipeline still requires a maintained image decoder/re-encoder, a concrete storage adapter, authenticated upload lifecycle, cleanup and hosted/device verification.
- No storage provider, bucket, CDN, credentials, paid service, Render deployment or EAS build was activated.

## Profile image decoding and normalization — 2026-11-10

- PR #77 adds full image decoding and safe normalization to the profile-image pipeline using `sharp` 0.35.5. The API decodes the submitted image with strict error handling and pixel limits, checks that the decoded format matches the declared MIME type, rejects multi-page images, applies EXIF orientation, resizes within 4096 × 4096 without upscaling, strips metadata, and re-encodes the result as WebP (quality 82).
- The normalized output must be non-empty and no larger than 3 MiB. Regression tests generate valid image data and verify WebP normalization/metadata stripping and rejection of header-only fake image content.
- PR #77 merged to `main` as `f339bbabebf0741959218f8e7f9925838b01176c`. Pre-merge API tests/build, database migration and integration checks, web build/typecheck, mobile typecheck, and Expo config validation passed.
- Post-merge main verification completed successfully: WASLA API quality run `42828145561` (API and web jobs) and WASLA Quality Checks run `42828145534`. Both workflows completed with success, including API tests, migrations, database integration tests, API/web builds and typechecks, mobile typecheck and Expo configuration validation.
- This closes the full-decode/re-encode validation gap, but does not implement scalable media storage. The current compatibility path still stores bounded image data in the profile database reference. A concrete object-storage provider, signed upload-intent/completion API, bucket/CDN, credential setup, migration of existing avatars, orphan cleanup, hosted upload/read verification and physical-device tests remain outstanding.
- No Render deployment, paid service, storage provider/bucket, EAS build or device test was initiated.


## WASLA AI digital team and Render deployment checkpoint — 2026-11-11

- PR #79 (owner AI digital-team roles and approved operating profile), PR #80 (task-engine architecture and safety contract), PR #81 (owner-scoped task API, PostgreSQL task/event persistence and explicit Gemini execution), and PR #83 (bilingual owner task desk) are merged into `main`. PR #82 was superseded and closed in favor of the clean PR #83.
- Latest merged commit at this checkpoint: `d62df13c71507e3c8650402c554437f89a1823dc` (PR #83). The feature set is present in GitHub `main`; it is not thereby deployed to Render.
- The task desk is owner-triggered and synchronous. Tasks are explicitly executed by the owner; successful results are saved for owner review. There is no autonomous background worker. No supplier/customer outreach, purchasing, publishing, payment, refund or shipping action is enabled. Gemini use requires the server-side `GEMINI_API_KEY`; no paid fallback is permitted.
- Render service roles: `wasla-web` and `wasla-apiwasla-api-v2` remain on `main` with Auto-Deploy enabled. The legacy `wasla-api` service has been verified with Auto-Deploy `no` / trigger `off`; it is retained as a backup and is not deleted.
- The latest Render deployment attempts for web, primary API and legacy API at commit `d62df13c71507e3c8650402c554437f89a1823dc` ended in `build_failed` with `pipeline_minutes_exhausted`. This is a Render workspace build-minute capacity block, not evidence of an application compile/test failure. Do not repeatedly trigger deploys, purchase minutes, change spend limits or upgrade plans without explicit owner approval.
- Environment-secret state is only partially verified. The owner previously supplied names including `BETTER_AUTH_SECRET`, `BETTER_AUTH_TRUSTED_ORIGINS`, `BETTER_AUTH_URL`, `RESEND_API_KEY` and `RESEND_TEST_RECIPIENT`; this does not prove their current values or availability on the primary API service. Presence of `GEMINI_API_KEY` and configuration of a verified `RESEND_FROM_EMAIL` remain unconfirmed. Never request secret values in chat or expose them in screenshots.
- Next release gates: verify primary-service secret presence without revealing values; configure a verified sender domain/address for production email; restore Render build capacity only with owner approval; deploy the exact merged commit; then run hosted owner-task, authentication/email, buyer/merchant two-account and cross-account authorization tests. Commercial launch still requires payment/legal/provider, carrier, media-storage, mobile-device, privacy and accessibility gates.

## Production deployment correction — 2026-11-12

This section supersedes the earlier 2026-11-11 Render deployment-blocked snapshot above.

- Render currently reports the primary API service `wasla-apiwasla-api-v2` and web service `wasla-web` as not suspended, with their latest deployments marked `live` on 2026-11-12.
- Both services are connected to repository `alaa0594064857-hub/wasla-platform-v2`, branch `main`, with Auto-Deploy enabled. The latest observed deployment commit at this checkpoint is `8845eff88275cb8d67dc2a18a809e4680ab539d0`.
- The older `wasla-api` service remains present as a legacy backup with Auto-Deploy disabled. It is intentionally retained; do not delete it until routing and rollback dependencies are verified.
- Render's recent error-log query returned no HTTP 500/502/503 request records for the queried period. Historical application error entries remain in the log archive and must not be described as current failures without a fresh timestamped match.
- A production email-delivery issue was observed on 2026-11-11: Resend test mode rejected recipients other than the configured test recipient. Until a verified sender identity is configured and an external-recipient delivery test passes, account verification and password-reset email are not approved for general public use.
- The Render Postgres database `wasla-db` is available on the Free plan and has an expiry date of 2026-12-04. This is a continuity risk that requires an owner decision before that date; no paid upgrade was made.
- The current deployment proves that services build and start. It does not prove all buyer, merchant, administrator, email, payment, carrier, or mobile journeys work end-to-end.
- Remaining release gates: verified production email sender and delivery test; hosted authentication and cross-account authorization tests; repeatable WASLA AI task-table initialization; payment-provider and legal readiness; carrier integration; production media storage; Android/iOS builds and physical-device tests; accessibility and privacy review.
- No paid service, spend-limit change, database data mutation, or legacy-service deletion was performed as part of this checkpoint.


## Production checkpoint — 2026-11-15

This checkpoint supersedes earlier deployment-blocked statements where they conflict with the current Render deployment records.

- GitHub `main` is at commit `d25e770eba951b482714ad048f57640fbc22cd73` (PR #162, account-deletion request path).
- Render's primary API service `wasla-apiwasla-api-v2` and web service `wasla-web` both report a successful `live` deployment of that exact commit. The API health-check path is configured as `/health`; the web and API services are not suspended.
- The same deployed commit includes the AI specialist-task retry route fix (PR #161) and the owner AI-room link to the operations headquarters (PR #160).
- The public `/delete-account` page explains the bilingual request process and links to Support. It does not execute immediate account deletion; requests require review because shared orders, business records, disputes and legal retention may apply.
- Render deployment status confirms that the services started successfully. It does not establish successful external HTTP journeys, authenticated buyer/merchant/admin acceptance, cross-account isolation, email delivery, payment processing, carrier fulfilment, or mobile-device readiness.
- The latest checked Gemini provider state remains rate-limited on the free quota, with queued specialist tasks preserved. Do not mark those tasks complete or bypass the provider cooldown. No paid plan, spend-limit change, secret replacement, or database mutation was made.
- Release gates remain: verified production email sender and external delivery test; hosted authenticated journeys and negative cross-account tests; payment/legal/provider readiness; carrier integration; scalable production media storage; Android/iOS builds and physical-device tests; accessibility, privacy and localization review.

