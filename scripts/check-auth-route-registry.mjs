import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const appDir = join(rootDir, "src/app");
const failures = [];
let assertions = 0;
const pageFileNames = new Set(["page.tsx", "page.ts", "page.jsx", "page.js"]);
const routeFileNames = new Set(["route.ts", "route.js"]);

const expected = readJson("tests/static/auth-route-registry-expected.json");
const registryContent = readRequired("src/modules/auth/auth-route-registry.ts");
const packageJson = readJson("package.json");
const staticSuiteContent = readRequired("scripts/check-static-suite.mjs");
const manifestContent = readRequired("tests/static/checks-manifest.json");
const decisionsContent = readRequired("docs/architecture/decisions.md");
const reportContent = readRequired("docs/operations/post-phase-8-auth-route-registry-report.md");
const driftReportContent = readRequired("docs/operations/post-phase-8-auth-route-drift-check-report.md");

const discoveredRoutes = discoverAppRoutes();
const registryEntries = parseRegistryEntries(registryContent);
const registryRoutes = registryEntries.map((entry) => entry.path).sort(compareRoutes);
const expectedRoutes = [...expected.requiredRoutes].sort(compareRoutes);

assertEqualArrays(
  discoveredRoutes.map((route) => route.path).sort(compareRoutes),
  expectedRoutes,
  "discovered app routes match expected route list",
);
assertEqualArrays(registryRoutes, expectedRoutes, "AUTH_ROUTE_REGISTRY routes match expected route list");
assertNoDuplicates(registryRoutes, "AUTH_ROUTE_REGISTRY route");
assertNoDuplicates(discoveredRoutes.map((route) => route.path), "Next app route");

for (const route of discoveredRoutes) {
  assertions += 1;
  const entry = registryEntries.find((candidate) => candidate.path === route.path);
  if (!entry) {
    fail(`${route.path}: discovered route missing from AUTH_ROUTE_REGISTRY (${route.file})`);
    continue;
  }

  if (route.kind === "route_handler") {
    assertions += 1;
    if (!["demo_api", "provider_webhook"].includes(entry.surface ?? "")) {
      fail(`${route.path}: route handler must use demo_api or provider_webhook surface`);
    }
  }

  if (route.kind === "page") {
    assertions += 1;
    if (!["landing", "app_page", "admin_page"].includes(entry.surface ?? "")) {
      fail(`${route.path}: page route must use landing, app_page, or admin_page surface`);
    }
  }
}

for (const entry of registryEntries) {
  assertions += 1;
  if (entry.helper === "protectedEntry") {
    assertProtectedEntry(entry);
  }
}

assertSpecialRoutes(registryEntries);
requireMarkers("src/modules/auth/auth-route-registry.ts", [
  "humanSessionRequired",
  "providerSignatureRequired",
  "tenantMappingRequired",
  "realDataAllowed: false",
  "middlewareInstalled: false",
  "providerWebhookEntry",
]);
requireMarkers("src/modules/auth/index.ts", [
  "AUTH_ROUTE_REGISTRY",
  "getAuthRouteRegistryEntry",
  "listAuthRouteRegistryEntries",
  "listAuthRouteRegistryPermissions",
]);
requireMarkers("tests/unit/auth-route-registry.test.ts", [
  "registered onboarding route allows authenticated user before organization creation",
  "registered provider webhook does not depend on a human session guard",
]);
requireText(packageJson.scripts?.["check:auth-routes"], "node scripts/check-auth-route-registry.mjs", "package.json check:auth-routes script");
requireText(staticSuiteContent, "auth-route-registry", "static suite includes auth route registry check");
requireText(manifestContent, "STATIC-AUTH-ROUTE-REGISTRY", "checks manifest includes auth route registry check");
requireText(decisionsContent, "ADR-0050 - Static auth route registry drift check", "ADR-0050 exists");
requireText(reportContent, "checagem estatica", "operation report documents static check next step");
requireText(driftReportContent, "Auth route drift check", "drift check report exists");
requireText(driftReportContent, "check:auth-routes", "drift check report documents package script");

forbidMarkers(
  [
    "tests/static/auth-route-registry-expected.json",
  ],
  [
    "fetch(",
    "PrismaClient",
    "MercadoPago",
    "OPENAI_API_KEY",
    "WHATSAPP_ACCESS",
    "sk-proj-",
    "process.env",
  ],
);

