import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = dirname(scriptDir);
const unitOutDir = join(repoRoot, "tmp", "unit-tests");
const tscBin = join(repoRoot, "node_modules", "typescript", "bin", "tsc");

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
    },
    stdio: "inherit",
  });

  if (result.error) {
    throw result.error;
  }

  return result.status ?? 1;
}

if (!existsSync(tscBin)) {
  console.error("TypeScript is not installed at node_modules/typescript/bin/tsc.");
  process.exit(1);
}

rmSync(unitOutDir, { recursive: true, force: true });

const compileStatus = run(process.execPath, [tscBin, "--project", "tsconfig.unit.json"]);
if (compileStatus !== 0) {
  process.exit(compileStatus);
}

const testStatus = run(process.execPath, [
  "--test",
  join("tmp", "unit-tests", "tests", "unit", "quality-gate.test.js"),
]);

process.exit(testStatus);
