import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const strict = process.argv.includes("--strict");
const failures = [];
const warnings = [];
let assertionCount = 0;

const requiredChecks = [
  {
    file: "src/modules/auth/index.ts",
    markers: [
      "decideAuthAccess",
      "buildSessionPrincipal",
      "hasSessionMembership",
      "AuthSession",
    ],
  },
  {
    file: "src/modules/auth/types.ts",
    markers: [
      "export type AuthProvider",
      "export interface AuthSession",
      "export interface AuthPolicyDecision",
      "activeOrganizationId",
      "clinicalProfile",
    ],
  },
  {
    file: "src/modules/auth/auth-policy.ts",
    markers: [
      "missing_session",
      "membership_missing",
      "membership_not_active",
      "Clinical access remains limited until professional profile validation is approved.",
    ],
  },
  {
    file: "src/modules/organizations/index.ts",
    markers: ["decideTenantAccess", "ROLE_PERMISSIONS", "isMembershipActive"],
  },
  {
    file: "src/modules/organizations/types.ts",
    markers: [
      "export type MembershipRole",
      "export interface TenantIsolationDecision",
      "export type OrganizationPermission",
      "clinical.advanced_support",
    ],
  },
  {
    file: "src/modules/organizations/organization-policy.ts",
    markers: [
      "permission_denied",
      "active_organization_mismatch",
      "findMembershipForOrganization",
      "canManageRole",
    ],
  },
  {
    file: "src/modules/users/index.ts",
    markers: [
      "validateProfileSubmission",
      "validateVeterinarianProfileSubmission",
      "validateStudentProfileSubmission",
      "validateAttendantProfileSubmission",
    ],
  },
  {
    file: "src/modules/users/types.ts",
    markers: [
      "ClinicalProfileType",
      "ProfileValidationStatus",
      "ClinicalAccessMode",
      "CrmvCredential",
      "StudentCredential",
      "AttendantOrganizationLink",
    ],
  },
  {
    file: "src/modules/users/profile-validation.ts",
    markers: [
      "CRMV approval requires external registry verification or manual review.",
      "Student access must remain educational",
      "Attendant access is limited to triage",
      "requiresHumanReview",
    ],
  },
  {
    file: "src/modules/core/access-policy.ts",
    markers: [
      "clinical_reasoning",
      "medication_dosing",
      "Students cannot access advanced clinical decision support",
      "Attendants cannot access advanced clinical recommendations.",
    ],
  },
  {
    file: "src/modules/core/trial-policy.ts",
    markers: ["maxDays: 7", "maxCountedMessages: 30", "countAssistantResponses: false"],
  },
  {
    file: "src/modules/core/clinical-safety.ts",
    markers: [
      "respiratory_distress",
      "urinary_obstruction",
      "autonomous_prescription",
      "atendimento veterinario presencial",
    ],
  },
  {
    file: "docs/architecture/tenant-isolation-policy.md",
    markers: ["organizationId", "cross-tenant", "RAG", "billing", "audit"],
  },
  {
    file: "docs/architecture/auth-security-checklist.md",
    markers: ["tokens", "cookies", "profile validation", "audit", "LGPD"],
  },
  {
    file: "specs/acceptance/auth-security-acceptance.md",
    markers: ["cross-tenant", "profile validation", "logs", "tenant", "clinico"],
  },
  {
    file: "tests/unit/local-auth-adapter.test-plan.md",
    markers: ["LAD-001", "LAD-010", "AuthProviderAdapter", "local_dev", "sensitive logs"],
  },
  {
    file: "tests/integration/persistence-readiness.test-plan.md",
    markers: ["PERSIST-001", "PERSIST-012", "organizationId", "Prisma", "No migration"],
  },
];

const plannedStrictChecks = [
  {
    file: "src/modules/auth/provider-adapter.ts",
    markers: [
      /export\s+interface\s+AuthProviderAdapter\b/,
      "getSession",
      "requireUser",
      "signOut",
      /AuthProviderAdapter(Error|Failure|Result)/,
    ],
  },
  {
    file: "src/modules/auth/local-auth-adapter.ts",
    markers: [
      /(createLocalAuthAdapter|LocalAuthAdapter)/,
      "local_dev",
      "decideAuthAccess",
      "DEV_AUTH_SESSIONS",
    ],
  },
  {
    file: "src/modules/auth/dev-session-fixtures.ts",
    markers: [
      /(buildDevAuthSession|DEV_AUTH_SESSIONS|devAuthSessions)/,
      "veterinarian",
      "student",
      "attendant",
      "hospitalClinician",
    ],
  },
  {
    file: "src/modules/auth/index.ts",
    markers: ["provider-adapter.js", "local-auth-adapter.js", "dev-session-fixtures.js"],
  },
  {
    file: "prisma/schema.prisma",
    markers: [
      /model\s+User\b/,
      /model\s+Organization\b/,
      /model\s+Membership\b/,
      /model\s+ClinicalProfile\b/,
      /model\s+AuditLog\b/,
      "organizationId",
      "@@unique",
    ],
  },
  {
    file: "docs/architecture/data-model.md",
    markers: ["User", "Organization", "Membership", "ClinicalProfile", "AuditLog"],
  },
  {
    file: "specs/features/persistence.md",
    markers: ["PostgreSQL", "Prisma", "organizationId", "Multi-tenant"],
  },
  {
    file: "specs/acceptance/persistence-acceptance.md",
    markers: ["Persistence", "Tenant Isolation", "audit", "schema"],
  },
];

