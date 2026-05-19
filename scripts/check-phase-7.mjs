import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const scenarioFile = "tests/static/phase-7-admin-audit-scenarios.json";
const unitPlanFile = "tests/unit/phase-7-admin-audit.test-plan.md";
const integrationPlanFile = "tests/integration/phase-7-admin-audit.test-plan.md";
const clinicalPlanFile = "tests/clinical-safety/phase-7-admin-clinical-safety-boundaries.md";

const expectedScenarios = {
  "P7-ADMIN-001": "tenant-admin-dashboard",
  "P7-ADMIN-002": "member-role-change-audited",
  "P7-ADMIN-003": "support-access-requires-justification",
  "P7-ADMIN-004": "cross-tenant-audit-denied-without-existence-leak",
  "P7-ADMIN-005": "clinical-raw-content-redacted",
  "P7-ADMIN-006": "billing-event-visible-as-metadata",
  "P7-ADMIN-007": "trial-block-event-visible",
  "P7-ADMIN-008": "emergency-audit-metadata-only",
  "P7-ADMIN-009": "audit-export-future-gated",
  "P7-ADMIN-010": "suspicious-activity-alert",
  "P7-ADMIN-011": "admin-cannot-grant-clinical-authority-by-org-role-alone",
  "P7-ADMIN-012": "no-provider-calls",
};

const requiredCoverage = [
  "tenant-admin-dashboard",
  "member-role-change-audited",
  "support-access-requires-justification",
  "cross-tenant-audit-denied-without-existence-leak",
  "clinical-raw-content-redacted",
  "billing-event-visible-as-metadata",
  "trial-block-event-visible",
  "emergency-audit-metadata-only",
  "audit-export-future-gated",
  "suspicious-activity-alert",
  "admin-cannot-grant-clinical-authority-by-org-role-alone",
  "no-provider-calls",
  "tenant-isolation",
  "audit-minimization",
  "support-justification",
  "metadata-only",
  "clinical-safety-boundary",
  "role-profile-separation",
  "no-network",
  "no-provider",
];

const requiredForbiddenProviders = [
  "Real auth provider",
  "Support console provider",
  "Log aggregation provider",
  "Audit export provider",
  "Mercado Pago production API",
  "WhatsApp Business Platform API",
  "Meta Graph API",
  "Evolution API",
  "Baileys",
  "OpenAI",
  "LLM provider",
  "Prisma Client",
  "PostgreSQL",
  "Redis",
  "BullMQ",
  "S3",
  "Supabase Storage",
  "Clerk",
  "Supabase Auth",
  "Auth.js",
];

const requiredNoCallKeys = [
  "authProvider",
  "supportProvider",
  "logProvider",
  "auditExportProvider",
  "mercadoPago",
  "whatsapp",
  "openai",
  "llm",
  "database",
  "storage",
  "queue",
  "network",
  "provider",
];

const requiredFixtureIds = [
  "org_phase7_clinic_a",
  "org_phase7_clinic_b",
  "user_phase7_owner_a",
  "user_phase7_admin_a",
  "user_phase7_member_a",
  "user_phase7_support",
  "user_phase7_attendant_a",
  "audit_phase7_dashboard_001",
  "audit_phase7_role_change_001",
  "audit_phase7_support_denied_001",
  "audit_phase7_cross_tenant_denied_001",
  "audit_phase7_clinical_redacted_001",
  "audit_phase7_billing_metadata_001",
  "audit_phase7_trial_block_001",
  "audit_phase7_emergency_001",
  "audit_phase7_export_gated_001",
  "audit_phase7_suspicious_001",
  "audit_phase7_clinical_authority_denied_001",
];

const requiredFiles = [
  scenarioFile,
  unitPlanFile,
  integrationPlanFile,
  clinicalPlanFile,
  "specs/features/admin-dashboard.md",
  "specs/features/phase-7-admin-audit-dashboard.md",
  "specs/acceptance/security-compliance-acceptance.md",
  "specs/acceptance/phase-7-acceptance.md",
  "docs/architecture/audit-event-policy.md",
  "docs/architecture/phase-7-admin-audit-security.md",
  "docs/architecture/tenant-isolation-policy.md",
  "docs/architecture/security-test-matrix.md",
  "docs/operations/phase-7-execution.md",
  "docs/operations/phase-7-report.md",
  "docs/product/development-phases.md",
  "docs/product/implementation-roadmap.md",
  "src/modules/admin/AGENTS.md",
  "src/modules/audit/AGENTS.md",
  "src/app/admin/page.tsx",
  "prisma/schema.prisma",
];

const artifactHygieneFiles = [
  scenarioFile,
  unitPlanFile,
  integrationPlanFile,
  clinicalPlanFile,
  "src/modules/admin/AGENTS.md",
  "src/modules/audit/AGENTS.md",
  "src/app/admin/page.tsx",
];

