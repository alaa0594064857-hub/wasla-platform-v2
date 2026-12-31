# Private Cloudflare R2 storage for digital products

This implementation uses Cloudflare R2 through its S3-compatible API. It is server-side only and does not create a bucket, credentials, or production configuration.

## Required server environment

Configure these values only in the API service's secret environment (for example, the Render API service):

- `R2_ACCOUNT_ID`: Cloudflare account ID.
- `R2_ACCESS_KEY_ID`: access key for a bucket-scoped R2 token.
- `R2_SECRET_ACCESS_KEY`: matching secret key.
- `R2_BUCKET_NAME`: private bucket name.

The endpoint is derived as `https://<account-id>.r2.cloudflarestorage.com`; the S3 region is `auto`.

Never expose these values to browser/mobile builds, client-side environment variables, logs, or source control. Do not reuse a broad account API token as the S3 access key. Use credentials scoped to the one private bucket and only the required object permissions.

## Bucket requirements

1. Create a Standard storage bucket and keep it private.
2. Do not enable public bucket access, an `r2.dev` public URL, or a public custom domain.
3. Do not configure browser CORS for this private bucket; browser uploads/downloads are not part of this adapter.
4. Keep all object access behind authenticated API authorization and entitlement checks.
5. Keep the API's download response private and disable shared caching for entitlement-protected downloads.

The adapter accepts only opaque product/version-scoped keys and ZIP/XLSX/DOCX extensions. It writes the verified content type, byte length, and SHA-256 metadata. It does not issue public URLs or presigned URLs. The caller must validate package bytes and authorize the user before storage operations.

## Current implementation boundary

Implemented here: S3-compatible client construction, private put/head/get/delete operations, strict object-key validation, and metadata retrieval for verification.

Not implemented here: an upload HTTP route, payment confirmation/webhook, entitlement creation, malware scanning, full archive decompression/content inspection, a protected download route, bucket provisioning, or production secrets. Do not accept customer payments or publish this digital product until those pieces are implemented and tested end-to-end.

## Cost guardrail

Cloudflare R2 Standard includes a monthly free allowance (10 GB-month storage, 1 million Class A operations, and 10 million Class B operations). Egress is free. Usage above the allowance is billed; monitor usage and configure billing alerts before production launch. Confirm current pricing at https://developers.cloudflare.com/r2/pricing/.
