import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const expectedFile = "tests/static/tooling-readiness-expected.json";
const strictMode = process.argv.includes("--strict");
const jsonMode = process.argv.includes("--json");

const checks = [];
let assertions = 0;

const expected = readExpected();

if (expected) {
  checkNode(expected);
  checkGitIdentity(expected);
  checkPathTools(expected);
  checkPackageJson(expected);
}

const totals = checks.reduce(
  (acc, check) => {
    acc[check.status] = (acc[check.status] ?? 0) + 1;
    return acc;
  },
  { OK: 0, WARN: 0, BLOCKED: 0 },
);

const overallStatus =
  totals.BLOCKED > 0 ? "BLOCKED" : totals.WARN > 0 ? "WARN" : "OK";

const report = {
  status: overallStatus,
  strict: strictMode,
  assertions,
  totals,
  checks,
};

if (jsonMode) {
  console.log(JSON.stringify(report, null, 2));
} else {
  printHumanReport(report);
}

if (strictMode && totals.BLOCKED > 0) {
  process.exit(1);
}

process.exit(0);

function readExpected() {
  assertions += 1;
  const path = join(rootDir, expectedFile);
  if (!existsSync(path)) {
    checks.push({
      id: "expected-file",
      status: "BLOCKED",
      message: `${expectedFile} is missing`,
    });
    return undefined;
  }

  try {
    const parsed = JSON.parse(readFileSync(path, "utf8"));
    checks.push({
      id: "expected-file",
      status: "OK",
      message: `${expectedFile} loaded`,
    });
    return parsed;
  } catch (error) {
    checks.push({
      id: "expected-file",
      status: "BLOCKED",
      message: `${expectedFile} is invalid JSON: ${error.message}`,
    });
    return undefined;
  }
}

function checkNode(expected) {
  const minimumMajor = Number(expected.minimumNodeMajor ?? 20);
  const current = process.versions.node;
  const major = Number(current.split(".")[0]);

  assertions += 2;
  if (!Number.isFinite(major)) {
    checks.push({
      id: "node-current",
      status: "BLOCKED",
      message: `Unable to parse current Node version "${current}"`,
      details: { version: current, execPath: process.execPath },
    });
    return;
  }

  checks.push({
    id: "node-current",
    status: major >= minimumMajor ? "OK" : "BLOCKED",
    message:
      major >= minimumMajor
        ? `Node ${current} satisfies >=${minimumMajor}`
        : `Node ${current} is below required major ${minimumMajor}`,
    details: { version: current, execPath: process.execPath },
  });
}

function checkGitIdentity(expected) {
  const config = expected.gitIdentity ?? {};
  const fields = Array.isArray(config.requiredFields)
    ? config.requiredFields
    : ["user.name", "user.email"];
  const missingStatus = normalizeStatus(config.missingStatus, "BLOCKED");

  for (const field of fields) {
    assertions += 1;
    const value = runCommand("git", ["config", "--get", field]);
    const present = value.status === 0 && value.stdout.trim() !== "";
    checks.push({
      id: `git-${field}`,
      status: present ? "OK" : missingStatus,
      message: present
        ? `${field} is configured`
        : `${field} is not configured`,
      details: {
        command: `git config --get ${field}`,
        value: present ? redactGitValue(field, value.stdout.trim()) : "",
        error: present ? "" : compactOutput(value.stderr || value.stdout),
      },
    });
  }
}

