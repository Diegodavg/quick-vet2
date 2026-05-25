export type LaunchReadinessArea =
  | "auth"
  | "whatsapp"
  | "openai"
  | "mercado_pago"
  | "storage"
  | "rag"
  | "clinical_legal"
  | "deploy"
  | "incident_response";

export type LaunchGateStatus =
  | "ready_local"
  | "blocked_external"
  | "blocked_contract"
  | "blocked_safety";

export type LaunchDecision =
  | "local_demo_allowed"
  | "pilot_blocked"
  | "production_blocked";

export type LaunchBlockerReason =
  | "needs_credentials"
  | "needs_cost_approval"
  | "needs_production_approval"
  | "needs_legal_lgpd_review"
  | "needs_clinical_approval"
  | "needs_runtime_auth"
  | "needs_tenant_runtime"
  | "needs_provider_webhook_security"
  | "needs_storage_retention"
  | "needs_rag_source_curation"
  | "needs_incident_response"
  | "needs_deploy_hardening";

export interface LaunchGateInput {
  readonly area: LaunchReadinessArea;
  readonly status: LaunchGateStatus;
  readonly reasons: readonly LaunchBlockerReason[];
  readonly localEvidence: readonly string[];
  readonly owner: string;
  readonly canProgressWithoutUser: boolean;
}

export interface LaunchReadinessInput {
  readonly gates: readonly LaunchGateInput[];
  readonly localDemoValidated: boolean;
  readonly realTrafficRequested?: boolean;
  readonly clinicalOutputRequested?: boolean;
  readonly costBearingActionRequested?: boolean;
}

export interface LaunchReadinessBlocker {
  readonly area: LaunchReadinessArea;
  readonly status: LaunchGateStatus;
  readonly reasons: readonly LaunchBlockerReason[];
  readonly owner: string;
  readonly localEvidenceCount: number;
  readonly requiredAction: string;
}

export interface LaunchReadinessSafeSummary {
  readonly decision: LaunchDecision;
  readonly gateCount: number;
  readonly blockerCount: number;
  readonly externalBlockerCount: number;
  readonly contractBlockerCount: number;
  readonly safetyBlockerCount: number;
  readonly localEvidenceCount: number;
  readonly mustAskUserNow: boolean;
  readonly canStartRealTraffic: boolean;
}

export interface LaunchReadinessDecision {
  readonly decision: LaunchDecision;
  readonly canContinueLocally: boolean;
  readonly canStartRealTraffic: boolean;
  readonly mustAskUserNow: boolean;
  readonly summary: string;
  readonly blockers: readonly LaunchReadinessBlocker[];
  readonly nextLocalActions: readonly string[];
  readonly safeSummary: LaunchReadinessSafeSummary;
}

export type LaunchGoNoGoTarget =
  | "closed_beta_manual_sale"
  | "public_self_service_sale"
  | "clinical_production_traffic";

export type LaunchGoNoGoDecision =
  | "go_closed_beta_manual_pre_activation"
  | "go_public_self_service_sale"
  | "go_clinical_production_traffic"
  | "no_go_public_sale"
  | "no_go_clinical_production";

export interface LaunchGoNoGoReportInput {
  readonly readiness: LaunchReadinessDecision;
  readonly target: LaunchGoNoGoTarget;
  readonly generatedAt: string;
  readonly supportOwnerAssigned: boolean;
  readonly manualTermsReady: boolean;
  readonly netlifyPublicReleaseCheckPassed: boolean;
}

