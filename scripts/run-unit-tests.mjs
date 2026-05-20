import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = dirname(scriptDir);
const unitOutDir = join(repoRoot, "tmp", "unit-tests");
const compiledUnitTestsDir = join(unitOutDir, "tests", "unit");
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

const compiledTests = findCompiledUnitTests(compiledUnitTestsDir).map((path) =>
  path.slice(repoRoot.length + 1),
);

if (compiledTests.length === 0) {
  console.error("No compiled unit tests were found under tmp/unit-tests/tests/unit.");
  process.exit(1);
}

const testStatus = run(process.execPath, ["--test", ...compiledTests]);

process.exit(testStatus);

function findCompiledUnitTests(directory) {
  if (!existsSync(directory)) {
    return [];
  }

  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = join(directory, entry.name);

    if (entry.isDirectory()) {
      return findCompiledUnitTests(absolutePath);
    }

    return entry.isFile() && entry.name.endsWith(".test.js") ? [absolutePath] : [];
  });
}