if (failures.length > 0) {
  console.error("Auth route registry drift check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Auth route registry drift check passed (${assertions} assertions).`);

function discoverAppRoutes() {
  const routes = [];

  walk(appDir, (file) => {
    const rel = relative(appDir, file).split(sep).join("/");
    const fileName = rel.split("/").at(-1);

    if (!pageFileNames.has(fileName) && !routeFileNames.has(fileName)) {
      return;
    }

    const segments = rel.split("/").slice(0, -1);
    const routePath = routePathFromSegments(segments);

    if (!routePath) {
      return;
    }

    routes.push({
      file: `src/app/${rel}`,
      kind: routeFileNames.has(fileName) ? "route_handler" : "page",
      path: routePath,
    });
  });

  return routes.sort((left, right) => compareRoutes(left.path, right.path));
}

function routePathFromSegments(segments) {
  const kept = [];
  for (const segment of segments) {
    if (!segment) {
      continue;
    }
    if (expected.ignoredAppSegments.includes(segment)) {
      return null;
    }
    if (segment.startsWith(expected.ignoredPrivateSegmentPrefix)) {
      return null;
    }
    if (segment.startsWith("(") && segment.endsWith(")")) {
      continue;
    }
    kept.push(segment);
  }

  return kept.length === 0 ? "/" : `/${kept.join("/")}`;
}

function parseRegistryEntries(content) {
  const entries = [];
  const entryPattern = /(publicEntry|protectedEntry|providerWebhookEntry)\(\{([\s\S]*?)\n  \}\)/g;

  for (const match of content.matchAll(entryPattern)) {
    const helper = match[1];
    const body = match[2];
    const path = extractString(body, "path");
    const id = extractString(body, "id");
    const surface = helper === "providerWebhookEntry" ? "provider_webhook" : extractString(body, "surface");
    const requiredPermission = extractString(body, "requiredPermission");
    const requireActiveOrganization = extractBoolean(body, "requireActiveOrganization");

    assertions += 1;
    if (!path) {
      fail(`${helper}: missing path`);
      continue;
    }

    entries.push({
      helper,
      id,
      path,
      surface,
      requiredPermission,
      requireActiveOrganization,
    });
  }

  assertions += 1;
  if (entries.length === 0) {
    fail("AUTH_ROUTE_REGISTRY has no parsed entries");
  }

  return entries;
}

function assertProtectedEntry(entry) {
  if (entry.path === expected.specialRoutes.initialOnboarding.path) {
    assertions += 1;
    if (entry.requireActiveOrganization !== false) {
      fail(`${entry.path}: onboarding must not require active organization before first organization creation`);
    }
    assertions += 1;
    if (entry.requiredPermission) {
      fail(`${entry.path}: onboarding must not require RBAC permission before first organization creation`);
    }
    return;
  }

  assertions += 1;
  if (!entry.requiredPermission) {
    fail(`${entry.path}: protected route must declare requiredPermission`);
  }

  assertions += 1;
  if (entry.requireActiveOrganization === false) {
    fail(`${entry.path}: protected route must require active organization unless explicitly special-cased`);
  }
}

function assertSpecialRoutes(entries) {
  const onboarding = entries.find((entry) => entry.path === expected.specialRoutes.initialOnboarding.path);
  const webhook = entries.find((entry) => entry.path === expected.specialRoutes.officialWhatsappWebhook.path);

  assertions += 1;
  if (!onboarding || onboarding.helper !== "protectedEntry") {
    fail("/onboarding must be a protected human-session route");
  }

  assertions += 1;
  if (!webhook || webhook.helper !== "providerWebhookEntry") {
    fail("/api/whatsapp/official/webhook must use providerWebhookEntry");
  }

  requireMarkers("src/modules/auth/auth-route-registry.ts", [
    "humanSessionRequired: true",
    "providerSignatureRequired: true",
    "tenantMappingRequired: true",
  ]);
}

function walk(dir, onFile) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      walk(fullPath, onFile);
      continue;
    }
    onFile(fullPath);
  }
}

function extractString(body, key) {
  const match = body.match(new RegExp(`${key}:\\s*"([^"]+)"`));
  return match?.[1];
}

function extractBoolean(body, key) {
  const match = body.match(new RegExp(`${key}:\\s*(true|false)`));
  return match ? match[1] === "true" : undefined;
}

function requireMarkers(file, markers) {
  const content = readRequired(file);
  for (const marker of markers) {
    requireText(content, marker, `${file} marker`);
  }
}

function forbidMarkers(files, markers) {
  for (const file of files) {
    const content = readRequired(file);
    for (const marker of markers) {
      assertions += 1;
      if (content.includes(marker)) {
        fail(`${file}: forbidden marker "${marker}"`);
      }
    }
  }
}

function requireText(content, marker, label) {
  assertions += 1;
  if (typeof content !== "string" || !content.includes(marker)) {
    fail(`${label}: missing "${marker}"`);
  }
}

function assertNoDuplicates(values, label) {
  const seen = new Set();
  for (const value of values) {
    assertions += 1;
    if (seen.has(value)) {
      fail(`${label}: duplicate ${value}`);
    }
    seen.add(value);
  }
}

function assertEqualArrays(actual, expectedValues, label) {
  assertions += 1;
  if (actual.length !== expectedValues.length) {
    fail(`${label}: length mismatch actual=${actual.length} expected=${expectedValues.length}`);
    return;
  }

  for (let index = 0; index < expectedValues.length; index += 1) {
    assertions += 1;
    if (actual[index] !== expectedValues[index]) {
      fail(`${label}: expected ${expectedValues[index]} at index ${index}, got ${actual[index]}`);
    }
  }
}

function compareRoutes(left, right) {
  return left.localeCompare(right);
}

function readJson(file) {
  const content = readRequired(file);
  try {
    return JSON.parse(content);
  } catch (error) {
    fail(`${file}: invalid JSON (${error.message})`);
    return {};
  }
}

function readRequired(file) {
  assertions += 1;
  const path = join(rootDir, file);
  if (!existsSync(path)) {
    fail(`${file}: missing required file`);
    return "";
  }
  return readFileSync(path, "utf8");
}

function fail(message) {
  failures.push(message);
}