for (const check of requiredChecks) {
  requireMarkers(check.file, check.markers);
}

for (const check of plannedStrictChecks) {
  if (existsRel(check.file)) {
    requireMarkers(check.file, check.markers);
  } else if (strict) {
    fail(`${check.file}: required in --strict mode`);
  } else {
    warn(`${check.file}: skipped planned F1.2 check because the file does not exist yet`);
  }
}

checkScenarioFile("tests/domain-scenarios/auth-org-profile-scenarios.json");
checkNoRuntimeProviderIntegration();

if (failures.length > 0) {
  console.error("Source contract check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  if (warnings.length > 0) {
    console.error("");
    console.error("Warnings:");
    for (const warning of warnings) {
      console.error(`- ${warning}`);
    }
  }
  process.exit(1);
}

console.log(`Source contract check passed (${assertionCount} assertions).`);

if (warnings.length > 0) {
  console.log("Planned checks skipped:");
  for (const warning of warnings) {
    console.log(`- ${warning}`);
  }
  console.log("Run with --strict after F1.2-B and F1.2-C complete.");
}

function requireMarkers(file, markers) {
  const content = readRequired(file);

  for (const marker of markers) {
    assertionCount += 1;
    if (marker instanceof RegExp) {
      if (!marker.test(content)) {
        fail(`${file}: missing marker ${marker}`);
      }
      continue;
    }

    if (!content.includes(marker)) {
      fail(`${file}: missing marker "${marker}"`);
    }
  }
}

function checkScenarioFile(file) {
  const content = readRequired(file);
  assertionCount += 1;

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    fail(`${file}: invalid JSON (${error.message})`);
    return;
  }

  const scenarios = parsed.scenarios;
  if (!Array.isArray(scenarios)) {
    fail(`${file}: scenarios must be an array`);
    return;
  }

  const requiredIds = [
    "AOP-001",
    "AOP-002",
    "AOP-003",
    "AOP-004",
    "AOP-005",
    "AOP-006",
    "AOP-007",
    "AOP-008",
    "AOP-009",
    "AOP-010",
    "AOP-011",
    "AOP-012",
  ];
  const ids = new Set();

  for (const scenario of scenarios) {
    assertionCount += 1;
    if (!scenario.id || !scenario.area || !scenario.title) {
      fail(`${file}: every scenario must include id, area, and title`);
      continue;
    }
    if (ids.has(scenario.id)) {
      fail(`${file}: duplicate scenario id ${scenario.id}`);
    }
    ids.add(scenario.id);

    for (const key of ["given", "when", "then", "riskTags"]) {
      if (!Array.isArray(scenario[key]) || scenario[key].length === 0) {
        fail(`${file}: ${scenario.id} must include non-empty ${key}`);
      }
    }
  }

  for (const id of requiredIds) {
    assertionCount += 1;
    if (!ids.has(id)) {
      fail(`${file}: missing required scenario ${id}`);
    }
  }

  const serialized = JSON.stringify(parsed);
  const requiredMarkers = [
    "local-auth-adapter",
    "tenant-isolation",
    "profile-validation",
    "persistence-readiness",
    "veterinarian",
    "student",
    "attendant",
    "cross-tenant",
    "LGPD",
  ];

  for (const marker of requiredMarkers) {
    assertionCount += 1;
    if (!serialized.includes(marker)) {
      fail(`${file}: missing domain marker "${marker}"`);
    }
  }
}

function checkNoRuntimeProviderIntegration() {
  const files = [
    "src/modules/auth/provider-adapter.ts",
    "src/modules/auth/local-auth-adapter.ts",
    "src/modules/auth/dev-session-fixtures.ts",
    "src/app/dashboard/page.tsx",
    "src/app/admin/page.tsx",
  ];
  const forbiddenMarkers = [
    "ClerkProvider",
    "createClient(",
    "fetch(",
    "MercadoPago",
    "OPENAI_API_KEY",
    "sk-proj-",
    "WHATSAPP_ACCESS",
  ];

  for (const file of files) {
    if (!existsRel(file)) {
      continue;
    }

    const content = readFileSync(abs(file), "utf8");
    for (const marker of forbiddenMarkers) {
      assertionCount += 1;
      if (content.includes(marker)) {
        fail(`${file}: forbidden runtime integration marker "${marker}"`);
      }
    }
  }
}

function readRequired(file) {
  assertionCount += 1;
  if (!existsRel(file)) {
    fail(`${file}: missing required file`);
    return "";
  }

  return readFileSync(abs(file), "utf8");
}

function existsRel(file) {
  return existsSync(abs(file));
}

function abs(file) {
  return join(rootDir, file);
}

function fail(message) {
  failures.push(message);
}

function warn(message) {
  warnings.push(message);
}
