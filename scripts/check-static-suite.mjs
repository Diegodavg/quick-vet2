import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const checks = [
  ["foundation", "scripts/check-foundation.mjs"],
  ["source-contracts", "scripts/check-source-contracts.mjs", "--strict"],
  ["prisma-schema", "scripts/check-prisma-schema.mjs"],
  ["ui-contracts", "scripts/check-ui-contracts.mjs"],
  ["auth-guard", "scripts/check-auth-guard.mjs"],
  ["auth-route-registry", "scripts/check-auth-route-registry.mjs"],
  ["clinical-access", "scripts/check-clinical-access.mjs"],
  ["domain-scenarios", "scripts/check-domain-scenarios.mjs"],
  ["phase-2", "scripts/check-phase-2.mjs"],
  ["phase-3", "scripts/check-phase-3.mjs"],
  ["phase-4", "scripts/check-phase-4.mjs"],
  ["phase-5", "scripts/check-phase-5.mjs"],
  ["phase-6", "scripts/check-phase-6.mjs"],
  ["phase-7", "scripts/check-phase-7.mjs"],
  ["phase-8", "scripts/check-phase-8.mjs"],
  ["post-phase-1", "scripts/check-post-phase-1.mjs"],
  ["safe-surface-boundary", "scripts/check-safe-surface-boundary.mjs"],
  ["provider-integration-handoff", "scripts/check-provider-integration-handoff.mjs"],
  ["first-attendance-positioning", "scripts/check-first-attendance-positioning.mjs"],
  ["a-to-z-launch-readiness", "scripts/check-a-to-z-launch-readiness.mjs"],
  ["netlify-public-release", "scripts/check-netlify-public-release.mjs"],
  ["scientific-rag-sources", "scripts/check-scientific-rag-sources.mjs"],
  ["sales-mvp-runtime", "scripts/check-sales-mvp-runtime.mjs"],
  ["beta-launch-readiness", "scripts/check-beta-launch-readiness.mjs"],
  ["traceability", "scripts/check-traceability.mjs"],
  ["tooling-readiness", "scripts/check-tooling-readiness.mjs"],
  ["first-commit-readiness", "scripts/check-first-commit-readiness.mjs"],
];

for (const [label, script, ...args] of checks) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: rootDir,
    encoding: "utf8",
  });

  if (result.stdout) {
    process.stdout.write(result.stdout);
  }
  if (result.stderr) {
    process.stderr.write(result.stderr);
  }
  if (result.status !== 0) {
    console.error(`Static check failed: ${label}`);
    process.exit(result.status ?? 1);
  }
}

console.log("All static checks passed.");
