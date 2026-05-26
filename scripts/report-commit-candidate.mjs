import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const expectedFile = "tests/static/commit-candidate-report-expected.json";
const jsonMode = process.argv.includes("--json");

const expected = readExpected();
const config = expected?.report ?? {};
const generatedAt = new Date().toISOString();

const workspaceFiles = collectWorkspaceFiles(config);
const gitStatus = readGitStatus(config);
const readiness = readFirstCommitReadiness(expected?.firstCommitReadiness ?? {});

const report = {
  name: "quick-vet-2-commit-candidate",
  phase: expected?.phase ?? "F1.10",
  generatedAt,
  root: normalizeFsPath(rootDir),
  expectedFile,
  workspace: summarizeWorkspaceFiles(workspaceFiles, config),
  git: gitStatus,
  firstCommitReadiness: readiness,
  notes: [
    "This report is read-only.",
    "This report does not run the static suite.",
    "This report does not stage files, commit files, install dependencies, or call external APIs.",
  ],
};

if (jsonMode) {
  console.log(JSON.stringify(report, null, 2));
} else {
  printHumanReport(report);
}

process.exit(0);

function readExpected() {
  const absolutePath = join(rootDir, expectedFile);

  if (!existsSync(absolutePath)) {
    return {
      phase: "F1.10",
      report: {},
      firstCommitReadiness: {},
      warning: `${expectedFile} is missing; using defaults`,
    };
  }

  try {
    return JSON.parse(readFileSync(absolutePath, "utf8"));
  } catch (error) {
    return {
      phase: "F1.10",
      report: {},
      firstCommitReadiness: {},
      warning: `${expectedFile} is invalid JSON: ${error.message}`,
    };
  }
}

function collectWorkspaceFiles(options) {
  const skipDirs = new Set(
    options.skipDirs ?? [".git", "node_modules", ".next", "dist", "build", "coverage"],
  );
  const files = [];

  walk(rootDir);
  return files;

  function walk(currentDir) {
    const entries = readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const absolutePath = join(currentDir, entry.name);
      const relPath = normalizeRelPath(relative(rootDir, absolutePath));

      if (relPath === ".git" || relPath.startsWith(".git/")) {
        continue;
      }

      if (entry.isDirectory()) {
        if (skipDirs.has(entry.name) || skipDirs.has(relPath)) {
          continue;
        }

        walk(absolutePath);
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      let sizeBytes = 0;
      try {
        sizeBytes = lstatSync(absolutePath).size;
      } catch {
        sizeBytes = 0;
      }

      files.push({
        path: relPath,
        topLevel: topLevelFor(relPath),
        directory: directoryFor(relPath),
        sizeBytes,
      });
    }
  }
}

function summarizeWorkspaceFiles(files, options) {
  const maxTopLevelEntries = Number(options.maxTopLevelEntries ?? 40);
  const maxDirectoryEntries = Number(options.maxDirectoryEntries ?? 80);
  const totalBytes = files.reduce((sum, file) => sum + file.sizeBytes, 0);

  return {
    totalFiles: files.length,
    totalBytes,
    byTopLevel: countBy(files, "topLevel").slice(0, maxTopLevelEntries),
    byDirectory: countBy(files, "directory").slice(0, maxDirectoryEntries),
  };
}

function readGitStatus(options) {
  const sampleLimit = Number(options.gitStatusSampleLimit ?? 30);
  const result = runCommand("git", ["status", "--short", "--untracked-files=all"]);

  if (result.status !== 0) {
    return {
      status: "UNAVAILABLE",
      total: 0,
      byCode: [],
      byKind: [],
      byTopLevel: [],
      sample: [],
      error: compactOutput(result.stderr || result.stdout || result.error),
    };
  }

  const entries = result.stdout
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .map(parseGitStatusLine);

  return {
    status: entries.length > 0 ? "PENDING" : "CLEAN",
    total: entries.length,
    byCode: countBy(entries, "code"),
    byKind: countBy(entries, "kind"),
    byTopLevel: countBy(entries, "topLevel"),
    sample: entries.slice(0, sampleLimit),
  };
}