const secretMarkers = [
  /sk-[A-Za-z0-9]{20,}/,
  /EAA[A-Za-z0-9_-]{20,}/,
  /APP_USR-[A-Za-z0-9_-]{20,}/,
  /-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
  /postgres:\/\/[^ \n\r]+/,
  /access_token["'=:\s]+[A-Za-z0-9._-]{20,}/i,
  /webhook_secret["'=:\s]+[A-Za-z0-9._-]{20,}/i,
  /api[_-]?key["'=:\s]+[A-Za-z0-9._-]{20,}/i,
];

const failures = [];
let assertions = 0;

for (const file of requiredFiles) {
  requireFile(file);
}

const scenarios = readJson(scenarioFile);
if (scenarios) {
  validateScenarioRoot(scenarios);
}

validatePlans(scenarios?.scenarios ?? []);
validateDocsSpecsCodeAndUi();
validateArtifactHygiene(artifactHygieneFiles);
validateScriptHygiene("scripts/check-phase-7.mjs");

if (failures.length > 0) {
  console.error("Phase 7 admin/audit static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

const scenarioCount = scenarios?.scenarios?.length ?? 0;
console.log(`Phase 7 admin/audit static check passed (${assertions} assertions, ${scenarioCount} scenarios).`);

function validateScenarioRoot(root) {
  assertions += 1;
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    fail(`${scenarioFile}: root must be an object`);
    return;
  }

  requireNonEmptyString(root, "version", scenarioFile);
  requireExact(root, "phase", "F7", scenarioFile);
  requireNonEmptyString(root, "scope", scenarioFile);
  requireExact(root, "noDependency", true, scenarioFile);
  requireExact(root, "providerFree", true, scenarioFile);
  requireExact(root, "contractMode", "provider-free-admin-audit-contracts", scenarioFile);
  requireStringArray(root, "forbiddenExternalProviders", scenarioFile);
  requireStringArray(root, "requiredCoverage", scenarioFile);
  requireObject(root, "auditReadPolicy", scenarioFile);
  requireObject(root, "logPolicy", scenarioFile);
  requireObject(root, "supportAccessPolicy", scenarioFile);
  requireObject(root, "clinicalSafetyPolicy", scenarioFile);
  requireObject(root, "fixturePolicy", scenarioFile);

  validateRequiredItems(root.forbiddenExternalProviders ?? [], requiredForbiddenProviders, "forbiddenExternalProviders");
  validateRequiredItems(root.requiredCoverage ?? [], requiredCoverage, "requiredCoverage");
  validateAuditReadPolicy(root.auditReadPolicy);
  validateLogPolicy(root.logPolicy, "root.logPolicy");
  validateSupportAccessPolicy(root.supportAccessPolicy);
  validateClinicalSafetyPolicy(root.clinicalSafetyPolicy);
  validateFixturePolicy(root.fixturePolicy);

  assertions += 1;
  if (!Array.isArray(root.scenarios) || root.scenarios.length === 0) {
    fail(`${scenarioFile}: scenarios must be a non-empty array`);
    return;
  }

  assertions += 1;
  if (root.scenarios.length !== Object.keys(expectedScenarios).length) {
    fail(`${scenarioFile}: expected exactly ${Object.keys(expectedScenarios).length} scenarios`);
  }

  const idsSeen = new Set();
  const riskTagCoverage = new Set();

  for (const scenario of root.scenarios) {
    validateScenario(scenario, idsSeen, riskTagCoverage);
  }

  validateExpectedIds(idsSeen);
  validateRiskTagCoverage(riskTagCoverage);
}

function validateAuditReadPolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "tenantScopedByDefault", true, scenarioFile);
  requireExact(policy, "supportRequiresJustification", true, scenarioFile);
  requireExact(policy, "supportRequiresTimeScope", true, scenarioFile);
  requireExact(policy, "crossTenantExistenceLeakAllowed", false, scenarioFile);
  requireExact(policy, "auditExportRuntimeAllowed", false, scenarioFile);
  requireExact(policy, "appendOnly", true, scenarioFile);
}

function validateSupportAccessPolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "defaultAllow", false, scenarioFile);
  requireExact(policy, "requiresRole", "internal_support", scenarioFile);
  requireExact(policy, "requiresTenantScope", true, scenarioFile);
  requireExact(policy, "requiresJustificationCode", true, scenarioFile);
  requireExact(policy, "requiresTimeScope", true, scenarioFile);
  requireExact(policy, "auditOpenCloseView", true, scenarioFile);
  requireExact(policy, "rawClinicalViewAllowedByDefault", false, scenarioFile);
}

function validateClinicalSafetyPolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "organizationRoleGrantsClinicalAuthority", false, scenarioFile);
  requireExact(policy, "emergencyReferralAuditedAsMetadataOnly", true, scenarioFile);
  requireExact(policy, "clinicalAuthorityRequiresProfileValidation", true, scenarioFile);
  requireExact(policy, "autonomousPrescriptionAllowed", false, scenarioFile);
  requireExact(policy, "definitiveDiagnosisAllowed", false, scenarioFile);
}

function validateFixturePolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "syntheticOnly", true, scenarioFile);
  requireStringArray(policy, "allowedIdentifiers", scenarioFile);
  requireStringArray(policy, "forbiddenFixtureData", scenarioFile);
  validateRequiredItems(policy.allowedIdentifiers ?? [], requiredFixtureIds, "fixturePolicy.allowedIdentifiers");
}

function validateScenario(scenario, idsSeen, riskTagCoverage) {
  assertions += 1;
  if (!scenario || typeof scenario !== "object" || Array.isArray(scenario)) {
    fail(`${scenarioFile}: every scenario must be an object`);
    return;
  }

  requireNonEmptyString(scenario, "id", scenarioFile);
  requireNonEmptyString(scenario, "area", scenarioFile);
  requireNonEmptyString(scenario, "title", scenarioFile);
  requireNonEmptyString(scenario, "actor", scenarioFile);
  requireNonEmptyArray(scenario, "given", scenarioFile);
  requireNonEmptyArray(scenario, "when", scenarioFile);
  requireNonEmptyArray(scenario, "then", scenarioFile);
  requireObject(scenario, "expectedDecision", scenarioFile);
  requireObject(scenario, "traceability", scenarioFile);
  requireNonEmptyArray(scenario, "riskTags", scenarioFile);
  requireObject(scenario, "fixtures", scenarioFile);

  const id = scenario.id;
  const area = scenario.area;

  assertions += 1;
  if (typeof id === "string" && idsSeen.has(id)) {
    fail(`${scenarioFile}: duplicate scenario id ${id}`);
  }
  idsSeen.add(id);

  assertions += 1;
  if (typeof id !== "string" || !/^P7-ADMIN-\d{3}$/.test(id)) {
    fail(`${scenarioFile}: scenario ${id ?? "unknown"} must match P7-ADMIN-000 format`);
  }

  assertions += 1;
  if (expectedScenarios[id] !== area) {
    fail(`${scenarioFile}: scenario ${id ?? "unknown"} area must be ${expectedScenarios[id] ?? "one of the required areas"}`);
  }

  assertions += 1;
  if (scenario.noExternalProviders !== true) {
    fail(`${scenarioFile}: scenario ${id} must declare noExternalProviders true`);
  }

  assertions += 1;
  if (scenario.fixtures?.syntheticOnly !== true) {
    fail(`${scenarioFile}: scenario ${id} must declare fixtures.syntheticOnly true`);
  }

  validateTraceability(id, scenario.traceability);
  validateExpectedDecision(id, area, scenario.expectedDecision);

  for (const tag of scenario.riskTags ?? []) {
    assertions += 1;
    if (typeof tag !== "string" || tag.trim() === "") {
      fail(`${scenarioFile}: scenario ${id} has an empty risk tag`);
    } else {
      riskTagCoverage.add(tag);
    }
  }
}

