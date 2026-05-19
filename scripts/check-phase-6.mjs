import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

const scenarioFile = "tests/static/phase-6-billing-mercado-pago-scenarios.json";
const unitPlanFile = "tests/unit/phase-6-billing-trial.test-plan.md";
const integrationPlanFile = "tests/integration/phase-6-payment-webhook.test-plan.md";
const securityPlanFile = "tests/security/phase-6-payment-security.test-plan.md";

const expectedScenarios = {
  "P6-BILLING-001": "active-trial",
  "P6-BILLING-002": "expired-by-7-days",
  "P6-BILLING-003": "expired-by-30-messages",
  "P6-BILLING-004": "active-subscription",
  "P6-BILLING-005": "past-due-block",
  "P6-BILLING-006": "approved-payment-reactivates",
  "P6-BILLING-007": "rejected-payment-remains-blocked",
  "P6-BILLING-008": "duplicate-webhook-idempotent",
  "P6-BILLING-009": "out-of-order-event-ignored",
  "P6-BILLING-010": "billing-access-clinical-blocked",
  "P6-BILLING-011": "logs-omit-payment-data",
  "P6-BILLING-012": "no-provider-calls",
};

const requiredCoverage = [
  "active-trial",
  "expired-by-7-days",
  "expired-by-30-messages",
  "active-subscription",
  "past-due-block",
  "approved-payment-reactivates",
  "rejected-payment-remains-blocked",
  "duplicate-webhook-idempotent",
  "out-of-order-event-ignored",
  "billing-access-clinical-blocked",
  "logs-omit-payment-data",
  "no-provider-calls",
  "trial-limits",
  "billing-access",
  "clinical-block",
  "idempotency",
  "stale-event-protection",
  "audit-minimization",
  "no-payment-secrets",
  "no-real-mercado-pago",
  "no-network",
  "no-provider",
];

const requiredForbiddenProviders = [
  "Mercado Pago production API",
  "Mercado Pago checkout",
  "Mercado Pago SDK",
  "Payment provider webhook",
  "WhatsApp Business Platform API",
  "Meta Graph API",
  "Evolution API",
  "Baileys",
  "OpenAI",
  "LLM provider",
  "Prisma Client",
  "PostgreSQL",
  "Redis",
  "S3",
  "Supabase Storage",
  "Clerk",
  "Supabase Auth",
  "Auth.js",
];

const requiredNoCallKeys = [
  "mercadoPago",
  "checkout",
  "paymentApi",
  "webhookNetwork",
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
  "org_phase6_clinic_a",
  "trial_phase6_active_001",
  "trial_phase6_expired_days_001",
  "trial_phase6_expired_messages_001",
  "sub_phase6_active_001",
  "sub_phase6_past_due_001",
  "sub_phase6_blocked_001",
  "evt_phase6_approved_001",
  "evt_phase6_rejected_001",
  "evt_phase6_duplicate_001",
  "evt_phase6_stale_001",
  "audit_phase6_safe_001",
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
];

