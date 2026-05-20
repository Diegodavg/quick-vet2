import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const expectedFile = "tests/static/post-phase-1-unit-test-readiness.json";
const strictMode = process.argv.includes("--strict");
const jsonMode = process.argv.includes("--json");

const checks = [];
let assertions = 0;

const expected = readExpected();

if (expected) {
  validateExpectedRoot(expected);
  validateRequiredFiles(expected);
  validatePackageScriptPlan(expected);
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

function validateExpectedRoot(config) {
  requireExact(config, "phase", "post-phase-1", expectedFile);
  requireExact(config, "noDependency", true, expectedFile);
  requireExact(config, "providerFree", true, expectedFile);
  requireExact(config, "realProviderCallsAllowed", false, expectedFile);
  requireExact(config, "globalSuiteWiringAllowedByThisTask", false, expectedFile);

  checks.push({
    id: "expected-root-policy",
    status: "OK",
    message: "post-phase-1 policy is static, provider-free, and not wired globally",
  });
}

function validateRequiredFiles(config) {
  const files = config.artifacts?.requiredFiles;

  assertions += 1;
  if (!Array.isArray(files) || files.length === 0) {
    checks.push({
      id: "required-files-config",
      status: "BLOCKED",
      message: `${expectedFile} must define artifacts.requiredFiles`,
    });
    return;
  }

  for (const fileConfig of files) {
    validateRequiredFile(config, fileConfig);
  }
}

function validateRequiredFile(config, fileConfig) {
  const id = fileConfig.id ?? "required-file";
  const path = normalizeRepoPath(fileConfig.path);
  const absolutePath = join(rootDir, path);
  const missingStatus = normalizeStatus(fileConfig.missingStatus, "BLOCKED");

  assertions += 1;
  if (!isSafeRepoPath(path)) {
    checks.push({
      id,
      status: "BLOCKED",
      message: `${fileConfig.path ?? "(missing path)"} must be a repo-relative path`,
    });
    return;
  }

  assertions += 1;
  if (!existsSync(absolutePath)) {
    checks.push({
      id,
      status: missingStatus,
      message: `${path} is missing`,
      details: { path },
    });
    return;
  }

  const content = readFileSync(absolutePath, "utf8");
  checks.push({
    id,
    status: "OK",
    message: `${path} exists`,
    details: { path },
  });

  validateBasicHygiene(path, content);
  validateRequiredMarkers(path, content, fileConfig.requiredMarkers ?? []);

  if (fileConfig.kind === "tsconfig") {
    validateTsConfig(path, content, config.tsconfigPolicy ?? {});
  }

  if (fileConfig.kind === "runner") {
    validateRunner(path, content, config.runnerPolicy ?? {}, config);
  }

  if (fileConfig.kind === "unit-test") {
    validateUnitTest(path, content, config.unitTestPolicy ?? {}, config);
  }
}

function validateBasicHygiene(path, content) {
  assertions += 1;
  if (!isAscii(content)) {
    checks.push({
      id: `ascii-${path}`,
      status: "WARN",
      message: `${path} contains non-ASCII characters`,
    });
  } else {
    checks.push({
      id: `ascii-${path}`,
      status: "OK",
      message: `${path} is ASCII-only`,
    });
  }

  const secretHits = findSubstringHits(content, expected.secretMarkers ?? []);
  assertions += Math.max(1, (expected.secretMarkers ?? []).length);
  checks.push({
    id: `secret-markers-${path}`,
    status: secretHits.length === 0 ? "OK" : "BLOCKED",
    message:
      secretHits.length === 0
        ? `${path} has no high-confidence secret markers`
        : `${path} contains high-confidence secret markers`,
    details: {
      hits: secretHits,
    },
  });
}

function validateRequiredMarkers(path, content, markers) {
  const missing = [];

  for (const marker of markers) {
    assertions += 1;
    if (!content.includes(marker)) {
      missing.push(marker);
    }
  }

  checks.push({
    id: `markers-${path}`,
    status: missing.length === 0 ? "OK" : "BLOCKED",
    message:
      missing.length === 0
        ? `${path} contains required readiness markers`
        : `${path} is missing required readiness markers`,
    details: {
      missing,
    },
  });
}

function validateTsConfig(path, content, policy) {
  let tsconfig;

  try {
    tsconfig = JSON.parse(content);
  } catch (error) {
    checks.push({
      id: "unit-tsconfig-json",
      status: "BLOCKED",
      message: `${path} is invalid JSON: ${error.message}`,
    });
    return;
  }

  const allowedExtends = policy.recommendedExtends ?? [];
  assertions += 1;
  checks.push({
    id: "unit-tsconfig-extends",
    status: allowedExtends.includes(tsconfig.extends) ? "OK" : "WARN",
    message: allowedExtends.includes(tsconfig.extends)
      ? `${path} extends base tsconfig`
      : `${path} should extend one of: ${allowedExtends.join(", ")}`,
    details: { actual: tsconfig.extends ?? "" },
  });

  validateTsConfigEmission(path, tsconfig, policy.emissionPolicy ?? {});

  if (policy.recommendedCompilerOptions?.strict === true) {
    assertions += 1;
    const strict = tsconfig.compilerOptions?.strict;
    checks.push({
      id: "unit-tsconfig-strict",
      status: strict === false ? "WARN" : "OK",
      message:
        strict === false
          ? `${path} disables strict mode`
          : `${path} keeps strict mode inherited or enabled`,
    });
  }

  const typesIncludes = policy.recommendedCompilerOptions?.typesIncludes ?? [];
  if (typesIncludes.length > 0) {
    const types = tsconfig.compilerOptions?.types ?? [];
    const missingTypes = typesIncludes.filter((item) => !types.includes(item));
    assertions += typesIncludes.length;
    checks.push({
      id: "unit-tsconfig-types",
      status: missingTypes.length === 0 ? "OK" : "WARN",
      message:
        missingTypes.length === 0
          ? `${path} includes recommended Node test types`
          : `${path} should include recommended test types: ${missingTypes.join(", ")}`,
      details: { missing: missingTypes },
    });
  }

  validateIncludeGroups(
    path,
    tsconfig.include ?? [],
    policy.requiredIncludeGroups ?? [],
  );
  validateForbiddenIncludes(path, tsconfig.include ?? [], policy.forbiddenIncludes ?? []);
  validateRecommendedExcludes(path, tsconfig.exclude ?? [], policy.recommendedExcludes ?? []);
}

function validateRunner(path, content, policy, config) {
  validateBareImports(path, content, policy.allowedBareImports ?? [], []);
  validateProviderMarkers(path, content, config.forbiddenProviderMarkers ?? []);

  const commandHits = findSubstringHits(content, policy.forbiddenCommandMarkers ?? []);
  assertions += Math.max(1, (policy.forbiddenCommandMarkers ?? []).length);
  checks.push({
    id: "unit-runner-forbidden-commands",
    status: commandHits.length === 0 ? "OK" : "BLOCKED",
    message:
      commandHits.length === 0
        ? `${path} does not install packages, run builds, migrations, network tools, or provider commands`
        : `${path} contains forbidden command markers`,
    details: { hits: commandHits },
  });
}

function validateUnitTest(path, content, policy, config) {
  validateBareImports(
    path,
    content,
    policy.allowedBareImports ?? [],
    policy.allowedLocalImportPrefixes ?? [],
  );
  validateProviderMarkers(path, content, config.forbiddenProviderMarkers ?? []);

  const focusHits = findSubstringHits(content, policy.forbiddenFocusOrSkipMarkers ?? []);
  assertions += Math.max(1, (policy.forbiddenFocusOrSkipMarkers ?? []).length);
  checks.push({
    id: "unit-test-focus-skip",
    status: focusHits.length === 0 ? "OK" : "BLOCKED",
    message:
      focusHits.length === 0
        ? `${path} has no focused, skipped, or snapshot tests`
        : `${path} contains focused, skipped, or snapshot test markers`,
    details: { hits: focusHits },
  });
}

function validatePackageScriptPlan(config) {
  const packagePath = join(rootDir, "package.json");
  const expectedScripts = config.artifacts?.futurePackageScripts ?? [];

  assertions += 1;
  if (!existsSync(packagePath)) {
    checks.push({
      id: "package-json",
      status: "BLOCKED",
      message: "package.json is missing",
    });
    return;
  }

  let packageJson;
  try {
    packageJson = JSON.parse(readFileSync(packagePath, "utf8"));
  } catch (error) {
    checks.push({
      id: "package-json",
      status: "BLOCKED",
      message: `package.json is invalid JSON: ${error.message}`,
    });
    return;
  }

  checks.push({
    id: "package-json",
    status: "OK",
    message: "package.json parsed for future coordinator integration check",
  });

  for (const scriptPlan of expectedScripts) {
    const scriptName = scriptPlan.name;
    const expectedCommand = scriptPlan.expectedCommand;
    const actualCommand = packageJson.scripts?.[scriptName];
    const missingStatus = normalizeStatus(scriptPlan.missingStatus, "WARN");

    assertions += 1;
    if (typeof actualCommand !== "string" || actualCommand.trim() === "") {
      checks.push({
        id: `package-script-${scriptName}`,
        status: missingStatus,
        message: `${scriptName} is not wired yet; coordinator integration is pending`,
        details: { expectedCommand },
      });
      continue;
    }

    const commandMatches = actualCommand.trim() === expectedCommand;
    checks.push({
      id: `package-script-${scriptName}`,
      status: commandMatches ? "OK" : "WARN",
      message: commandMatches
        ? `${scriptName} points to the provider-free unit runner`
        : `${scriptName} exists but differs from the expected provider-free runner command`,
      details: {
        expectedCommand,
        actualCommand,
      },
    });
  }
}

function validateTsConfigEmission(path, tsconfig, policy) {
  const noEmit = tsconfig.compilerOptions?.noEmit;
  const outDir = normalizeRepoPath(tsconfig.compilerOptions?.outDir ?? "");
  const noEmitAllowed = policy.noEmitTrueAllowed === true && noEmit === true;
  const emitToTmpAllowed =
    policy.emitToTmpAllowed === true &&
    noEmit === false &&
    outDir.startsWith(policy.outDirPrefix ?? "tmp/");

  assertions += 2;
  checks.push({
    id: "unit-tsconfig-emission",
    status: noEmitAllowed || emitToTmpAllowed ? "OK" : "BLOCKED",
    message:
      noEmitAllowed || emitToTmpAllowed
        ? `${path} has an acceptable unit-test emission policy`
        : `${path} must either keep noEmit=true or emit only to an allowed tmp outDir`,
    details: { noEmit, outDir },
  });
}

function validateIncludeGroups(path, actual, groups) {
  const missingGroups = groups.filter(
    (group) => !group.some((candidate) => actual.includes(candidate)),
  );
  assertions += groups.flat().length;
  checks.push({
    id: "unit-tsconfig-include",
    status: missingGroups.length === 0 ? "OK" : "BLOCKED",
    message:
      missingGroups.length === 0
        ? `${path} include covers unit source and test paths`
        : `${path} include is missing required unit source or test path groups`,
    details: { missing: missingGroups.map((group) => group.join(" or ")) },
  });
}

function validateForbiddenIncludes(path, actual, forbidden) {
  const hits = forbidden.filter((item) => actual.includes(item));
  assertions += Math.max(1, forbidden.length);
  checks.push({
    id: "unit-tsconfig-forbidden-includes",
    status: hits.length === 0 ? "OK" : "BLOCKED",
    message:
      hits.length === 0
        ? `${path} does not include integration or e2e test scopes`
        : `${path} includes forbidden non-unit scopes`,
    details: { hits },
  });
}

function validateRecommendedExcludes(path, actual, recommended) {
  const missing = recommended.filter((item) => !actual.includes(item));
  assertions += recommended.length;
  checks.push({
    id: "unit-tsconfig-exclude",
    status: missing.length === 0 ? "OK" : "WARN",
    message:
      missing.length === 0
        ? `${path} excludes recommended non-source directories`
        : `${path} should exclude recommended non-source directories`,
    details: { missing },
  });
}

function validateBareImports(path, content, allowedBareImports, allowedLocalPrefixes) {
  const imports = extractImports(content);
  const unexpected = imports.filter((specifier) => {
    if (allowedBareImports.includes(specifier)) {
      return false;
    }

    return !allowedLocalPrefixes.some((prefix) => specifier.startsWith(prefix));
  });

  assertions += Math.max(1, imports.length);
  checks.push({
    id: `imports-${path}`,
    status: unexpected.length === 0 ? "OK" : "BLOCKED",
    message:
      unexpected.length === 0
        ? `${path} imports only allowed Node or local modules`
        : `${path} imports disallowed bare modules`,
    details: {
      imports,
      unexpected,
    },
  });
}

function validateProviderMarkers(path, content, markers) {
  const hits = findSubstringHits(content, markers);
  assertions += Math.max(1, markers.length);
  checks.push({
    id: `provider-markers-${path}`,
    status: hits.length === 0 ? "OK" : "BLOCKED",
    message:
      hits.length === 0
        ? `${path} has no forbidden provider, network, SDK, or credential markers`
        : `${path} contains forbidden provider, network, SDK, or credential markers`,
    details: { hits },
  });
}

function extractImports(content) {
  const imports = new Set();
  const patterns = [
    /\bimport(?:\s+type)?(?:[\s\S]*?\sfrom\s*)?["']([^"']+)["']/g,
    /\bimport\(\s*["']([^"']+)["']\s*\)/g,
    /\brequire\(\s*["']([^"']+)["']\s*\)/g,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(content)) !== null) {
      imports.add(match[1]);
    }
  }

  return Array.from(imports).sort();
}