export interface LaunchGoNoGoReport {
  readonly marker: "LAUNCH_GO_NO_GO_REPORT_V1";
  readonly generatedAt: string;
  readonly target: LaunchGoNoGoTarget;
  readonly decision: LaunchGoNoGoDecision;
  readonly closedBetaManualSaleAllowed: boolean;
  readonly publicSelfServiceSaleAllowed: boolean;
  readonly clinicalProductionTrafficAllowed: boolean;
  readonly mustAskUserBeforeCostCredentialProductionOrApproval: true;
  readonly blockerCount: number;
  readonly externalBlockerCount: number;
  readonly safetyBlockerCount: number;
  readonly requiredExternalApprovals: readonly string[];
  readonly nextLocalActions: readonly string[];
  readonly operatingLimits: readonly string[];
  readonly safeSummary: LaunchReadinessSafeSummary & {
    readonly supportOwnerAssigned: boolean;
    readonly manualTermsReady: boolean;
    readonly netlifyPublicReleaseCheckPassed: boolean;
  };
}

const EXTERNAL_ASK_REASONS = new Set<LaunchBlockerReason>([
  "needs_credentials",
  "needs_cost_approval",
  "needs_production_approval",
  "needs_legal_lgpd_review",
  "needs_clinical_approval",
]);

const REQUIRED_ACTIONS: Record<LaunchBlockerReason, string> = {
  needs_credentials:
    "Preparar contratos, telas e validacoes locais; pedir credenciais apenas no momento de ligar o provider real.",
  needs_cost_approval:
    "Manter simulacao ou sandbox sem cobranca; pedir autorizacao antes de qualquer acao com custo.",
  needs_production_approval:
    "Manter bloqueio de producao ate haver aceite formal de go-live.",
  needs_legal_lgpd_review:
    "Finalizar termos, privacidade, consentimento, retencao, exclusao e responsabilidade clinica.",
  needs_clinical_approval:
    "Obter revisao de responsavel clinico para guardrails, exemplos de resposta e limites por perfil.",
  needs_runtime_auth:
    "Implementar sessao real, RBAC e bloqueio server-side antes de dados reais.",
  needs_tenant_runtime:
    "Derivar organizacao no servidor e validar isolamento em app, arquivos, RAG, billing e audit.",
  needs_provider_webhook_security:
    "Definir assinatura, idempotencia, replay protection e estados recuperaveis para webhooks.",
  needs_storage_retention:
    "Definir storage privado, quarentena, retencao, exclusao e scanner antes de anexos reais.",
  needs_rag_source_curation:
    "Criar curadoria de revistas cientificas, guidelines e politica de citacao verificavel para RAG.",
  needs_incident_response:
    "Documentar runbook, severidade, alertas, comunicacao ao cliente e kill switch.",
  needs_deploy_hardening:
    "Validar ambiente de deploy, headers, variaveis, observabilidade, rollback e health checks.",
};

export function evaluateLaunchReadiness(
  input: LaunchReadinessInput,
): LaunchReadinessDecision {
  const blockers = input.gates
    .filter((gate) => gate.status !== "ready_local")
    .map(buildBlocker);
  const mustAskUserNow = Boolean(
    input.realTrafficRequested ||
      input.clinicalOutputRequested ||
      input.costBearingActionRequested,
  );
  const canStartRealTraffic = blockers.length === 0 && input.localDemoValidated && !mustAskUserNow;
  const canContinueLocally =
    input.localDemoValidated &&
    !mustAskUserNow &&
    (blockers.length === 0 || input.gates.some((gate) => gate.canProgressWithoutUser));
  const decision = resolveDecision({
    canStartRealTraffic,
    localDemoValidated: input.localDemoValidated,
    mustAskUserNow,
    productionBlockerCount: blockers.length,
  });
  const nextLocalActions = buildNextLocalActions(input.gates, blockers);

  return {
    decision,
    canContinueLocally,
    canStartRealTraffic,
    mustAskUserNow,
    summary: buildSummary(decision, blockers.length, mustAskUserNow, canContinueLocally),
    blockers,
    nextLocalActions,
    safeSummary: {
      decision,
      gateCount: input.gates.length,
      blockerCount: blockers.length,
      externalBlockerCount: blockers.filter((blocker) => blocker.status === "blocked_external").length,
      contractBlockerCount: blockers.filter((blocker) => blocker.status === "blocked_contract").length,
      safetyBlockerCount: blockers.filter((blocker) => blocker.status === "blocked_safety").length,
      localEvidenceCount: input.gates.reduce(
        (total, gate) => total + gate.localEvidence.length,
        0,
      ),
      mustAskUserNow,
      canStartRealTraffic,
    },
  };
}