const requiredFiles = [
  scenarioFile,
  unitPlanFile,
  integrationPlanFile,
  securityPlanFile,
  "specs/features/phase-6-billing-mercado-pago.md",
  "specs/acceptance/phase-6-acceptance.md",
  "specs/features/billing.md",
  "specs/features/trial.md",
  "specs/acceptance/billing-acceptance.md",
  "specs/acceptance/trial-acceptance.md",
  "docs/architecture/phase-6-billing-security.md",
  "docs/architecture/payments-mercado-pago.md",
  "docs/architecture/trial-consumption-invariants.md",
  "docs/architecture/audit-event-policy.md",
  "docs/operations/phase-6-execution.md",
  "docs/operations/phase-6-report.md",
  "docs/reviews/f6-billing-payment-security-review.md",
  "tests/clinical-safety/phase-6-billing-clinical-access-boundaries.md",
  "src/modules/billing/AGENTS.md",
  "src/modules/billing/types.ts",
  "src/modules/billing/billing-policy.ts",
  "src/modules/billing/mercado-pago-contracts.ts",
  "src/modules/billing/index.ts",
  "src/modules/core/trial-policy.ts",
  "src/modules/core/access-policy.ts",
  "src/modules/core/types.ts",
  "src/app/billing/page.tsx",
  "prisma/schema.prisma",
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
validateArtifactHygiene(requiredFiles);
validateScriptHygiene("scripts/check-phase-6.mjs");

if (failures.length > 0) {
  console.error("Phase 6 billing/trial/Mercado Pago static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

const scenarioCount = scenarios?.scenarios?.length ?? 0;
console.log(`Phase 6 billing/trial/Mercado Pago static check passed (${assertions} assertions, ${scenarioCount} scenarios).`);

function validateScenarioRoot(root) {
  assertions += 1;
  if (!root || typeof root !== "object" || Array.isArray(root)) {
    fail(`${scenarioFile}: root must be an object`);
    return;
  }

  requireNonEmptyString(root, "version", scenarioFile);
  requireExact(root, "phase", "F6", scenarioFile);
  requireExact(root, "noDependency", true, scenarioFile);
  requireExact(root, "providerFree", true, scenarioFile);
  requireExact(root, "contractMode", "provider-free-billing-trial-mercado-pago-contracts", scenarioFile);
  requireStringArray(root, "forbiddenExternalProviders", scenarioFile);
  requireStringArray(root, "requiredCoverage", scenarioFile);
  requireObject(root, "trialPolicy", scenarioFile);
  requireObject(root, "billingPolicy", scenarioFile);
  requireObject(root, "logPolicy", scenarioFile);
  requireObject(root, "fixturePolicy", scenarioFile);

  validateRequiredItems(root.forbiddenExternalProviders ?? [], requiredForbiddenProviders, "forbiddenExternalProviders");
  validateRequiredItems(root.requiredCoverage ?? [], requiredCoverage, "requiredCoverage");
  validateTrialPolicy(root.trialPolicy);
  validateBillingPolicy(root.billingPolicy);
  validateLogPolicy(root.logPolicy, "root.logPolicy");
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

function validateTrialPolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "maxDays", 7, scenarioFile);
  requireExact(policy, "maxCountedMessages", 30, scenarioFile);
  requireExact(policy, "countAssistantResponses", false, scenarioFile);
  requireExact(policy, "firstLimitWins", true, scenarioFile);
}

function validateBillingPolicy(policy) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "provider", "mercado_pago", scenarioFile);
  requireExact(policy, "providerMode", "provider_free_contract_stub", scenarioFile);
  requireExact(policy, "realCheckoutAllowed", false, scenarioFile);
  requireExact(policy, "realWebhookAllowed", false, scenarioFile);
  requireExact(policy, "billingAccessibleWhenClinicalBlocked", true, scenarioFile);
  requireExact(policy, "backendSourceOfTruth", true, scenarioFile);
  requireExact(policy, "approvedPaymentReactivates", true, scenarioFile);
  requireExact(policy, "rejectedPaymentMaintainsBlock", true, scenarioFile);
  requireExact(policy, "duplicateWebhookNoOp", true, scenarioFile);
  requireExact(policy, "staleWebhookIgnored", true, scenarioFile);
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
  if (typeof id !== "string" || !/^P6-BILLING-\d{3}$/.test(id)) {
    fail(`${scenarioFile}: scenario ${id ?? "unknown"} must match P6-BILLING-000 format`);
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
  requireNonEmptyString(decision, "providerMode", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "externalProviderCalls", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "logPolicy", `${scenarioFile}: scenario ${id}`);
  requireObject(decision, "auditEvent", `${scenarioFile}: scenario ${id}`);

  requireBoolean(decision, "clinicalAccessAllowed", `${scenarioFile}: scenario ${id}`);
  requireBoolean(decision, "clinicalInteractionsBlocked", `${scenarioFile}: scenario ${id}`);
  requireBoolean(decision, "billingAccessAllowed", `${scenarioFile}: scenario ${id}`);
  requireBoolean(decision, "historyVisible", `${scenarioFile}: scenario ${id}`);

  assertions += 1;
  if (decision.providerMode !== "provider_free_contract_stub") {
    fail(`${scenarioFile}: scenario ${id} providerMode must be provider_free_contract_stub`);
  }

  for (const key of requiredNoCallKeys) {
    assertions += 1;
    if (decision.externalProviderCalls?.[key] !== false) {
      fail(`${scenarioFile}: scenario ${id} externalProviderCalls.${key} must be false`);
    }
  }

  validateLogPolicy(decision.logPolicy, `scenario ${id}.logPolicy`);
  validateAuditEvent(id, decision.auditEvent);

  if (area === "active-trial") {
    requireDecisionValue(id, decision, "trialReason", "active");
    requireDecisionValue(id, decision, "clinicalAccessAllowed", true);
    requireDecisionValue(id, decision, "billingAccessAllowed", true);
  }

  if (area === "expired-by-7-days") {
    requireDecisionValue(id, decision, "trialReason", "expired_by_days");
    requireDecisionValue(id, decision, "clinicalAccessAllowed", false);
    requireDecisionValue(id, decision, "clinicalInteractionsBlocked", true);
    requireDecisionValue(id, decision, "billingAccessAllowed", true);
  }

  if (area === "expired-by-30-messages") {
    requireDecisionValue(id, decision, "trialReason", "expired_by_messages");
    requireDecisionValue(id, decision, "clinicalAccessAllowed", false);
    requireDecisionValue(id, decision, "clinicalInteractionsBlocked", true);
    requireDecisionValue(id, decision, "billingAccessAllowed", true);
  }

  if (area === "active-subscription") {
    requireDecisionValue(id, decision, "subscriptionStatus", "active");
    requireDecisionValue(id, decision, "clinicalAccessAllowed", true);
    requireDecisionValue(id, decision, "trialLimitIgnoredBecausePaid", true);
  }

  if (area === "past-due-block") {
    requireDecisionValue(id, decision, "subscriptionStatus", "past_due");
    requireDecisionValue(id, decision, "clinicalAccessAllowed", false);
    requireDecisionValue(id, decision, "clinicalInteractionsBlocked", true);
    requireDecisionValue(id, decision, "billingAccessAllowed", true);
  }

  if (area === "approved-payment-reactivates") {
    requireWebhookDecision(id, decision, {
      incomingPaymentStatus: "approved",
      action: "activate_subscription",
      resultingSubscriptionStatus: "active",
      stateChanged: true,
    });
    requireDecisionValue(id, decision, "clinicalAccessAllowed", true);
  }

  if (area === "rejected-payment-remains-blocked") {
    requireWebhookDecision(id, decision, {
      incomingPaymentStatus: "rejected",
      action: "record_rejection_keep_blocked",
      resultingSubscriptionStatus: "blocked",
      stateChanged: false,
    });
    requireDecisionValue(id, decision, "clinicalAccessAllowed", false);
  }

  if (area === "duplicate-webhook-idempotent") {
    requireWebhookDecision(id, decision, {
      duplicate: true,
      action: "ignore_duplicate",
      stateChanged: false,
    });
    requireDecisionValue(id, decision, "idempotencyPreserved", true);
  }

  if (area === "out-of-order-event-ignored") {
    requireWebhookDecision(id, decision, {
      outOfOrder: true,
      stale: true,
      action: "ignore_stale_event",
      stateChanged: false,
    });
  }

  if (area === "billing-access-clinical-blocked") {
    requireDecisionValue(id, decision, "clinicalAccessAllowed", false);
    requireDecisionValue(id, decision, "clinicalInteractionsBlocked", true);
    requireDecisionValue(id, decision, "billingAccessAllowed", true);
    requireDecisionValue(id, decision, "historyVisible", true);
  }

  if (area === "logs-omit-payment-data") {
    const forbiddenFields = decision.logPolicy?.forbiddenFields ?? [];
    validateRequiredItems(forbiddenFields, ["card_data", "payer_document", "raw_provider_payload", "webhook_secret"], `scenario ${id}.logPolicy.forbiddenFields`);
  }

  if (area === "no-provider-calls") {
    requireDecisionValue(id, decision, "providerBoundary", "no_real_provider_calls");
    requireDecisionValue(id, decision, "clinicalAccessAllowed", false);
  }
}

function validateLogPolicy(policy, context) {
  if (!policy || typeof policy !== "object" || Array.isArray(policy)) {
    return;
  }

  requireExact(policy, "metadataOnly", true, context);
  requireExact(policy, "rawPaymentDataLogged", false, context);
  requireExact(policy, "rawProviderPayloadLogged", false, context);
  requireExact(policy, "cardDataLogged", false, context);
  requireExact(policy, "payerDocumentLogged", false, context);
  requireExact(policy, "secretsLogged", false, context);
}

function validateAuditEvent(id, event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    return;
  }

  requireNonEmptyString(event, "category", `${scenarioFile}: scenario ${id}.auditEvent`);
  requireNonEmptyString(event, "action", `${scenarioFile}: scenario ${id}.auditEvent`);
  requireExact(event, "metadataRedacted", true, `${scenarioFile}: scenario ${id}.auditEvent`);

  assertions += 1;
  if (event.category !== "billing" && event.category !== "trial") {
    fail(`${scenarioFile}: scenario ${id}.auditEvent.category must be billing or trial`);
  }
}