function findSubstringHits(content, markers) {
  return markers
    .filter((marker) => typeof marker === "string" && marker.length > 0)
    .filter((marker) => content.includes(marker));
}

function requireExact(object, key, expectedValue, file) {
  assertions += 1;
  if (object?.[key] !== expectedValue) {
    checks.push({
      id: `expected-${key}`,
      status: "BLOCKED",
      message: `${file}: ${key} must be ${String(expectedValue)}`,
      details: { actual: object?.[key] },
    });
  }
}

function normalizeStatus(value, fallback) {
  return ["OK", "WARN", "BLOCKED"].includes(value) ? value : fallback;
}

function normalizeRepoPath(value) {
  return String(value ?? "").replaceAll("\\", "/").replace(/^\.\//, "");
}

function isSafeRepoPath(value) {
  if (!value || value.startsWith("/") || /^[A-Za-z]:/.test(value)) {
    return false;
  }

  const normalized = normalize(value);
  return normalized !== ".." && !normalized.startsWith(`..${sep}`);
}

function isAscii(value) {
  return /^[\x00-\x7F]*$/.test(value);
}

function printHumanReport(currentReport) {
  console.log(`Post-phase 1 unit test readiness status: ${currentReport.status}`);
  console.log(`Assertions: ${currentReport.assertions}`);
  console.log(
    `Summary: OK=${currentReport.totals.OK}, WARN=${currentReport.totals.WARN}, BLOCKED=${currentReport.totals.BLOCKED}`,
  );
  console.log("");

  for (const check of currentReport.checks) {
    console.log(`[${check.status}] ${check.id}: ${check.message}`);

    if (check.details?.path) {
      console.log(`  path: ${check.details.path}`);
    }
    if (Array.isArray(check.details?.missing) && check.details.missing.length > 0) {
      console.log(`  missing: ${check.details.missing.join(", ")}`);
    }
    if (Array.isArray(check.details?.unexpected) && check.details.unexpected.length > 0) {
      console.log(`  unexpected imports: ${check.details.unexpected.join(", ")}`);
    }
    if (Array.isArray(check.details?.hits) && check.details.hits.length > 0) {
      console.log(`  hits: ${check.details.hits.join(", ")}`);
    }
    if (check.details?.expectedCommand) {
      console.log(`  expected command: ${check.details.expectedCommand}`);
    }
  }

  if (currentReport.strict && currentReport.totals.BLOCKED > 0) {
    console.log("");
    console.log("Strict mode: blockers found, exiting with code 1.");
  }
}