export function buildDefaultQuickVetLaunchReadiness(): LaunchReadinessDecision {
  return evaluateLaunchReadiness({
    gates: DEFAULT_QUICK_VET_LAUNCH_GATES,
    localDemoValidated: true,
  });
}

export function buildLaunchGoNoGoReport(
  input: LaunchGoNoGoReportInput,
): LaunchGoNoGoReport {
  const closedBetaManualSaleAllowed = canSellClosedBetaManually(input);
  const publicSelfServiceSaleAllowed =
    input.target === "public_self_service_sale" &&
    input.readiness.canStartRealTraffic &&
    input.readiness.safeSummary.blockerCount === 0;
  const clinicalProductionTrafficAllowed =
    input.target === "clinical_production_traffic" &&
    input.readiness.canStartRealTraffic &&
    input.readiness.safeSummary.blockerCount === 0;

  return {
    marker: "LAUNCH_GO_NO_GO_REPORT_V1",
    generatedAt: input.generatedAt,
    target: input.target,
    decision: resolveGoNoGoDecision({
      target: input.target,
      closedBetaManualSaleAllowed,
      publicSelfServiceSaleAllowed,
      clinicalProductionTrafficAllowed,
    }),
    closedBetaManualSaleAllowed,
    publicSelfServiceSaleAllowed,
    clinicalProductionTrafficAllowed,
    mustAskUserBeforeCostCredentialProductionOrApproval: true,
    blockerCount: input.readiness.safeSummary.blockerCount,
    externalBlockerCount: input.readiness.safeSummary.externalBlockerCount,
    safetyBlockerCount: input.readiness.safeSummary.safetyBlockerCount,
    requiredExternalApprovals: buildRequiredExternalApprovals(input.readiness),
    nextLocalActions: input.readiness.nextLocalActions,
    operatingLimits: buildGoNoGoOperatingLimits(input),
    safeSummary: {
      ...input.readiness.safeSummary,
      supportOwnerAssigned: input.supportOwnerAssigned,
      manualTermsReady: input.manualTermsReady,
      netlifyPublicReleaseCheckPassed: input.netlifyPublicReleaseCheckPassed,
    },
  };
}

export function buildDefaultQuickVetLaunchGoNoGoReport(
  generatedAt: string,
): LaunchGoNoGoReport {
  return buildLaunchGoNoGoReport({
    readiness: buildDefaultQuickVetLaunchReadiness(),
    target: "closed_beta_manual_sale",
    generatedAt,
    supportOwnerAssigned: true,
    manualTermsReady: true,
    netlifyPublicReleaseCheckPassed: true,
  });
}