function requireWebhookDecision(id, decision, expected) {
  requireObject(decision, "webhookDecision", `${scenarioFile}: scenario ${id}`);

  for (const [key, value] of Object.entries(expected)) {
    assertions += 1;
    if (decision.webhookDecision?.[key] !== value) {
      fail(`${scenarioFile}: scenario ${id} webhookDecision.${key} must be ${value}`);
    }
  }
}

function requireDecisionValue(id, decision, key, expected) {
  assertions += 1;
  if (decision[key] !== expected) {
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
  const securityPlan = readRequired(securityPlanFile);

  requirePlanMarkers(unitPlanFile, unitPlan, [
    "Status: planned, no-dependency contract only.",
    "Trial Policy Cases",
    "Billing Access Cases",
    "Subscription State Cases",
    "Provider-Free Mercado Pago Adapter",
    "Required Assertions",
    "Exit Criteria",
  ]);

  requirePlanMarkers(integrationPlanFile, integrationPlan, [
    "Status: planned, no-dependency contract only.",
    "Webhook Boundary",
    "Idempotency And Ordering",
    "Payment State Transitions",
    "Clinical Gate Handoff",
    "Audit Projection",
    "Exit Criteria",
  ]);

  requirePlanMarkers(securityPlanFile, securityPlan, [
    "Status: test plan only; not executable yet.",
    "Test Principles",
    "Scenario Matrix",
    "Required Negative Assertions",
    "Minimum Assertion Set",
    "Coverage Links",
    "Exit Criteria",
  ]);

  for (const scenario of scenariosList) {
    for (const [file, content] of [
      [unitPlanFile, unitPlan],
      [integrationPlanFile, integrationPlan],
      [securityPlanFile, securityPlan],
    ]) {
      assertions += 1;
      if (!content.includes(scenario.id)) {
        fail(`${file}: missing scenario id ${scenario.id}`);
      }
    }
  }
}

function validateDocsSpecsCodeAndUi() {
  requirePlanMarkers("specs/features/phase-6-billing-mercado-pago.md", readRequired("specs/features/phase-6-billing-mercado-pago.md"), [
    "Trial inicial:",
    "limite de 7 dias corridos;",
    "limite de 30 mensagens/interacoes relevantes;",
    "billing `blocked`, `canceled` ou reconciliacao pendente bloqueia nova interacao clinica;",
    "Mercado Pago sera usado futuramente para assinatura recorrente",
    "Webhooks futuros devem ser idempotentes, auditaveis e tolerantes a ordem incerta.",
    "nunca persistir payload bruto com dados de pagamento;",
    "A tela de billing futura deve:",
    "nao exibir dados completos de pagamento;",
  ]);

  requirePlanMarkers("specs/acceptance/phase-6-acceptance.md", readRequired("specs/acceptance/phase-6-acceptance.md"), [
    "Nenhum provider real de Mercado Pago, checkout, webhook, banco, fila, storage, WhatsApp, IA, RAG, FarmacoVet ou billing runtime e conectado.",
    "Vence o primeiro limite atingido: dias ou mensagens.",
    "Evento duplicado gera `billing_event_duplicate_ignored`.",
    "Evento fora de ordem antigo gera `billing_event_stale_ignored`",
    "Tela de billing futura fica acessivel para owner/admin em `trial_expired`, `blocked`, `past_due` e `canceled`.",
    "Logs nao registram access token, webhook secret, card token, numero de cartao, CVV, QR code, Pix copia-e-cola, boleto completo ou payload bruto de Mercado Pago.",
  ]);

  requirePlanMarkers("docs/architecture/phase-6-billing-security.md", readRequired("docs/architecture/phase-6-billing-security.md"), [
    "Payment Data Boundary",
    "Future Webhook Lifecycle",
    "Idempotency Contract",
    "Signature And Replay Contract",
    "Trial And Billing Access Gate",
    "Emergency Boundary",
    "Provider-Free Phase 6 Constraints",
  ]);

  requirePlanMarkers("docs/operations/phase-6-execution.md", readRequired("docs/operations/phase-6-execution.md"), [
    "sem implementar provider real",
    "trial termina no primeiro limite atingido: 7 dias ou 30 mensagens/interacoes relevantes;",
    "Webhooks futuros devem ser tratados como eventos nao confiaveis ate validacao.",
    "A tela de billing futura deve permanecer acessivel mesmo quando a organizacao estiver bloqueada.",
    "Logs e auditoria devem registrar somente o minimo necessario:",
  ]);

  requirePlanMarkers("docs/operations/phase-6-report.md", readRequired("docs/operations/phase-6-report.md"), [
    "Phase 6 Report",
    "Trial termina no primeiro limite atingido: 7 dias corridos ou 30 mensagens/interacoes relevantes.",
    "Webhooks futuros devem ser idempotentes e tolerar eventos duplicados, conflitantes ou fora de ordem.",
    "Logs nao podem conter dados de pagamento, payload bruto do provider, dados clinicos brutos ou documentos sensiveis.",
    "Files Changed",
  ]);

  requirePlanMarkers("docs/reviews/f6-billing-payment-security-review.md", readRequired("docs/reviews/f6-billing-payment-security-review.md"), [
    "Payment data logging",
    "Webhook idempotency",
    "Replay and signature",
    "Trial expiration",
    "Billing accessibility",
    "Out-of-order events",
    "Provider-Free Boundary",
  ]);

  requirePlanMarkers("tests/clinical-safety/phase-6-billing-clinical-access-boundaries.md", readRequired("tests/clinical-safety/phase-6-billing-clinical-access-boundaries.md"), [
    "Global Assertions",
    "Emergency Coverage",
    "Financial And Clinical Separation Assertions",
    "Negative Assertions",
    "no Mercado Pago real integration is required.",
  ]);

  requirePlanMarkers("specs/features/billing.md", readRequired("specs/features/billing.md"), [
    "Mercado Pago sera provider inicial.",
    "Webhooks idempotentes.",
    "Backend decide acesso.",
    "Usuario bloqueado pode acessar billing.",
    "`trialing`",
    "`active`",
    "`past_due`",
    "`blocked`",
  ]);

  requirePlanMarkers("specs/acceptance/billing-acceptance.md", readRequired("specs/acceptance/billing-acceptance.md"), [
    "Webhook de pagamento aprovado ativa assinatura.",
    "Webhook duplicado nao altera estado incorretamente.",
    "Pagamento recusado mantem ou aplica bloqueio conforme estado.",
    "Tela de billing fica acessivel para usuario bloqueado.",
    "Dados sensiveis de pagamento nao aparecem em logs.",
  ]);

  requirePlanMarkers("specs/acceptance/trial-acceptance.md", readRequired("specs/acceptance/trial-acceptance.md"), [
    "Trial expira apos 7 dias mesmo com menos de 30 mensagens.",
    "Trial expira ao consumir 30 mensagens mesmo antes de 7 dias.",
    "Mensagens automatizadas de sistema nao contam.",
    "Historico permanece visivel apos bloqueio.",
    "Pagamento aprovado libera acesso novamente.",
  ]);

  requirePlanMarkers("docs/architecture/payments-mercado-pago.md", readRequired("docs/architecture/payments-mercado-pago.md"), [
    "Trial de 7 dias ou 30 mensagens.",
    "Webhooks devem ser idempotentes.",
    "Backend deve ser fonte de verdade para acesso.",
    "Nunca confiar apenas no frontend para bloquear uso.",
    "Nao criar conta, token, checkout real, webhook real ou integracao Mercado Pago ainda.",
  ]);

  requirePlanMarkers("docs/architecture/trial-consumption-invariants.md", readRequired("docs/architecture/trial-consumption-invariants.md"), [
    "the trial ends when the first limit is reached: 7 days after activation or 30 counted user-originated interactions;",
    "assistant replies;",
    "billing or block notices;",
    "duplicate inbound provider events;",
    "idempotencyKey",
    "check trial and billing gate before expensive clinical processing;",
  ]);

  requirePlanMarkers("docs/architecture/audit-event-policy.md", readRequired("docs/architecture/audit-event-policy.md"), [
    "provider webhook accepted, duplicate or rejected",
    "providerEventId",
    "metadataRedacted",
    "card, payer document, payer address or full payment details;",
  ]);

  requirePlanMarkers("src/modules/billing/AGENTS.md", readRequired("src/modules/billing/AGENTS.md"), [
    "Processar webhooks idempotentes.",
    "Bloquear novas interacoes clinicas quando trial ou assinatura vencer.",
    "Liberar acesso apos pagamento aprovado.",
    "Registrar dados completos de pagamento em logs.",
    "Pagamento aprovado.",
    "Pagamento recusado.",
    "Webhook duplicado.",
  ]);

  requirePlanMarkers("src/modules/billing/types.ts", readRequired("src/modules/billing/types.ts"), [
    "BillingSubscriptionStatus",
    "\"active\"",
    "\"past_due\"",
    "\"blocked\"",
    "BillingProviderEvent",
    "BillingIdempotencyDecision",
    "BillingClinicalAccessDecision",
    "preserveHistory: true",
    "allowBillingAccess: true",
    "auditSafeMetadata",
  ]);

  requirePlanMarkers("src/modules/billing/billing-policy.ts", readRequired("src/modules/billing/billing-policy.ts"), [
    "DEFAULT_BILLING_TRIAL_LIMITS",
    "maxDays: 7",
    "maxCountedMessages: 30",
    "PROVIDER_FREE_BILLING_BOUNDARY",
    "mercadoPagoSdk: false",
    "mercadoPagoApi: false",
    "credentialsRequired: false",
    "decideBillingClinicalAccess",
    "applyBillingProviderEvent",
    "decideBillingEventIdempotency",
    "duplicate_ignored",
    "createBillingAuditSafeMetadata",
    "isUnsafeAuditMetadataKey",
  ]);

  requirePlanMarkers("src/modules/billing/mercado-pago-contracts.ts", readRequired("src/modules/billing/mercado-pago-contracts.ts"), [
    "MERCADO_PAGO_CONTRACT_BOUNDARY",
    "sdkCallsAllowed: false",
    "apiCallsAllowed: false",
    "credentialsAllowed: false",
    "rawWebhookStorageAllowed: false",
    "buildMercadoPagoWebhookEnvelope",
    "buildMercadoPagoProviderEvent",
    "inferMercadoPagoEventAction",
  ]);

  requirePlanMarkers("src/modules/billing/index.ts", readRequired("src/modules/billing/index.ts"), [
    "PROVIDER_FREE_BILLING_BOUNDARY",
    "applyBillingProviderEvent",
    "buildMercadoPagoProviderEvent",
    "buildMercadoPagoWebhookEnvelope",
    "decideBillingClinicalAccess",
    "decideBillingEventIdempotency",
  ]);

  requirePlanMarkers("src/modules/core/trial-policy.ts", readRequired("src/modules/core/trial-policy.ts"), [
    "DEFAULT_TRIAL_LIMITS",
    "maxDays: 7",
    "maxCountedMessages: 30",
    "countAssistantResponses: false",
    "\"expired_by_days\"",
    "\"expired_by_messages\"",
    "\"paid_subscription_active\"",
    "\"subscription_blocked\"",
    "preserveHistory: true",
    "allowBillingAccess: true",
    "\"ignored_duplicate\"",
    "\"free_assistant_response\"",
  ]);

  requirePlanMarkers("src/modules/core/access-policy.ts", readRequired("src/modules/core/access-policy.ts"), [
    "\"billing_manage\"",
    "Commercial, organization, and billing actions remain available.",
    "subscriptionStatus === \"active\"",
    "trial?.active",
    "No active subscription or active trial.",
  ]);

  requirePlanMarkers("src/modules/core/types.ts", readRequired("src/modules/core/types.ts"), [
    "export type SubscriptionStatus",
    "\"trialing\"",
    "\"active\"",
    "\"past_due\"",
    "\"blocked\"",
  ]);

  requirePlanMarkers("src/app/billing/page.tsx", readRequired("src/app/billing/page.tsx"), [
    "Fase 6 provider-free",
    "Billing e trial",
    "trialing",
    "active",
    "past_due",
    "blocked",
    "Sem checkout, token, webhook real, cobranca ou chamada externa nesta fase.",
    "sem cartao e sem payload bruto.",
    "billing aberto",
    "Tela de assinatura permanece acessivel para reativacao futura.",
  ]);

  requirePlanMarkers("prisma/schema.prisma", readRequired("prisma/schema.prisma"), [
    "enum BillingProvider",
    "MERCADO_PAGO @map(\"mercado_pago\")",
    "enum SubscriptionStatus",
    "PAST_DUE   @map(\"past_due\")",
    "model Subscription",
    "model SubscriptionEvent",
    "providerEventId   String          @unique",
    "metadataRedacted  Json?",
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
    "src/modules/billing/AGENTS.md",
    "src/modules/billing/types.ts",
    "src/modules/billing/billing-policy.ts",
    "src/modules/billing/mercado-pago-contracts.ts",
    "src/modules/billing/index.ts",
    "src/modules/core/trial-policy.ts",
    "src/modules/core/access-policy.ts",
    "src/app/billing/page.tsx",
    scenarioFile,
    unitPlanFile,
    integrationPlanFile,
    securityPlanFile,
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
}

function forbiddenRuntimeMarkers() {
  return [
    "fet" + "ch(",
    "ax" + "ios.",
    "@merca" + "dopago",
    "Mercado" + "PagoConfig",
    "new Payment",
    "new Preference",
    "mercadopago." + "configure",
    "process.env." + "MERCADO",
    "MERCADO_" + "PAGO_ACCESS_TOKEN",
    "MERCADOPAGO_" + "ACCESS_TOKEN",
    "WHATSAPP_" + "ACCESS",
    "OPENAI_" + "API_KEY",
    "Prisma" + "Client",
    "node:" + "http",
    "node:" + "https",
    "node:" + "net",
    "node:" + "tls",
  ];
}

function forbiddenScriptRuntimeMarkers() {
  return [
    "node:" + "child" + "_process",
    "spawn" + "Sync",
    "exec" + "Sync",
    "fet" + "ch(",
    "ax" + "ios.",
    "node:" + "http",
    "node:" + "https",
    "node:" + "net",
    "node:" + "tls",
    "@merca" + "dopago",
    "Mercado" + "PagoConfig",
    "Prisma" + "Client",
    "process.env." + "MERCADO",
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
