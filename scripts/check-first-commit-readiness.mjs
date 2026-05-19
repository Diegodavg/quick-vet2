import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const expectedFile = "tests/static/first-commit-readiness-expected.json";
const strictMode = process.argv.includes("--strict");
const jsonMode = process.argv.includes("--json");

const checks = [];
let assertions = 0;

const expected = readExpected();

if (expected) {
  checkGitRepository(expected);
  checkBranch(expected);
  checkGitIdentity(expected);
  checkGitStatus(expected);
  checkForbiddenPaths(expected);
  checkPackageLock(expected);
  checkSecretScan(expected);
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
  const absolutePath = join(rootDir, expectedFile);

  if (!existsSync(absolutePath)) {
    checks.push({
      id: "expected-file",
      status: "BLOCKED",
      message: `${expectedFile} is missing`,
    });
    return undefined;
  }

  try {
    const parsed = JSON.parse(readFileSync(absolutePath, "utf8"));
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

function checkGitRepository(config) {
  assertions += 2;
  const inside = runCommand("git", ["rev-parse", "--is-inside-work-tree"]);

  if (inside.status !== 0 || inside.stdout.trim() !== "true") {
    checks.push({
      id: "git-repository",
      status: "BLOCKED",
      message: "Current directory is not inside a Git repository",
      details: {
        command: "git rev-parse --is-inside-work-tree",
        error: compactOutput(inside.stderr || inside.stdout || inside.error),
      },
    });
    return;
  }

  const topLevel = runCommand("git", ["rev-parse", "--show-toplevel"]);
  if (topLevel.status !== 0 || topLevel.stdout.trim() === "") {
    checks.push({
      id: "git-repository",
      status: "BLOCKED",
      message: "Unable to resolve Git repository root",
      details: {
        command: "git rev-parse --show-toplevel",
        error: compactOutput(topLevel.stderr || topLevel.stdout || topLevel.error),
      },
    });
    return;
  }

  const expectedRoot = normalizeFsPath(rootDir);
  const actualRoot = normalizeFsPath(topLevel.stdout.trim());
  const sameRoot = expectedRoot === actualRoot;

  checks.push({
    id: "git-repository",
    status: sameRoot ? "OK" : "WARN",
    message: sameRoot
      ? "Current directory is the Git repository root"
      : "Current directory is inside Git, but not the repository root",
    details: {
      expectedRoot,
      actualRoot,
      workspacePolicy: config.git?.rootPolicy ?? "warn-if-nested",
    },
  });
}

function checkBranch(config) {
  assertions += 1;
  const branchConfig = config.branch ?? {};
  const branch = runCommand("git", ["branch", "--show-current"]);
  const currentBranch = branch.stdout.trim();

  if (branch.status === 0 && currentBranch !== "") {
    checks.push({
      id: "git-branch",
      status: "OK",
      message: `Current branch is ${currentBranch}`,
      details: {
        command: "git branch --show-current",
        branch: currentBranch,
      },
    });
    return;
  }

  const ref = runCommand("git", ["rev-parse", "--abbrev-ref", "HEAD"]);
  const refName = ref.stdout.trim();

  checks.push({
    id: "git-branch",
    status:
      ref.status === 0 && refName === "HEAD"
        ? normalizeStatus(branchConfig.detachedStatus, "WARN")
        : normalizeStatus(branchConfig.missingStatus, "BLOCKED"),
    message:
      ref.status === 0 && refName === "HEAD"
        ? "Git is in detached HEAD state"
        : "Unable to resolve current Git branch",
    details: {
      command: "git branch --show-current",
      fallback: "git rev-parse --abbrev-ref HEAD",
      output: compactOutput(branch.stdout || ref.stdout),
      error: compactOutput(branch.stderr || ref.stderr || branch.error || ref.error),
    },
  });
}

function checkGitIdentity(config) {
  const identityConfig = config.gitIdentity ?? {};
  const fields = Array.isArray(identityConfig.requiredFields)
    ? identityConfig.requiredFields
    : ["user.name", "user.email"];
  const missingStatus = normalizeStatus(identityConfig.missingStatus, "BLOCKED");
  const placeholderStatus = normalizeStatus(
    identityConfig.placeholderStatus,
    "BLOCKED",
  );
  const placeholderPatterns = compilePatternEntries(
    identityConfig.placeholderPatterns ?? [],
    "git-identity-placeholder",
  );

  for (const field of fields) {
    assertions += 1;
    const value = runCommand("git", ["config", "--get", field]);
    const origin = runCommand("git", ["config", "--show-origin", "--get", field]);
    const rawValue = value.stdout.trim();
    const present = value.status === 0 && rawValue !== "";
    const placeholder = present
      ? placeholderPatterns.some((entry) => entry.regex.test(rawValue))
      : false;
    const invalidEmail = field === "user.email" && present && !rawValue.includes("@");

    checks.push({
      id: `git-identity-${field}`,
      status: !present
        ? missingStatus
        : placeholder || invalidEmail
          ? placeholderStatus
          : "OK",
      message: !present
        ? `${field} is not configured`
        : placeholder
          ? `${field} still looks like a placeholder`
          : invalidEmail
            ? `${field} does not look like an email address`
            : `${field} is configured`,
      details: {
        command: `git config --get ${field}`,
        origin: present ? compactOutput(origin.stdout) : "",
        value: present ? redactGitValue(field, rawValue) : "",
        error: present ? "" : compactOutput(value.stderr || value.stdout || value.error),
      },
    });
  }
}

function checkGitStatus(config) {
  assertions += 1;
  const statusConfig = config.gitStatus ?? {};
  const result = runCommand("git", ["status", "--short", "--untracked-files=all"]);

  if (result.status !== 0) {
    checks.push({
      id: "git-status",
      status: "BLOCKED",
      message: "Unable to read Git status",
      details: {
        command: "git status --short --untracked-files=all",
        error: compactOutput(result.stderr || result.stdout || result.error),
      },
    });
    return;
  }

  const lines = result.stdout
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter(Boolean);
  const sampleLimit = Number(statusConfig.sampleLimit ?? 20);
  const unmerged = lines.filter((line) => isUnmergedStatus(line.slice(0, 2)));
  const deleted = lines.filter((line) => line.slice(0, 2).includes("D"));
  const untracked = lines.filter((line) => line.startsWith("??"));

  checks.push({
    id: "git-status",
    status:
      unmerged.length > 0
        ? normalizeStatus(statusConfig.unmergedStatus, "BLOCKED")
        : lines.length === 0
          ? normalizeStatus(statusConfig.emptyStatus, "WARN")
          : deleted.length > 0
            ? normalizeStatus(statusConfig.deletedStatus, "WARN")
            : normalizeStatus(statusConfig.pendingStatus, "OK"),
    message:
      unmerged.length > 0
        ? `${unmerged.length} unmerged Git paths need resolution`
        : lines.length === 0
          ? "Working tree has no pending files for first commit"
          : `${lines.length} Git paths are pending review before first commit`,
    details: {
      total: lines.length,
      untracked: untracked.length,
      deleted: deleted.length,
      unmerged: unmerged.length,
      sample: lines.slice(0, sampleLimit),
    },
  });
}

function checkForbiddenPaths(config) {
  const forbiddenConfig = config.forbiddenPaths ?? {};
  const allowPaths = new Set(
    (forbiddenConfig.allowPaths ?? []).map((value) => normalizeRelPath(value)),
  );
  const patterns = compilePatternEntries(
    forbiddenConfig.patterns ?? [],
    "forbidden-path-pattern",
  );
  const paths = collectRepoPaths({
    includeDirectories: true,
    includeFiles: true,
    skipContentsDirs: forbiddenConfig.skipContentsDirs ?? [
      ".git",
      "node_modules",
      ".next",
      "dist",
      "build",
      "coverage",
    ],
  });
  const hits = [];

  for (const item of paths) {
    if (allowPaths.has(item.path)) {
      continue;
    }

    for (const pattern of patterns) {
      assertions += 1;
      if (pattern.regex.test(item.path)) {
        const ignoredByGit = isGitIgnored(item.path);
        hits.push({
          path: item.path,
          type: item.type,
          pattern: pattern.id,
          status: ignoredByGit ? "WARN" : pattern.status,
          ignoredByGit,
        });
      }
    }
  }

  const blockerCount = hits.filter((hit) => hit.status === "BLOCKED").length;
  const warnCount = hits.filter((hit) => hit.status === "WARN").length;

  checks.push({
    id: "forbidden-paths",
    status: blockerCount > 0 ? "BLOCKED" : warnCount > 0 ? "WARN" : "OK",
    message:
      hits.length === 0
        ? "No forbidden local paths were found"
        : `${hits.length} forbidden or risky paths were found`,
    details: {
      scannedPaths: paths.length,
      blockers: blockerCount,
      warnings: warnCount,
      sample: hits.slice(0, Number(forbiddenConfig.sampleLimit ?? 20)),
    },
  });
}

function checkPackageLock(config) {
  assertions += 2;
  const lockConfig = config.packageLock ?? {};
  const packagePath = lockConfig.packageJsonPath ?? "package.json";
  const absolutePackage = join(rootDir, packagePath);

  if (!existsSync(absolutePackage)) {
    checks.push({
      id: "package-lock-status",
      status: "BLOCKED",
      message: `${packagePath} is missing`,
    });
    return;
  }

  let packageJson;
  try {
    packageJson = JSON.parse(readFileSync(absolutePackage, "utf8"));
  } catch (error) {
    checks.push({
      id: "package-lock-status",
      status: "BLOCKED",
      message: `${packagePath} is invalid JSON: ${error.message}`,
    });
    return;
  }

  const lockFiles = Array.isArray(lockConfig.lockFiles)
    ? lockConfig.lockFiles
    : ["package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock"];
  const existingLocks = lockFiles.filter((file) => existsSync(join(rootDir, file)));
  const dependencyCount = Object.keys(packageJson.dependencies ?? {}).length;
  const devDependencyCount = Object.keys(packageJson.devDependencies ?? {}).length;
  const hasDependencies = dependencyCount + devDependencyCount > 0;

  let status = "OK";
  let message = "One package lockfile is present";

  if (existingLocks.length === 0) {
    status = hasDependencies
      ? normalizeStatus(lockConfig.missingWithDependenciesStatus, "WARN")
      : normalizeStatus(lockConfig.missingWithoutDependenciesStatus, "OK");
    message = hasDependencies
      ? "Dependencies exist but no package lockfile is present yet"
      : "No dependencies or package lockfile are present";
  } else if (existingLocks.length > 1) {
    status = normalizeStatus(lockConfig.multipleLockfilesStatus, "BLOCKED");
    message = "Multiple package lockfiles are present";
  } else if (
    lockConfig.preferredLockfile &&
    existingLocks[0] !== lockConfig.preferredLockfile
  ) {
    status = normalizeStatus(lockConfig.nonPreferredLockfileStatus, "WARN");
    message = `${existingLocks[0]} is present instead of preferred ${lockConfig.preferredLockfile}`;
  }

  checks.push({
    id: "package-lock-status",
    status,
    message,
    details: {
      packageJson: packagePath,
      dependencies: dependencyCount,
      devDependencies: devDependencyCount,
      lockFiles: existingLocks,
      preferredLockfile: lockConfig.preferredLockfile ?? "",
    },
  });
}

function checkSecretScan(config) {
  const scanConfig = config.secretScan ?? {};
  const maxFileBytes = Number(scanConfig.maxFileBytes ?? 1_000_000);
  const sampleLimit = Number(scanConfig.sampleLimit ?? 20);
  const includeExtensions = new Set(scanConfig.includeExtensions ?? []);
  const includeBasenames = new Set(scanConfig.includeBasenames ?? []);
  const excludePaths = new Set(
    (scanConfig.excludePaths ?? []).map((value) => normalizeRelPath(value)),
  );
  const blockerPatterns = compilePatternEntries(
    scanConfig.blockerPatterns ?? [],
    "secret-blocker-pattern",
  );
  const referencePatterns = compilePatternEntries(
    scanConfig.referencePatterns ?? [],
    "secret-reference-pattern",
  );
  const files = collectRepoPaths({
    includeDirectories: false,
    includeFiles: true,
    skipContentsDirs: scanConfig.skipDirs ?? [
      ".git",
      "node_modules",
      ".next",
      "dist",
      "build",
      "coverage",
    ],
  }).filter((item) => {
    if (excludePaths.has(item.path)) {
      return false;
    }

    const extension = extname(item.path).toLowerCase();
    const name = basename(item.path);
    return includeExtensions.has(extension) || includeBasenames.has(name);
  });
  const allowedPlaceholderSnippets = scanConfig.allowedPlaceholderSnippets ?? [];

  const blockerHits = [];
  const referenceHits = [];
  const skippedLargeFiles = [];
  assertions += files.length + blockerPatterns.length + referencePatterns.length;

  for (const item of files) {
    const absolutePath = join(rootDir, item.path);
    let stats;

    try {
      stats = lstatSync(absolutePath);
    } catch {
      continue;
    }

    if (stats.size > maxFileBytes) {
      skippedLargeFiles.push(item.path);
      continue;
    }

    const content = readFileSync(absolutePath, "utf8");
    const lines = content.replace(/\r/g, "").split("\n");

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];

      for (const pattern of blockerPatterns) {
        pattern.regex.lastIndex = 0;
        if (pattern.regex.test(line)) {
          if (isAllowedPlaceholderHit(line, allowedPlaceholderSnippets)) {
            continue;
          }

          blockerHits.push({
            file: item.path,
            line: index + 1,
            pattern: pattern.id,
          });
        }
      }

      for (const pattern of referencePatterns) {
        pattern.regex.lastIndex = 0;
        if (pattern.regex.test(line)) {
          referenceHits.push({
            file: item.path,
            line: index + 1,
            pattern: pattern.id,
          });
        }
      }
    }
  }

  const skippedStatus =
    skippedLargeFiles.length > 0
      ? normalizeStatus(scanConfig.skippedLargeFileStatus, "WARN")
      : "OK";
  const status =
    blockerHits.length > 0
      ? "BLOCKED"
      : referenceHits.length > 0 || skippedStatus === "WARN"
        ? "WARN"
        : "OK";

  checks.push({
    id: "secret-scan",
    status,
    message:
      blockerHits.length > 0
        ? `${blockerHits.length} high-confidence secret patterns were found`
        : referenceHits.length > 0
          ? `${referenceHits.length} sensitive marker references were found`
          : "No high-confidence secret patterns were found",
    details: {
      scannedFiles: files.length,
      blockerHits: blockerHits.length,
      referenceHits: referenceHits.length,
      skippedLargeFiles: skippedLargeFiles.length,
      blockerSample: blockerHits.slice(0, sampleLimit),
      referenceSample: referenceHits.slice(0, sampleLimit),
      skippedSample: skippedLargeFiles.slice(0, sampleLimit),
    },
  });
}