function readFirstCommitReadiness(options) {
  const scriptPath = options.scriptPath ?? "scripts/check-first-commit-readiness.mjs";
  const args = Array.isArray(options.args) ? options.args : ["--json"];
  const timeoutMs = Number(options.timeoutMs ?? 10_000);
  const absoluteScript = join(rootDir, scriptPath);

  if (!existsSync(absoluteScript)) {
    return {
      status: "UNAVAILABLE",
      command: `${process.execPath} ${scriptPath} ${args.join(" ")}`.trim(),
      error: `${scriptPath} is missing`,
    };
  }

  const result = spawnSync(process.execPath, [absoluteScript, ...args], {
    cwd: rootDir,
    encoding: "utf8",
    timeout: timeoutMs,
    windowsHide: true,
  });

  const command = `${process.execPath} ${scriptPath} ${args.join(" ")}`.trim();

  if (result.status !== 0) {
    return {
      status: "UNAVAILABLE",
      command,
      exitCode: result.status,
      error: compactOutput(result.stderr || result.stdout || result.error?.message),
    };
  }

  try {
    const parsed = JSON.parse(result.stdout);
    return {
      status: parsed.status ?? "UNKNOWN",
      command,
      exitCode: result.status,
      assertions: parsed.assertions ?? 0,
      totals: parsed.totals ?? {},
      checks: Array.isArray(parsed.checks)
        ? parsed.checks.map((check) => ({
            id: check.id,
            status: check.status,
            message: check.message,
          }))
        : [],
    };
  } catch (error) {
    return {
      status: "UNAVAILABLE",
      command,
      exitCode: result.status,
      error: `Unable to parse readiness JSON: ${error.message}`,
      outputSample: compactOutput(result.stdout),
    };
  }
}

function parseGitStatusLine(line) {
  const code = line.slice(0, 2);
  const path = normalizeRelPath(line.slice(3).trim());

  return {
    code,
    kind: classifyGitStatus(code),
    path,
    topLevel: topLevelFor(path),
  };
}

function classifyGitStatus(code) {
  if (code === "??") {
    return "untracked";
  }

  if (["DD", "AU", "UD", "UA", "DU", "AA", "UU"].includes(code)) {
    return "unmerged";
  }

  if (code.includes("D")) {
    return "deleted";
  }

  if (code.includes("R")) {
    return "renamed";
  }

  if (code.includes("C")) {
    return "copied";
  }

  if (code.includes("A")) {
    return "added";
  }

  if (code.includes("M")) {
    return "modified";
  }

  return "other";
}

function countBy(items, field) {
  const counts = new Map();

  for (const item of items) {
    const key = String(item[field] ?? "[unknown]");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name));
}

function runCommand(command, args) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    timeout: 10_000,
    windowsHide: true,
  });

  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    error: result.error?.message ?? "",
  };
}

function topLevelFor(relPath) {
  const normalized = normalizeRelPath(relPath);
  const firstSlash = normalized.indexOf("/");
  return firstSlash === -1 ? "[root]" : normalized.slice(0, firstSlash);
}

function directoryFor(relPath) {
  const normalized = normalizeRelPath(relPath);
  const lastSlash = normalized.lastIndexOf("/");
  return lastSlash === -1 ? "[root]" : normalized.slice(0, lastSlash);
}

function normalizeRelPath(value) {
  return String(value ?? "").replaceAll("\\", "/").replace(/^\.\//, "");
}

function normalizeFsPath(value) {
  return normalizeRelPath(value);
}

function compactOutput(value) {
  return String(value ?? "")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 4)
    .join(" | ");
}

function printHumanReport(currentReport) {
  console.log("QuickVet Pro commit candidate report");
  console.log(`Phase: ${currentReport.phase}`);
  console.log(`Generated at: ${currentReport.generatedAt}`);
  console.log(`Root: ${currentReport.root}`);
  console.log("");

  console.log("Workspace files");
  console.log(`  total files: ${currentReport.workspace.totalFiles}`);
  console.log(`  total bytes: ${currentReport.workspace.totalBytes}`);
  console.log("  top-level:");
  for (const item of currentReport.workspace.byTopLevel) {
    console.log(`    ${item.name}: ${item.count}`);
  }
  console.log("");

  console.log("Git status");
  console.log(`  status: ${currentReport.git.status}`);
  console.log(`  pending paths: ${currentReport.git.total}`);
  console.log("  by kind:");
  for (const item of currentReport.git.byKind) {
    console.log(`    ${item.name}: ${item.count}`);
  }
  console.log("  by top-level:");
  for (const item of currentReport.git.byTopLevel) {
    console.log(`    ${item.name}: ${item.count}`);
  }
  console.log("");

  console.log("First commit readiness");
  console.log(`  status: ${currentReport.firstCommitReadiness.status}`);
  if (currentReport.firstCommitReadiness.totals) {
    const totals = currentReport.firstCommitReadiness.totals;
    console.log(
      `  summary: OK=${totals.OK ?? 0}, WARN=${totals.WARN ?? 0}, BLOCKED=${totals.BLOCKED ?? 0}`,
    );
  }
  if (currentReport.firstCommitReadiness.error) {
    console.log(`  note: ${currentReport.firstCommitReadiness.error}`);
  }
  console.log("");

  console.log("Report rules");
  for (const note of currentReport.notes) {
    console.log(`  - ${note}`);
  }
}