function checkPathTools(expected) {
  const tools = Array.isArray(expected.pathTools) ? expected.pathTools : [];

  for (const tool of tools) {
    assertions += 1;
    const name = tool.name;
    if (typeof name !== "string" || name.trim() === "") {
      checks.push({
        id: "path-tool-invalid",
        status: "BLOCKED",
        message: "A path tool entry is missing a name",
      });
      continue;
    }

    const versionArgs = Array.isArray(tool.versionArgs)
      ? tool.versionArgs
      : ["--version"];
    const missingStatus = normalizeStatus(tool.missingStatus, "WARN");
    const result = runCommand(name, versionArgs, { shell: true });
    const found = result.status === 0 && compactOutput(result.stdout || result.stderr) !== "";

    checks.push({
      id: `path-${name}`,
      status: found ? "OK" : missingStatus,
      message: found ? `${name} found on PATH` : `${name} not found on PATH`,
      details: {
        command: `${name} ${versionArgs.join(" ")}`,
        output: found ? compactOutput(result.stdout || result.stderr) : "",
        error: found ? "" : compactOutput(result.stderr || result.stdout || result.error),
      },
    });
  }
}

function checkPackageJson(expected) {
  const packageConfig = expected.packageJson ?? {};
  const packagePath = packageConfig.path ?? "package.json";
  const absolutePath = join(rootDir, packagePath);

  assertions += 1;
  if (!existsSync(absolutePath)) {
    checks.push({
      id: "package-json",
      status: "BLOCKED",
      message: `${packagePath} is missing`,
    });
    return;
  }

  let packageJson;
  try {
    packageJson = JSON.parse(readFileSync(absolutePath, "utf8"));
  } catch (error) {
    checks.push({
      id: "package-json",
      status: "BLOCKED",
      message: `${packagePath} is invalid JSON: ${error.message}`,
    });
    return;
  }

  checks.push({
    id: "package-json",
    status: "OK",
    message: `${packagePath} parsed`,
  });

  assertions += 1;
  if (packageConfig.requireTypeModule === true) {
    checks.push({
      id: "package-type-module",
      status: packageJson.type === "module" ? "OK" : "WARN",
      message:
        packageJson.type === "module"
          ? 'package.json declares "type": "module"'
          : 'package.json does not declare "type": "module"',
    });
  }

  const expectedScripts = Array.isArray(packageConfig.expectedScripts)
    ? packageConfig.expectedScripts
    : [];
  const scripts = packageJson.scripts ?? {};
  const missingScripts = [];

  for (const scriptName of expectedScripts) {
    assertions += 1;
    if (typeof scripts[scriptName] !== "string" || scripts[scriptName].trim() === "") {
      missingScripts.push(scriptName);
    }
  }

  checks.push({
    id: "package-scripts",
    status: missingScripts.length === 0 ? "OK" : "BLOCKED",
    message:
      missingScripts.length === 0
        ? `${expectedScripts.length} expected package scripts are present`
        : `Missing expected package scripts: ${missingScripts.join(", ")}`,
    details: {
      expected: expectedScripts,
      missing: missingScripts,
    },
  });
}

function runCommand(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    timeout: 5000,
    windowsHide: true,
    ...options,
  });

  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    error: result.error?.message ?? "",
  };
}

function normalizeStatus(value, fallback) {
  return ["OK", "WARN", "BLOCKED"].includes(value) ? value : fallback;
}

function compactOutput(value) {
  return String(value ?? "")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(" | ");
}

function redactGitValue(field, value) {
  if (field === "user.email") {
    const [name, domain] = value.split("@");
    if (!name || !domain) {
      return "[configured]";
    }
    return `${name.slice(0, 2)}***@${domain}`;
  }
  return "[configured]";
}

function printHumanReport(report) {
  console.log(`Tooling readiness status: ${report.status}`);
  console.log(`Assertions: ${report.assertions}`);
  console.log(
    `Summary: OK=${report.totals.OK}, WARN=${report.totals.WARN}, BLOCKED=${report.totals.BLOCKED}`,
  );
  console.log("");

  for (const check of report.checks) {
    console.log(`[${check.status}] ${check.id}: ${check.message}`);
    if (check.details?.output) {
      console.log(`  output: ${check.details.output}`);
    }
    if (check.details?.error) {
      console.log(`  note: ${check.details.error}`);
    }
  }

  if (report.strict && report.totals.BLOCKED > 0) {
    console.log("");
    console.log("Strict mode: blockers found, exiting with code 1.");
  }
}