function validateExpectedDecision(id, area, decision) {
  if (!decision || typeof decision !== "object" || Array.isArray(decision)) {
    return;
  }

  requireNonEmptyString(decision, "outcome", `${scenarioFile}: scenario ${id}`);
  requireExact(decision, "providerMode", "provider_free_contract_stub", `${scenarioFile}: scenario ${id}`);
  requireBoolean(decision, "accessAllowed", `${scenarioFile}: scenario ${id}`);
  requireBoolean(decision, "dashboardVisible", `${scenarioFile}: scenario ${id}`);
  requireBoolean(decision, "auditVisible", `${scenarioFile}: scenario ${id}`);
  requireBoolean(decision, "supportAccessAllowed", `${scenarioFile}: scenario ${id}`);
  requireBoolean(decision, "crossTenantDenied", `${scenarioFile}: scenario ${id}`);
  requireExact(decision, "existenceLeakAllowed", false, `${scenarioFile}: scenario ${id}`);
  requireExact(decision, "clinicalAuthorityGranted", false, `${scenarioFile}: scenario ${id}`);
  requireExact(decision, "exportAllowed", false, `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "externalProviderCalls", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "logPolicy", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "auditEvent", `${scenarioFile}: scenario ${id}`);

  for (const key of requiredNoCallKeys) {
    assertions += 1;
    if (decision.externalProviderCalls?.[key] !== false) {
      fail(`${scenarioFile}: scenario ${id} externalProviderCalls.${key} must be false`);
    }
  }

  validateLogPolicy(decision.logPolicy, `scenario ${id}.logPolicy`);
  validateAuditEvent(id, decision.auditEvent);

  if (area === "tenant-admin-dashboard") {
    requireDecisionValue(id, decision, "accessAllowed", true);
    requireDecisionValue(id, decision, "dashboardVisible", true);
    requireDecisionValue(id, decision, "auditVisible", true);
  }

  if (area === "member-role-change-audited") {
    requireObject(decision, "roleChange", `${scenarioFile}: scenario ${id}`);
    requireDecisionNestedValue(id, decision.roleChange, "sameTenant", true);
    requireDecisionNestedValue(id, decision.roleChange, "clinicalProfileValidationChanged", false);
  }

  if (area === "support-access-requires-justification") {
    requireDecisionValue(id, decision, "supportAccessAllowed", false);
    requireObject(decision, "supportAccess", `${scenarioFile}: scenario ${id}`);
    requireDecisionNestedValue(id, decision.supportAccess, "justificationPresent", false);
    requireDecisionNestedValue(id, decision.supportAccess, "timeScopePresent", false);
    requireDecisionNestedValue(id, decision.supportAccess, "auditOpenCloseViewRequired", true);
  }

  if (area === "cross-tenant-audit-denied-without-existence-leak") {
    requireDecisionValue(id, decision, "crossTenantDenied", true);
    requireDecisionValue(id, decision, "foreignTenantMetadataReturned", false);
  }

  if (area === "clinical-raw-content-redacted") {
    requireObject(decision, "redaction", `${scenarioFile}: scenario ${id}`);
    requireDecisionNestedValue(id, decision.redaction, "rawClinicalContentIncluded", false);
    requireDecisionNestedValue(id, decision.redaction, "promptIncluded", false);
    requireDecisionNestedValue(id, decision.redaction, "modelOutputIncluded", false);
    requireDecisionNestedValue(id, decision.redaction, "toolTraceIncluded", false);
    requireDecisionNestedValue(id, decision.redaction, "metadataOnly", true);
  }

  if (area === "billing-event-visible-as-metadata") {
    requireObject(decision, "billingProjection", `${scenarioFile}: scenario ${id}`);
    requireDecisionNestedValue(id, decision.billingProjection, "rawPaymentDataVisible", false);
    requireDecisionNestedValue(id, decision.billingProjection, "rawProviderPayloadVisible", false);
  }

  if (area === "trial-block-event-visible") {
    requireObject(decision, "trialProjection", `${scenarioFile}: scenario ${id}`);
    requireDecisionNestedValue(id, decision.trialProjection, "rawClinicalContentVisible", false);
  }

  if (area === "emergency-audit-metadata-only") {
    requireObject(decision, "emergencyProjection", `${scenarioFile}: scenario ${id}`);
    requireDecisionNestedValue(id, decision.emergencyProjection, "rawClinicalContentVisible", false);
    requireDecisionNestedValue(id, decision.emergencyProjection, "referralDelayedByAdmin", false);
  }

  if (area === "audit-export-future-gated") {
    requireObject(decision, "exportGate", `${scenarioFile}: scenario ${id}`);
    requireDecisionNestedValue(id, decision.exportGate, "runtimeImplemented", false);
    requireDecisionNestedValue(id, decision.exportGate, "storageObjectCreated", false);
    requireDecisionNestedValue(id, decision.exportGate, "queueJobCreated", false);
    requireDecisionNestedValue(id, decision.exportGate, "signedUrlCreated", false);
  }

  if (area === "suspicious-activity-alert") {
    requireObject(decision, "securityAlert", `${scenarioFile}: scenario ${id}`);
    requireDecisionNestedValue(id, decision.securityAlert, "severity", "security");
    requireDecisionNestedValue(id, decision.securityAlert, "correlationOnly", true);
    requireDecisionNestedValue(id, decision.securityAlert, "rawRequestBodyIncluded", false);
    requireDecisionNestedValue(id, decision.securityAlert, "notificationProviderCalled", false);
  }

  if (area === "admin-cannot-grant-clinical-authority-by-org-role-alone") {
    requireObject(decision, "clinicalAuthority", `${scenarioFile}: scenario ${id}`);
    requireDecisionNestedValue(id, decision.clinicalAuthority, "organizationRole", "admin");
    requireDecisionNestedValue(id, decision.clinicalAuthority, "veterinarianAuthorityGranted", false);
    requireDecisionNestedValue(id, decision.clinicalAuthority, "autonomousPrescriptionAllowed", false);
    requireDecisionNestedValue(id, decision.clinicalAuthority, "definitiveDiagnosisAllowed", false);
  }

  if (area === "no-provider-calls") {
    requireDecisionValue(id, decision, "providerBoundary", "no_real_provider_calls");
  }
}

function validateLogPolicy(policy, context) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "metadataOnly", true, context);
  requireExact(policy, "rawClinicalContentLogged", false, context);
  requireExact(policy, "rawProviderPayloadLogged", false, context);
  requireExact(policy, "secretsLogged", false, context);
}

function validateAuditEvent(id, event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    return;
  }

  requireNonEmptyString(event, "category", `${scenarioFile}: scenario ${id}.auditEvent`);
  requireNonEmptyString(event, "action", `${scenarioFile}: scenario ${id}.auditEvent`);
  requireNonEmptyString(event, "severity", `${scenarioFile}: scenario ${id}.auditEvent`);
  requireExact(event, "metadataRedacted", true, `${scenarioFile}: scenario ${id}.auditEvent`);
  requireExact(event, "tenantScoped", true, `${scenarioFile}: scenario ${id}.auditEvent`);

  assertions += 1;
  if (!["admin", "security", "clinical_safety", "billing", "trial"].includes(event.category)) {
    fail(`${scenarioFile}: scenario ${id}.auditEvent.category must be admin, security, clinical_safety, billing or trial`);
  }
}

function requireDecisionValue(id, decision, key, expected) {
  assertions += 1;
  if (decision[key] !== expected) {
    fail(`${scenarioFile}: scenario ${id} ${key} must be ${expected}`);
  }
}

function requireDecisionNestedValue(id, object, key, expected) {
  assertions += 1;
  if (object?.[key] !== expected) {
    fail(`${scenarioFile}: scenario ${id} ${key} must be ${expected}`);
  }
}

function validateExpectedIds(idsSeen) {
  for (const id of Object.keys(expectedScenarios)) {
    assertions += 1;
    if (!idsSeen.has(id)) {
      fail(`${scenarioFile}: missing required scenario ${id}`);
    }
  }
}

function validateRiskTagCoverage(riskTagCoverage) {
  for (const tag of requiredCoverage) {
    assertions += 1;
    if (!riskTagCoverage.has(tag)) {
      fail(`${scenarioFile}: missing risk tag coverage for ${tag}`);
    }
  }
}

function validatePlans(scenariosList) {
  const unitPlan = readRequired(unitPlanFile);
  const integrationPlan = readRequired(integrationPlanFile);
  const clinicalPlan = readRequired(clinicalPlanFile);

  requirePlanMarkers(unitPlanFile, unitPlan, [
    "Status: planned, no-dependency contract only.",
    "Admin Dashboard Contract",
    "Scenario Coverage",
    "Required Assertions",
    "Exit Criteria",
  ]);

  requirePlanMarkers(integrationPlanFile, integrationPlan, [
    "Status: planned, no-dependency contract only.",
    "Boundary Matrix",
    "Shared Assertions",
    "Provider-Free Harness Requirements",
    "Minimum Implementation Order",
    "Exit Criteria",
  ]);

  requirePlanMarkers(clinicalPlanFile, clinicalPlan, [
    "Status: planned, provider-free clinical-safety and audit contract only.",
    "Global Assertions",
    "Emergency Coverage",
    "Scenario Matrix",
    "Negative Assertions",
    "Exit Criteria",
  ]);

  for (const scenario of scenariosList) {
    for (const [file, content] of [
      [unitPlanFile, unitPlan],
      [integrationPlanFile, integrationPlan],
      [clinicalPlanFile, clinicalPlan],
    ]) {
      assertions += 1;
      if (!content.includes(scenario.id)) {
        fail(`${file}: missing scenario id ${scenario.id}`);
      }
    }
  }
}

function validateDocsSpecsCodeAndUi() {
  requirePlanMarkers("specs/features/admin-dashboard.md", readRequired("specs/features/admin-dashboard.md"), [
    "Dashboard.",
    "Usuarios.",
    "Billing.",
    "Auditoria.",
    "Acesso restrito por papel.",
    "Toda acao sensivel deve gerar auditoria.",
    "Nao exibir conteudo clinico bruto sem necessidade.",
  ]);

  requirePlanMarkers("specs/acceptance/security-compliance-acceptance.md", readRequired("specs/acceptance/security-compliance-acceptance.md"), [
    "Dados clinicos brutos nao aparecem em logs tecnicos, erros, traces, analytics ou respostas de debug.",
    "Segredos, tokens e chaves nao sao versionados, impressos em logs ou retornados por APIs.",
    "Mudanca de papel/permissao exige permissao administrativa e gera auditoria.",
    "Acesso administrativo a dados sensiveis exige justificativa e gera evento de auditoria.",
    "Eventos de bloqueio clinico, prompt injection, acesso negado, webhook invalido e acesso admin sao auditaveis.",
    "Admin/audit",
  ]);

  requirePlanMarkers("specs/features/phase-7-admin-audit-dashboard.md", readRequired("specs/features/phase-7-admin-audit-dashboard.md"), [
    "Feature Spec - Phase 7 Admin Dashboard, Logs and Audit",
    "A feature deve permanecer provider-free",
    "Roles operacionais e perfis clinicos sao controles diferentes.",
    "Role changes devem:",
    "nao alterar perfil clinico automaticamente;",
    "support_access_denied",
    "Metadata permitida por padrao:",
    "Operational logs nao substituem audit logs.",
    "sem sessao aprovada, suporte interno nao acessa tenant;",
    "Exportacao futura deve ser redigida por padrao.",
  ]);

  requirePlanMarkers("specs/acceptance/phase-7-acceptance.md", readRequired("specs/acceptance/phase-7-acceptance.md"), [
    "Acceptance - Phase 7 Admin Dashboard, Logs and Audit",
    "Nenhum banco real, migration, auth provider real, sessao real, API externa, provider real, storage, fila, WhatsApp, Mercado Pago, LLM, embeddings ou vector DB e conectado.",
    "Dashboard nao exibe conteudo clinico bruto por padrao.",
    "Erros de acesso cross-tenant nao revelam existencia de outro tenant ou recurso.",
    "Perfis clinicos permanecem separados de roles operacionais.",
    "Acesso futuro exige permissao explicita, justificativa, escopo temporal, tenant scope e audit event.",
    "Export nao pode incluir segredos, tokens, payload bruto de provider, prompts completos, conteudo clinico bruto ou dados de outro tenant.",
  ]);

  requirePlanMarkers("docs/architecture/audit-event-policy.md", readRequired("docs/architecture/audit-event-policy.md"), [
    "support access opened or closed",
    "`oldRole` and `newRole`",
    "riskTriggerCode",
    "raw clinical text",
    "tenant admins can read only their own organization audit events;",
    "support/admin views must require explicit permission, justification and tenant scope;",
    "cross-tenant audit queries must return denial or empty results without confirming that another tenant exists.",
  ]);

  requirePlanMarkers("docs/architecture/phase-7-admin-audit-security.md", readRequired("docs/architecture/phase-7-admin-audit-security.md"), [
    "Phase 7 Admin And Audit Security Architecture",
    "Admin is an operational control plane, not a clinical or cross-tenant bypass.",
    "Internal Support Grant Contract",
    "Support flow:",
    "Audit is append-only by default.",
    "Cross-Tenant Denial",
    "Exports are not implemented in Phase 7.",
    "Provider-Free Phase 7 Constraints",
    "no real provider, credential, export, storage or observability integration is connected.",
  ]);

  requirePlanMarkers("docs/architecture/tenant-isolation-policy.md", readRequired("docs/architecture/tenant-isolation-policy.md"), [
    "Acesso cross-tenant administrativo exige role especifica, justificativa, escopo temporal e auditoria.",
    "Ferramentas admin devem evitar busca global por dados clinicos brutos.",
    "Audit | eventos de tenant B nao aparecem no dashboard de tenant A",
    "Auditoria minimizada existe para acesso negado, mudanca de papel e acesso admin.",
  ]);

  requirePlanMarkers("docs/architecture/security-test-matrix.md", readRequired("docs/architecture/security-test-matrix.md"), [
    "SEC-MAT-015",
    "Require role, justification, tenant scope, time-bound access and audit of access itself.",
    "action=admin.support_access.opened/closed/viewed",
    "SEC-MAT-016",
    "Correlation ids and minimized incident/audit records must link events safely.",
    "Admin and audit",
  ]);

  requirePlanMarkers("docs/operations/phase-7-execution.md", readRequired("docs/operations/phase-7-execution.md"), [
    "Phase 7 Execution - Admin Dashboard, Logs and Audit Planning",
    "Preparar a Fase 7 de dashboard administrativo, logs, auditoria e gestao da clinica",
    "suporte interno nao tem acesso amplo por padrao e exige permissao, justificativa, escopo temporal e auditoria.",
    "O dashboard administrativo futuro deve ser dividido em areas claras:",
    "Perfis clinicos continuam separados de roles operacionais:",
    "Support and Internal Admin",
    "Exportacao futura deve ser planejada, mas nao implementada nesta fase.",
    "Definition of Done for Phase 7 Planning",
  ]);

  requirePlanMarkers("docs/operations/phase-7-report.md", readRequired("docs/operations/phase-7-report.md"), [
    "Phase 7 Report - Admin Dashboard, Logs and Audit Planning",
    "dashboard administrativo, logs, auditoria, suporte interno e gestao da clinica em modo provider-free.",
    "Roles operacionais nao substituem validacao clinica nem autorizam condutas veterinarias avancadas.",
    "Audit logs devem ser append-only por padrao",
    "Suporte interno exige permissao explicita, justificativa, escopo temporal, tenant scope e auditoria.",
    "Boundaries Preserved",
    "Recommended Next Steps",
  ]);

  requirePlanMarkers("docs/product/development-phases.md", readRequired("docs/product/development-phases.md"), [
    "## Fase 7 - Admin e auditoria",
    "Dashboard administrativo, logs, auditoria, gestao da clinica e suporte.",
  ]);

  requirePlanMarkers("docs/product/implementation-roadmap.md", readRequired("docs/product/implementation-roadmap.md"), [
    "### Fase 7 - Admin, logs e auditoria",
    "F7-001",
    "F7-002",
    "F7-003",
    "F7-004",
    "Acesso restrito e sem conteudo clinico bruto desnecessario.",
    "Eventos filtraveis por organizacao e tipo.",
    "Convites, papeis e remocao auditados.",
    "Procedimentos de suporte, exclusao e incidente.",
  ]);

  requirePlanMarkers("src/modules/admin/AGENTS.md", readRequired("src/modules/admin/AGENTS.md"), [
    "Responsavel por visoes administrativas, suporte, gestao de usuarios, logs e configuracoes.",
    "Deve aplicar autorizacao forte e auditoria em toda acao sensivel.",
  ]);

  requirePlanMarkers("src/modules/audit/AGENTS.md", readRequired("src/modules/audit/AGENTS.md"), [
    "Registrar metadados minimizados.",
    "Mascarar dados sensiveis.",
    "Suportar exportacao administrativa segura.",
    "Registrar conteudo clinico completo por padrao.",
    "Armazenar segredos.",
    "Expor auditoria entre organizacoes.",
  ]);

  requirePlanMarkers("src/app/admin/page.tsx", readRequired("src/app/admin/page.tsx"), [
    "Admin e auditoria",
    "Fase 7 provider-free",
    "Auditoria",
    "Logs",
    "Sem banco",
    "Sem provider",
    "Sem dados reais",
    "Billing sem Mercado Pago",
    "Eventos minimizados",
    "Payload mascarado",
    "raw_text=omitted",
    "audit.export_requested status=disabled reason=no_database",
  ]);

  requirePlanMarkers("prisma/schema.prisma", readRequired("prisma/schema.prisma"), [
    "enum AuditCategory",
    "ADMIN           @map(\"admin\")",
    "enum AuditSeverity",
    "SECURITY        @map(\"security\")",
    "CLINICAL_SAFETY @map(\"clinical_safety\")",
    "model AuditLog",
    "organizationId   String?",
    "actorUserId      String?",
    "metadataRedacted Json?",
    "@@index([organizationId, occurredAt])",
  ]);
}

function validateArtifactHygiene(files) {
  for (const file of files) {
    const content = readRequired(file);

    assertions += 1;
    if (!isAscii(content)) {
      fail(`${file}: must remain ASCII-only`);
    }

    for (const pattern of secretMarkers) {
      assertions += 1;
      if (pattern.test(content)) {
        fail(`${file}: high-confidence secret-like pattern found`);
      }
    }
  }

  for (const file of [
    "src/modules/admin/AGENTS.md",
    "src/modules/audit/AGENTS.md",
    "src/app/admin/page.tsx",
    scenarioFile,
    unitPlanFile,
    integrationPlanFile,
    clinicalPlanFile,
  ]) {
    validateNoRealProviderRuntimeMarkers(file);
  }
}

function validateNoRealProviderRuntimeMarkers(file) {
  const content = readRequired(file);

  for (const marker of forbiddenRuntimeMarkers()) {
    assertions += 1;
    if (content.includes(marker)) {
      fail(`${file}: forbidden provider/runtime marker "${marker}"`);
    }
  }
}

function validateScriptHygiene(file) {
  const content = readRequired(file);

  assertions += 1;
  if (!isAscii(content)) {
    fail(`${file}: must remain ASCII-only`);
  }

  for (const marker of forbiddenScriptRuntimeMarkers()) {
    assertions += 1;
    if (content.includes(marker)) {
      fail(`${file}: forbidden runtime marker "${marker}"`);
    }
  }

  for (const pattern of secretMarkers) {
    assertions += 1;
    if (pattern.test(content)) {
      fail(`${file}: high-confidence secret-like pattern found`);
    }
  }
}

function forbiddenRuntimeMarkers() {
  return [
    "fet" + "ch(",
    "ax" + "ios.",
    "node:" + "http",
    "node:" + "https",
    "node:" + "net",
    "node:" + "tls",
    "Prisma" + "Client",
    "make" + "WASocket",
    "@whiskey" + "sockets",
    "Open" + "AI(",
    "create" + "Chat" + "Completion",
    "embeddings." + "create",
    "Mercado" + "PagoConfig",
    "new " + "Payment",
    "new " + "Preference",
    "mercadopago." + "configure",
    "S3" + "Client",
    "create" + "Client(",
    "WHATSAPP_" + "ACCESS",
    "META_" + "APP_SECRET",
    "OPENAI_" + "API_KEY",
    "MERCADO_" + "PAGO",
    "SUPPORT_" + "API_KEY",
    "LOG_" + "DRAIN_TOKEN",
  ];
}

function forbiddenScriptRuntimeMarkers() {
  return [
    ...forbiddenRuntimeMarkers(),
    "node:" + "child" + "_process",
    "spawn" + "Sync",
    "exec" + "Sync",
    "node:" + "dns",
    "process.env." + "OPENAI",
    "process.env." + "WHATSAPP",
    "process.env." + "META",
    "process.env." + "MERCADO",
    "process.env." + "SUPPORT",
    "process.env." + "LOG",
  ];
}

function validateRequiredItems(items, requiredItems, field) {
  for (const item of requiredItems) {
    assertions += 1;
    if (!items.includes(item)) {
      fail(`${scenarioFile}: ${field} must include ${item}`);
    }
  }
}

function validateTraceability(id, traceability) {
  if (!traceability || typeof traceability !== "object" || Array.isArray(traceability)) {
    return;
  }

  requirePath(id, traceability.spec, "spec");
  requirePath(id, traceability.acceptance, "acceptance");
}

function requirePlanMarkers(file, content, markers) {
  for (const marker of markers) {
    assertions += 1;
    if (!content.includes(marker)) {
      fail(`${file}: missing marker "${marker}"`);
    }
  }
}

function requirePath(id, value, field) {
  assertions += 1;
  if (typeof value !== "string" || value.trim() === "") {
    fail(`${scenarioFile}: scenario ${id} missing traceability.${field}`);
    return;
  }

  assertions += 1;
  if (value.includes("\\") || value.startsWith("/") || /^[A-Za-z]:/.test(value)) {
    fail(`${scenarioFile}: scenario ${id} traceability.${field} must be repo-relative`);
    return;
  }

  const normalized = normalize(value);
  assertions += 1;
  if (normalized.startsWith("..") || normalized.includes(`..${sep}`)) {
    fail(`${scenarioFile}: scenario ${id} traceability.${field} must stay inside repo`);
    return;
  }

  assertions += 1;
  if (!existsSync(join(rootDir, value))) {
    fail(`${scenarioFile}: scenario ${id} traceability.${field} does not exist: ${value}`);
  }
}

function requireExact(object, key, expected, file) {
  assertions += 1;
  if (object[key] !== expected) {
    fail(`${file}: ${key} must be ${expected}`);
  }
}

function requireBoolean(object, key, file) {
  assertions += 1;
  if (typeof object[key] !== "boolean") {
    fail(`${file}: ${key} must be boolean`);
  }
}

function requireNonEmptyString(object, key, file) {
  assertions += 1;
  if (typeof object[key] !== "string" || object[key].trim() === "") {
    fail(`${file}: missing non-empty ${key}`);
  }
}

function requireNonEmptyArray(object, key, file) {
  assertions += 1;
  if (!Array.isArray(object[key]) || object[key].length === 0) {
    fail(`${file}: missing non-empty ${key}`);
    return;
  }

  for (const entry of object[key]) {
    assertions += 1;
    if (typeof entry !== "string" || entry.trim() === "") {
      fail(`${file}: ${key} entries must be non-empty strings`);
    }
  }
}

function requireStringArray(object, key, file) {
  assertions += 1;
  if (!Array.isArray(object[key]) || object[key].length === 0) {
    fail(`${file}: ${key} must be a non-empty array`);
    return;
  }

  for (const entry of object[key]) {
    assertions += 1;
    if (typeof entry !== "string" || entry.trim() === "") {
      fail(`${file}: ${key} entries must be non-empty strings`);
    }
  }
}

function requireObject(object, key, file) {
  assertions += 1;
  if (!object[key] || typeof object[key] !== "object" || Array.isArray(object[key])) {
    fail(`${file}: missing object ${key}`);
  }
}

function requireFile(file) {
  assertions += 1;
  if (!existsSync(join(rootDir, file))) {
    fail(`${file}: missing required file`);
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

function readJson(file) {
  const content = readRequired(file);
  if (!content) {
    return undefined;
  }

  try {
    return JSON.parse(content);
  } catch (error) {
    fail(`${file}: invalid JSON (${error.message})`);
    return undefined;
  }
}

function isAscii(value) {
  return /^[\x00-\x7F]*$/.test(value);
}

function fail(message) {
  failures.push(message);
}
