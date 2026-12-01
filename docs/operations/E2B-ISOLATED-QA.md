# WASLA isolated QA with E2B

This integration uses E2B only as a disposable remote Linux test environment. It is not part of the production API, does not connect to the production database, and is not exposed to WASLA users.

## What the workflow checks

When manually triggered, GitHub Actions starts the runner and the script then creates a short-lived E2B sandbox. Inside that sandbox it:

1. Clones the selected public WASLA V2 Git ref.
2. Installs the repository dependencies.
3. Runs focused authentication, session, authorization, trusted-origin, password-recovery, and carrier-webhook security tests.
4. Runs API TypeScript checks and an API production build.
5. Kills the E2B sandbox in a `finally` cleanup block.

The E2B sandbox is configured for a maximum 15-minute lifetime; the QA command has a 12-minute timeout. The GitHub Actions job has a 25-minute ceiling. The workflow is manual-only so E2B credits are not consumed on every push.

## One-time secret setup

In the GitHub repository:

1. Open **Settings**.
2. Open **Secrets and variables → Actions**.
3. Choose **New repository secret**.
4. Set the name to `E2B_API_KEY` and paste the E2B key as its value.
5. Save.

Do not put this key in source files, commits, screenshots, chat messages, or the Render production environment. It is needed only by the manually triggered GitHub Actions workflow.

## Run the workflow

1. Open the repository's **Actions** tab.
2. Select **WASLA E2B Isolated QA**.
3. Choose **Run workflow**.
4. Keep the ref as `main` (or select a branch under review).
5. Start the workflow and inspect the job logs.

The workflow does not deploy or merge code. A passing result is a focused security/build check, not a complete production-readiness certification.

## Cost and data boundaries

- Run only when a meaningful QA pass is needed; each run creates one E2B sandbox.
- The sandbox is explicitly killed after the run, including on failure.
- No production database URL, user data, Render credentials, or other production secrets are sent to E2B.
- The runner clones source from the public GitHub repository. Do not add production secrets to the sandbox command or its environment.