function collectRepoPaths(options = {}) {
  const includeDirectories = options.includeDirectories !== false;
  const includeFiles = options.includeFiles !== false;
  const skipContentsDirs = new Set(options.skipContentsDirs ?? []);
  const results = [];

  walk(rootDir);
  return results;

  function walk(currentDir) {
    const entries = readdirSync(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const absolutePath = join(currentDir, entry.name);
      const relativePath = normalizeRelPath(relative(rootDir, absolutePath));

      if (relativePath === ".git" || relativePath.startsWith(".git/")) {
        continue;
      }

      if (entry.isDirectory()) {
        if (includeDirectories) {
          results.push({ path: relativePath, type: "directory" });
        }

        if (skipContentsDirs.has(relativePath) || skipContentsDirs.has(entry.name)) {
          continue;
        }

        walk(absolutePath);
        continue;
      }

      if (includeFiles && entry.isFile()) {
        results.push({ path: relativePath, type: "file" });
      }
    }
  }
}

function compilePatternEntries(entries, fallbackId) {
  return entries
    .map((entry, index) => {
      const id = entry.id ?? `${fallbackId}-${index + 1}`;
      const flags = entry.flags ?? "i";
      const status = normalizeStatus(entry.status, "BLOCKED");

      try {
        return {
          id,
          regex: new RegExp(entry.pattern, flags),
          status,
        };
      } catch (error) {
        checks.push({
          id: `${fallbackId}-${id}`,
          status: "BLOCKED",
          message: `Invalid regex pattern ${id}: ${error.message}`,
        });
        return undefined;
      }
    })
    .filter(Boolean);
}

