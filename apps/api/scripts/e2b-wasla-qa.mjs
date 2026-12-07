import { Sandbox } from "e2b";

const apiKey = process.env.E2B_API_KEY;
if (!apiKey) {
  console.error("E2B_API_KEY is required. Keep the key in an environment variable; never commit it.");
  process.exit(1);
}

const ref = process.env.WASLA_E2B_REF ?? "main";
if (!/^[A-Za-z0-9._/-]+$/.test(ref) || ref.includes("..") || ref.startsWith("-")) {
  console.error("WASLA_E2B_REF contains unsupported characters.");
  process.exit(1);
}

const sandboxTimeoutMs = 15 * 60 * 1000;
const commandTimeoutMs = 12 * 60 * 1000;
let sandbox;

try {
  console.log(`Starting isolated E2B QA sandbox for WASLA ref: ${ref}`);
  sandbox = await Sandbox.create({ timeoutMs: sandboxTimeoutMs });
  console.log(`Sandbox started: ${sandbox.sandboxId}`);

  const command = [
    "set -euo pipefail",
    "git clone --depth 1 --branch " + JSON.stringify(ref) + " https://github.com/alaa0594064857-hub/wasla-platform-v2.git wasla",
    "cd wasla",
    "corepack enable",
    "corepack prepare pnpm@9.15.4 --activate",
    "pnpm install --no-frozen-lockfile",
    "pnpm --filter @wasla/api exec vitest run src/auth-session-guard.test.mts src/platform-security.test.ts src/trusted-origins.test.mts src/password-recovery.test.mts src/carrier-webhook-security.test.mts",
    "pnpm --filter @wasla/api typecheck",
    "pnpm --filter @wasla/api build",
    "echo WASLA_E2B_QA_PASSED"
  ].join(" && ");

  const result = await sandbox.commands.run(command, {
    timeoutMs: commandTimeoutMs,
    onStdout: (chunk) => process.stdout.write(chunk),
    onStderr: (chunk) => process.stderr.write(chunk),
  });

  if (result.exitCode !== 0) {
    throw new Error(`WASLA QA command exited with code ${result.exitCode}`);
  }

  console.log("WASLA isolated security QA completed successfully.");
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error("WASLA isolated security QA failed:", message);
  process.exitCode = 1;
} finally {
  if (sandbox) {
    try {
      await sandbox.kill();
      console.log("E2B sandbox terminated; no test environment was left running.");
    } catch (cleanupError) {
      const message = cleanupError instanceof Error ? cleanupError.message : String(cleanupError);
      console.error("Could not confirm sandbox cleanup:", message);
      process.exitCode = 1;
    }
  }
}
