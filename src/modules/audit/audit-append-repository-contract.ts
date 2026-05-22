import {
  createAuditSafeMetadata,
} from "./audit-policy.js";
import type {
  AuditEventDraft,
  AuditEventOutcome,
  AuditEventPolicyDecision,
  AuditEventSeverity,
  AuditSafeMetadata,
  AuditTargetType,
  AuditTenantScope,
} from "./types.js";

export type AuditAppendRepositoryDecision =
  | "append_contract_ready"
  | "append_blocked"
  | "must_ask_user";

export type AuditAppendRepositoryBlockerCode =
  | "audit_policy_denied"
  | "event_draft_missing"
  | "append_only_missing"
  | "repository_interface_missing"
  | "idempotency_key_missing"
  | "correlation_id_missing"
  | "tenant_scope_missing"
  | "metadata_not_redacted"
  | "raw_payload_included"
  | "raw_clinical_data_included"
  | "raw_provider_reference_included"
  | "pii_included"
  | "credential_included"
  | "provider_backed_requested"
  | "database_write_requested"
  | "prisma_requested"
  | "storage_write_requested"
  | "queue_publish_requested"
  | "real_data_requested"
  | "production_requested"
  | "cost_or_credentials_required";

export interface AuditAppendRepositoryContractInput {
  readonly auditEventPolicyDecision: AuditEventPolicyDecision;
  readonly repositoryInterfaceDeclared: boolean;
  readonly idempotencyKeyPrepared: boolean;
  readonly metadataRedacted: boolean;
  readonly tenantScopeRequired?: boolean;
  readonly correlationIdRequired?: boolean;
  readonly rawPayloadIncluded?: boolean;
  readonly rawClinicalDataIncluded?: boolean;
  readonly rawProviderReferenceIncluded?: boolean;
  readonly piiIncluded?: boolean;
  readonly credentialIncluded?: boolean;
  readonly providerBackedRequested?: boolean;
  readonly databaseWriteRequested?: boolean;
  readonly prismaRequested?: boolean;
  readonly storageWriteRequested?: boolean;
  readonly queuePublishRequested?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly costApprovalRequired?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuditAppendRepositoryBlocker {
  readonly code: AuditAppendRepositoryBlockerCode;
  readonly requiredAction: string;
  readonly blocksAppend: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuditAppendRepositoryEventCandidate {
  readonly action: AuditEventDraft["action"];
  readonly category: AuditEventDraft["category"];
  readonly severity: AuditEventSeverity;
  readonly outcome: AuditEventOutcome;
  readonly scopeKind: AuditTenantScope["kind"];
  readonly targetType?: AuditTargetType;
  readonly hasOrganizationScope: boolean;
  readonly hasActor: boolean;
  readonly hasTarget: boolean;
  readonly hasCorrelationId: boolean;
  readonly appendOnly: true;
  readonly metadataRedacted: AuditSafeMetadata;
}

export interface AuditAppendRepositorySafeSummary {
  readonly decision: AuditAppendRepositoryDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly auditPolicyAllowed: boolean;
  readonly eventCandidateReady: boolean;
  readonly repositoryInterfaceDeclared: boolean;
  readonly idempotencyKeyPrepared: boolean;
  readonly metadataRedacted: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly prismaClientRequired: false;
  readonly networkRequired: false;
  readonly storageRequired: false;
  readonly queueRequired: false;
  readonly credentialsRequired: false;
  readonly eventPersisted: false;
  readonly databaseWritePerformed: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly rawPayloadIncluded: false;
  readonly rawClinicalDataIncluded: false;
  readonly rawProviderReferenceIncluded: false;
  readonly piiIncluded: false;
  readonly credentialIncluded: false;
}

export interface AuditAppendRepositoryContractResult {
  readonly decision: AuditAppendRepositoryDecision;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly appendContractReady: boolean;
  readonly eventPersisted: false;
  readonly databaseWritePerformed: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly auditPolicyAllowed: boolean;
  readonly auditPolicyOutcome: AuditEventPolicyDecision["outcome"];
  readonly eventCandidate?: AuditAppendRepositoryEventCandidate;
  readonly metadataRedacted: AuditSafeMetadata;
  readonly blockers: readonly AuditAppendRepositoryBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuditAppendRepositorySafeSummary;
}

export const AUDIT_APPEND_REPOSITORY_CONTRACT_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  prismaClientRequired: false,
  networkRequired: false,
  storageRequired: false,
  queueRequired: false,
  credentialsRequired: false,
  realDataRequired: false,
  eventPersisted: false,
  databaseWritePerformed: false,
  appendOnlyRequired: true,
  rawPayloadAllowed: false,
  rawClinicalDataAllowed: false,
  piiAllowed: false,
  credentialAllowed: false,
  deterministicOnly: true,
} as const;

const BLOCKER_ACTIONS: Record<AuditAppendRepositoryBlockerCode, string> = {
  audit_policy_denied:
    "Satisfy audit policy before append, including tenant scope, target scope, metadata minimization, and correlation requirements.",
  event_draft_missing:
    "Build an audit event draft through evaluateAuditEventPolicy before repository append.",
  append_only_missing:
    "Only append-only audit event drafts may reach the repository boundary.",
  repository_interface_missing:
    "Declare an append-only audit repository interface before connecting any persistence provider.",
  idempotency_key_missing:
    "Prepare a deterministic idempotency key before any future durable append.",
  correlation_id_missing:
    "Attach a server-generated correlation id before appending this sensitive audit event.",
  tenant_scope_missing:
    "Resolve tenant scope on the server before appending tenant-scoped audit events.",
  metadata_not_redacted:
    "Pass only AuditSafeMetadata to the repository boundary.",
  raw_payload_included:
    "Remove raw provider, webhook, request, response, file, message, prompt, and tool payloads before audit append.",
  raw_clinical_data_included:
    "Remove clinical text, exams, images, audio, PDFs, laudos, tutor messages, prompts, and RAG snippets before audit append.",
  raw_provider_reference_included:
    "Replace raw provider event or message ids with tenant-scoped references or hashes before durable audit append.",
  pii_included:
    "Remove tutor, animal, user, CRMV, RA, phone, email, clinic, and institutional identifiers from repository metadata.",
  credential_included:
    "Remove tokens, cookies, API keys, secrets, signatures, signed URLs, and credentials before audit append.",
  provider_backed_requested:
    "Keep this contract provider-free until a persistence provider is approved and covered by integration tests.",
  database_write_requested:
    "Do not perform database writes in the provider-free audit repository contract.",
  prisma_requested:
    "Do not instantiate Prisma in the provider-free audit repository contract.",
  storage_write_requested:
    "Do not write files or raw audit payloads to storage in the provider-free audit repository contract.",
  queue_publish_requested:
    "Do not publish queue jobs from the provider-free audit repository contract.",
  real_data_requested:
    "Ask the user before processing real users, organizations, clinical interactions, WhatsApp traffic, files, billing, or audit data.",
  production_requested:
    "Ask the user before enabling production audit writes or live customer traffic.",
  cost_or_credentials_required:
    "Ask the user before paid providers, live credentials, hosted databases, queues, storage, or production integrations.",
};

export function evaluateAuditAppendRepositoryContract(
  input: AuditAppendRepositoryContractInput,
): AuditAppendRepositoryContractResult {
  const event = input.auditEventPolicyDecision.event;
  const blockers = buildAuditAppendRepositoryBlockers(input, event);
  const mustAskUserNow = blockers.some((item) =>
    item.code === "cost_or_credentials_required" ||
    item.code === "real_data_requested" ||
    item.code === "production_requested",
  );
  const decision = resolveAppendRepositoryDecision({
    blockerCount: blockers.length,
    mustAskUserNow,
  });
  const appendContractReady = decision === "append_contract_ready";
  const eventCandidate = appendContractReady && event
    ? buildAuditAppendRepositoryEventCandidate(event)
    : undefined;
  const metadataRedacted = createAuditSafeMetadata({
    reasonCode: blockers[0]?.code ?? "audit_append_repository_ready",
    outcome: decision,
    targetFamily: event?.target?.type ?? "system_job",
    appendOnly: event?.appendOnly === true,
    correlationId: event?.correlationId,
  });

  return {
    decision,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    appendContractReady,
    eventPersisted: false,
    databaseWritePerformed: false,
    canUseRealData: false,
    productionAllowed: false,
    auditPolicyAllowed: input.auditEventPolicyDecision.allowed,
    auditPolicyOutcome: input.auditEventPolicyDecision.outcome,
    eventCandidate,
    metadataRedacted,
    blockers,
    requiredActions: uniqueStrings(blockers.map((item) => item.requiredAction)),
    safeSummary: {
      decision,
      blockerCount: blockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      auditPolicyAllowed: input.auditEventPolicyDecision.allowed,
      eventCandidateReady: eventCandidate !== undefined,
      repositoryInterfaceDeclared: input.repositoryInterfaceDeclared,
      idempotencyKeyPrepared: input.idempotencyKeyPrepared,
      metadataRedacted: input.metadataRedacted,
      providerFree: true,
      databaseRequired: false,
      prismaClientRequired: false,
      networkRequired: false,
      storageRequired: false,
      queueRequired: false,
      credentialsRequired: false,
      eventPersisted: false,
      databaseWritePerformed: false,
      canUseRealData: false,
      productionAllowed: false,
      rawPayloadIncluded: false,
      rawClinicalDataIncluded: false,
      rawProviderReferenceIncluded: false,
      piiIncluded: false,
      credentialIncluded: false,
    },
  };
}

export function buildDefaultAuditAppendRepositoryContractInput(
  auditEventPolicyDecision: AuditEventPolicyDecision,
): AuditAppendRepositoryContractInput {
  return {
    auditEventPolicyDecision,
    repositoryInterfaceDeclared: true,
    idempotencyKeyPrepared: true,
    metadataRedacted: true,
    tenantScopeRequired: false,
    correlationIdRequired: false,
    rawPayloadIncluded: false,
    rawClinicalDataIncluded: false,
    rawProviderReferenceIncluded: false,
    piiIncluded: false,
    credentialIncluded: false,
    providerBackedRequested: false,
    databaseWriteRequested: false,
    prismaRequested: false,
    storageWriteRequested: false,
    queuePublishRequested: false,
    realDataRequested: false,
    productionUseRequested: false,
    costApprovalRequired: false,
    localEvidence: [
      "audit event policy",
      "append-only repository contract",
      "idempotency prepared",
    ],
  };
}

function buildAuditAppendRepositoryBlockers(
  input: AuditAppendRepositoryContractInput,
  event: AuditEventDraft | undefined,
): readonly AuditAppendRepositoryBlocker[] {
  const blockers: AuditAppendRepositoryBlocker[] = [];

  if (!input.auditEventPolicyDecision.allowed) {
    blockers.push(blocker("audit_policy_denied"));
  }

  if (!event) {
    blockers.push(blocker("event_draft_missing"));
  }

  if (event && (event.appendOnly !== true || event.metadataRedacted.appendOnly !== true)) {
    blockers.push(blocker("append_only_missing"));
  }

  if (!input.repositoryInterfaceDeclared) {
    blockers.push(blocker("repository_interface_missing"));
  }

  if (!input.idempotencyKeyPrepared) {
    blockers.push(blocker("idempotency_key_missing"));
  }

  if (input.correlationIdRequired === true && !event?.correlationId) {
    blockers.push(blocker("correlation_id_missing"));
  }

  if (input.tenantScopeRequired === true && !hasTenantScope(event)) {
    blockers.push(blocker("tenant_scope_missing"));
  }

  if (!input.metadataRedacted) {
    blockers.push(blocker("metadata_not_redacted"));
  }

  if (input.rawPayloadIncluded) {
    blockers.push(blocker("raw_payload_included"));
  }

  if (input.rawClinicalDataIncluded) {
    blockers.push(blocker("raw_clinical_data_included"));
  }

  if (input.rawProviderReferenceIncluded) {
    blockers.push(blocker("raw_provider_reference_included"));
  }

  if (input.piiIncluded) {
    blockers.push(blocker("pii_included"));
  }

  if (input.credentialIncluded) {
    blockers.push(blocker("credential_included"));
  }

  if (input.providerBackedRequested) {
    blockers.push(blocker("provider_backed_requested"));
  }

  if (input.databaseWriteRequested) {
    blockers.push(blocker("database_write_requested"));
  }

  if (input.prismaRequested) {
    blockers.push(blocker("prisma_requested"));
  }

  if (input.storageWriteRequested) {
    blockers.push(blocker("storage_write_requested"));
  }

  if (input.queuePublishRequested) {
    blockers.push(blocker("queue_publish_requested"));
  }

  if (input.realDataRequested) {
    blockers.push(blocker("real_data_requested"));
  }

  if (input.productionUseRequested) {
    blockers.push(blocker("production_requested"));
  }

  if (input.costApprovalRequired) {
    blockers.push(blocker("cost_or_credentials_required"));
  }

  return blockers;
}

function buildAuditAppendRepositoryEventCandidate(
  event: AuditEventDraft,
): AuditAppendRepositoryEventCandidate {
  return {
    action: event.action,
    category: event.category,
    severity: event.severity,
    outcome: event.outcome,
    scopeKind: event.scope.kind,
    targetType: event.target?.type,
    hasOrganizationScope: hasTenantScope(event),
    hasActor: Boolean(event.actorUserId),
    hasTarget: Boolean(event.target),
    hasCorrelationId: Boolean(event.correlationId),
    appendOnly: true,
    metadataRedacted: event.metadataRedacted,
  };
}

function hasTenantScope(event: AuditEventDraft | undefined): boolean {
  return Boolean(
    event?.scope.kind === "tenant" ||
    event?.scope.kind === "actor_tenant_security_denial" ||
    event?.organizationId,
  );
}

function resolveAppendRepositoryDecision(input: {
  readonly blockerCount: number;
  readonly mustAskUserNow: boolean;
}): AuditAppendRepositoryDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockerCount > 0) {
    return "append_blocked";
  }

  return "append_contract_ready";
}

function blocker(code: AuditAppendRepositoryBlockerCode): AuditAppendRepositoryBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksAppend: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