function runCommand(command, args) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    timeout: 5000,
    windowsHide: true,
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

function normalizeRelPath(value) {
  return String(value ?? "").replaceAll("\\", "/").replace(/^\.\//, "");
}

function normalizeFsPath(value) {
  return normalizeRelPath(resolve(value)).toLowerCase();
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

function isUnmergedStatus(status) {
  return ["DD", "AU", "UD", "UA", "DU", "AA", "UU"].includes(status);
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

function isAllowedPlaceholderHit(line, allowedPlaceholderSnippets) {
  const normalizedLine = line.toLowerCase();

  return allowedPlaceholderSnippets.some((snippet) =>
    normalizedLine.includes(String(snippet).toLowerCase()),
  );
}

function isGitIgnored(path) {
  const result = runCommand("git", ["check-ignore", "-q", "--", path]);
  return result.status === 0;
}

function printHumanReport(currentReport) {
  console.log(`First commit readiness status: ${currentReport.status}`);
  console.log(`Assertions: ${currentReport.assertions}`);
  console.log(
    `Summary: OK=${currentReport.totals.OK}, WARN=${currentReport.totals.WARN}, BLOCKED=${currentReport.totals.BLOCKED}`,
  );
  console.log("");

  for (const check of currentReport.checks) {
    console.log(`[${check.status}] ${check.id}: ${check.message}`);

    if (check.details?.branch) {
      console.log(`  branch: ${check.details.branch}`);
    }

    if (check.details?.total !== undefined) {
      console.log(
        `  status paths: total=${check.details.total}, untracked=${check.details.untracked}, deleted=${check.details.deleted}, unmerged=${check.details.unmerged}`,
      );
    }

    if (check.details?.blockers !== undefined) {
      console.log(
        `  path scan: blockers=${check.details.blockers}, warnings=${check.details.warnings}, scanned=${check.details.scannedPaths}`,
      );
    }

    if (check.details?.blockerHits !== undefined) {
      console.log(
        `  secret scan: blockerHits=${check.details.blockerHits}, referenceHits=${check.details.referenceHits}, scannedFiles=${check.details.scannedFiles}`,
      );
    }

    if (check.details?.lockFiles) {
      console.log(
        `  lockfiles: ${check.details.lockFiles.length > 0 ? check.details.lockFiles.join(", ") : "none"}`,
      );
    }

    if (check.details?.error) {
      console.log(`  note: ${check.details.error}`);
    }
  }

  if (currentReport.strict && currentReport.totals.BLOCKED > 0) {
    console.log("");
    console.log("Strict mode: blockers found, exiting with code 1.");
  }
}