export const DEFAULT_QUICK_VET_LAUNCH_GATES = [
  {
    area: "auth",
    status: "blocked_contract",
    reasons: ["needs_runtime_auth", "needs_tenant_runtime"],
    localEvidence: ["Auth scaffold", "organization model", "profile validation specs"],
    owner: "Builder + security-reviewer",
    canProgressWithoutUser: true,
  },
  {
    area: "whatsapp",
    status: "blocked_external",
    reasons: ["needs_credentials", "needs_provider_webhook_security"],
    localEvidence: ["WhatsApp simulator", "official API contract", "first attendance policy"],
    owner: "Builder + whatsapp agent",
    canProgressWithoutUser: true,
  },
  {
    area: "openai",
    status: "blocked_external",
    reasons: ["needs_credentials", "needs_cost_approval", "needs_clinical_approval"],
    localEvidence: ["server-side AI route guard", "demo payload limits", "clinical safety tests"],
    owner: "AI coordinator + clinical-safety-reviewer",
    canProgressWithoutUser: true,
  },
  {
    area: "mercado_pago",
    status: "blocked_external",
    reasons: ["needs_credentials", "needs_cost_approval", "needs_provider_webhook_security"],
    localEvidence: ["billing policy", "trial contract", "blocked-after-trial rules"],
    owner: "Billing agent + security-reviewer",
    canProgressWithoutUser: true,
  },
  {
    area: "storage",
    status: "blocked_safety",
    reasons: ["needs_storage_retention", "needs_legal_lgpd_review"],
    localEvidence: ["file access policy", "file upload policy", "audit minimization tests"],
    owner: "Files agent + security-reviewer",
    canProgressWithoutUser: true,
  },
  {
    area: "rag",
    status: "blocked_contract",
    reasons: ["needs_rag_source_curation", "needs_clinical_approval"],
    localEvidence: ["RAG evidence policy", "source disclosure tests", "pharmacovet boundaries"],
    owner: "RAG clinical agent + clinical-safety-reviewer",
    canProgressWithoutUser: true,
  },
  {
    area: "clinical_legal",
    status: "blocked_safety",
    reasons: ["needs_legal_lgpd_review", "needs_clinical_approval", "needs_production_approval"],
    localEvidence: ["clinical disclaimers", "triage safety rules", "first attendance positioning"],
    owner: "Clinical-safety-reviewer + legal owner",
    canProgressWithoutUser: false,
  },
  {
    area: "deploy",
    status: "blocked_contract",
    reasons: ["needs_deploy_hardening"],
    localEvidence: ["local build", "static checks", "security readiness page"],
    owner: "Builder + reviewer",
    canProgressWithoutUser: true,
  },
  {
    area: "incident_response",
    status: "blocked_contract",
    reasons: ["needs_incident_response"],
    localEvidence: ["quality gates", "audit policies", "security executive report"],
    owner: "Security-reviewer + operations",
    canProgressWithoutUser: true,
  },
] as const satisfies readonly LaunchGateInput[];

function buildBlocker(gate: LaunchGateInput): LaunchReadinessBlocker {
  return {
    area: gate.area,
    status: gate.status,
    reasons: gate.reasons,
    owner: gate.owner,
    localEvidenceCount: gate.localEvidence.length,
    requiredAction: resolveRequiredAction(gate.reasons),
  };
}

function resolveDecision(input: {
  readonly canStartRealTraffic: boolean;
  readonly localDemoValidated: boolean;
  readonly mustAskUserNow: boolean;
  readonly productionBlockerCount: number;
}): LaunchDecision {
  if (input.canStartRealTraffic) {
    return "local_demo_allowed";
  }

  if (!input.localDemoValidated) {
    return "pilot_blocked";
  }

  if (input.mustAskUserNow) {
    return input.productionBlockerCount > 0 ? "production_blocked" : "pilot_blocked";
  }

  return "local_demo_allowed";
}

function canSellClosedBetaManually(input: LaunchGoNoGoReportInput): boolean {
  return (
    input.target === "closed_beta_manual_sale" &&
    input.readiness.decision === "local_demo_allowed" &&
    input.readiness.canContinueLocally &&
    !input.readiness.mustAskUserNow &&
    input.supportOwnerAssigned &&
    input.manualTermsReady &&
    input.netlifyPublicReleaseCheckPassed
  );
}

function resolveGoNoGoDecision(input: {
  readonly target: LaunchGoNoGoTarget;
  readonly closedBetaManualSaleAllowed: boolean;
  readonly publicSelfServiceSaleAllowed: boolean;
  readonly clinicalProductionTrafficAllowed: boolean;
}): LaunchGoNoGoDecision {
  if (input.target === "closed_beta_manual_sale" && input.closedBetaManualSaleAllowed) {
    return "go_closed_beta_manual_pre_activation";
  }

  if (input.target === "clinical_production_traffic" || input.clinicalProductionTrafficAllowed) {
    return input.clinicalProductionTrafficAllowed
      ? "go_clinical_production_traffic"
      : "no_go_clinical_production";
  }

  return input.publicSelfServiceSaleAllowed
    ? "go_public_self_service_sale"
    : "no_go_public_sale";
}

function buildRequiredExternalApprovals(
  readiness: LaunchReadinessDecision,
): readonly string[] {
  const approvals = new Set<string>();

  for (const blocker of readiness.blockers) {
    for (const reason of blocker.reasons) {
      if (reason === "needs_credentials") {
        approvals.add("Credenciais reais fora do repositorio");
      }
      if (reason === "needs_cost_approval") {
        approvals.add("Aprovacao antes de qualquer custo");
      }
      if (reason === "needs_production_approval") {
        approvals.add("Aprovacao formal de producao/go-live");
      }
      if (reason === "needs_legal_lgpd_review") {
        approvals.add("Revisao juridica/LGPD");
      }
      if (reason === "needs_clinical_approval") {
        approvals.add("Revisao clinica responsavel");
      }
    }
  }

  return Array.from(approvals);
}

function buildGoNoGoOperatingLimits(
  input: LaunchGoNoGoReportInput,
): readonly string[] {
  const limits = [
    "Beta fechado manual pode ser vendido apenas como pre-ativacao assistida.",
    "Tutor final nao conversa diretamente com a IA no modelo inicial.",
    "Sem checkout publico, cobranca automatica ou Mercado Pago real neste contrato.",
    "Sem trafego clinico real por WhatsApp ate verificacao Meta e aprovacao de producao.",
    "Sem IA clinica real ou RAG de producao ate credenciais, custos e revisao clinica/legal.",
    "Historico, billing e suporte devem permanecer acessiveis quando clinica estiver bloqueada.",
  ];

  if (!input.supportOwnerAssigned) {
    limits.push("No-go: falta owner de suporte para acompanhar piloto.");
  }

  if (!input.manualTermsReady) {
    limits.push("No-go: falta aceite manual de termos, privacidade e aviso clinico.");
  }

  if (!input.netlifyPublicReleaseCheckPassed) {
    limits.push("No-go: falta check local do pacote publico Netlify.");
  }

  return limits;
}

function buildSummary(
  decision: LaunchDecision,
  blockerCount: number,
  mustAskUserNow: boolean,
  canContinueLocally: boolean,
): string {
  if (mustAskUserNow) {
    return `Ask required now before real provider, paid, or clinical production action; ${blockerCount} launch gates remain blocked.`;
  }

  if (decision === "pilot_blocked") {
    return "Local pilot is blocked until the demo validation baseline is completed.";
  }

  if (blockerCount === 0) {
    return "Launch gates are ready in the local contract; ask before any paid, real-provider, or clinical production action.";
  }

  if (canContinueLocally) {
    return `Local demo can keep moving; production remains blocked by ${blockerCount} launch gates.`;
  }

  return "No local action remains; external approvals or credentials are now required.";
}

function buildNextLocalActions(
  gates: readonly LaunchGateInput[],
  blockers: readonly LaunchReadinessBlocker[],
): readonly string[] {
  const localReasons = new Set<LaunchBlockerReason>();

  for (const gate of gates) {
    if (!gate.canProgressWithoutUser) {
      continue;
    }

    for (const reason of gate.reasons) {
      if (!EXTERNAL_ASK_REASONS.has(reason)) {
        localReasons.add(reason);
      }
    }
  }

  if (localReasons.size === 0) {
    return blockers.map((blocker) => blocker.requiredAction);
  }

  return Array.from(localReasons).map((reason) => REQUIRED_ACTIONS[reason]);
}

function resolveRequiredAction(reasons: readonly LaunchBlockerReason[]): string {
  const firstLocalReason = reasons.find((reason) => !EXTERNAL_ASK_REASONS.has(reason));
  return REQUIRED_ACTIONS[firstLocalReason ?? reasons[0] ?? "needs_production_approval"];
}
