import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";
import type {
  WhatsAppTrialUsageContractDecision,
  WhatsAppTrialUsageKind,
} from "./trial-usage-contract.js";

export const WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_VERSION =
  "whatsapp_trial_usage_repository_contract_v1";

export type WhatsAppTrialUsageRepositoryDecision =
  | "usage_repository_contract_ready"
  | "usage_repository_skipped"
  | "usage_repository_blocked"
  | "must_ask_user";

export type WhatsAppTrialUsageRepositorySkipReason =
  | "not_counted_usage"
  | "duplicate_delivery";

export type WhatsAppTrialUsageRepositoryBlockerCode =
  | "usage_contract_not_ready"
  | "repository_interface_missing"
  | "tenant_scope_missing"
  | "correlation_id_missing"
  | "idempotency_key_missing"
  | "provider_message_hash_missing"
  | "append_only_missing"
  | "metadata_not_redacted"
  | "atomic_counter_update_missing"
  | "raw_payload_included"
  | "raw_clinical_data_included"
  | "raw_contact_included"
  | "raw_payment_data_included"
  | "provider_backed_requested"
  | "database_write_requested"
  | "prisma_requested"
  | "external_runtime_requested"
  | "real_data_requested"
  | "production_requested"
  | "cost_or_credentials_required";

export interface WhatsAppTrialUsageRepositoryWriteRequest {
  readonly usageDecision: WhatsAppTrialUsageContractDecision;
  readonly occurredAt: ISODateTimeString;
  readonly organizationId?: OrganizationId;
  readonly trialAccountId?: string;
  readonly actorUserId?: UserId;
  readonly correlationId?: string;
  readonly idempotencyKeyHash?: string;
  readonly providerMessageIdHash?: string;
  readonly providerMessageHashRequired?: boolean;
  readonly repositoryInterfaceDeclared: boolean;
  readonly eventAppendOnly: boolean;
  readonly metadataRedacted: boolean;
  readonly atomicCounterUpdateDeclared: boolean;
  readonly rawProviderPayloadPresent?: boolean;
  readonly rawClinicalTextPresent?: boolean;
  readonly rawContactPresent?: boolean;
  readonly rawPaymentDataPresent?: boolean;
  readonly providerBackedRequested?: boolean;
  readonly databaseWriteRequested?: boolean;
  readonly prismaRequested?: boolean;
  readonly externalRuntimeRequested?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly costApprovalRequired?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface WhatsAppTrialUsageRepositoryBlocker {
  readonly code: WhatsAppTrialUsageRepositoryBlockerCode;
  readonly requiredAction: string;
  readonly blocksWrite: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface WhatsAppTrialUsageRepositoryEventCandidate {
  readonly usageKind: WhatsAppTrialUsageKind;
  readonly billingCategory: WhatsAppTrialUsageContractDecision["billingCategory"];
  readonly quantity: 1;
  readonly currentCount?: number;
  readonly nextCount?: number;
  readonly messageLimit?: number;
  readonly wouldReachMessageLimit: boolean;
  readonly organizationScoped: true;
  readonly actorScoped: true;
  readonly trialAccountScoped: true;
  readonly hasCorrelationId: true;
  readonly hasIdempotencyHash: true;
  readonly hasProviderMessageHash: boolean;
  readonly appendOnly: true;
  readonly counterUpdateAtomic: true;
  readonly metadataRedacted: WhatsAppTrialUsageContractDecision["auditSafeMetadata"];
}

export interface WhatsAppTrialUsageRepositorySafeSummary {
  readonly version: typeof WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_VERSION;
  readonly decision: WhatsAppTrialUsageRepositoryDecision;
  readonly blockerCount: number;
  readonly skipReason?: WhatsAppTrialUsageRepositorySkipReason;
  readonly localEvidenceCount: number;
  readonly usageDecisionStatus: WhatsAppTrialUsageContractDecision["status"];
  readonly usageKind: WhatsAppTrialUsageKind;
  readonly counted: boolean;
  readonly quantity: 0 | 1;
  readonly billingCategory: WhatsAppTrialUsageContractDecision["billingCategory"];
  readonly repositoryInterfaceDeclared: boolean;
  readonly tenantScopePresent: boolean;
  readonly correlationPresent: boolean;
  readonly idempotencyHashPresent: boolean;
  readonly providerMessageHashPresent: boolean;
  readonly eventAppendOnly: boolean;
  readonly metadataRedacted: boolean;
  readonly atomicCounterUpdateDeclared: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly prismaClientRequired: false;
  readonly networkRequired: false;
  readonly credentialsRequired: false;
  readonly eventPersisted: false;
  readonly counterUpdated: false;
  readonly databaseWritePerformed: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly rawProviderPayloadIncluded: false;
  readonly rawClinicalDataIncluded: false;
  readonly rawContactIncluded: false;
  readonly rawPaymentDataIncluded: false;
  readonly credentialIncluded: false;
}

export interface WhatsAppTrialUsageRepositoryContractResult {
  readonly version: typeof WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_VERSION;
  readonly decision: WhatsAppTrialUsageRepositoryDecision;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly writeContractReady: boolean;
  readonly writeNotNeeded: boolean;
  readonly skipReason?: WhatsAppTrialUsageRepositorySkipReason;
  readonly providerFree: true;
  readonly repositoryMethod: "whatsappTrialUsageRepository.appendCountedUsageEvent";
  readonly eventPersisted: false;
  readonly counterUpdated: false;
  readonly databaseWritePerformed: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly eventCandidate?: WhatsAppTrialUsageRepositoryEventCandidate;
  readonly blockers: readonly WhatsAppTrialUsageRepositoryBlocker[];
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly safeSummary: WhatsAppTrialUsageRepositorySafeSummary;
}

export const WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  prismaClientRequired: false,
  networkRequired: false,
  credentialsRequired: false,
  realDataRequired: false,
  productionAllowed: false,
  eventPersisted: false,
  counterUpdated: false,
  databaseWritePerformed: false,
  appendOnlyRequired: true,
  idempotencyRequired: true,
  atomicCounterUpdateRequired: true,
  rawPayloadAllowed: false,
  rawClinicalDataAllowed: false,
  rawContactAllowed: false,
  rawPaymentDataAllowed: false,
  credentialAllowed: false,
  deterministicOnly: true,
} as const;

const BLOCKER_ACTIONS: Record<WhatsAppTrialUsageRepositoryBlockerCode, string> = {
  usage_contract_not_ready:
    "Produce a ready counted WhatsApp trial usage decision before planning repository persistence.",
  repository_interface_missing:
    "Declare the WhatsApp trial usage repository interface before connecting a persistence provider.",
  tenant_scope_missing:
    "Resolve organization, trial account and actor user on the server before usage persistence.",
  correlation_id_missing:
    "Attach a server-generated correlation id before appending a usage event.",
  idempotency_key_missing:
    "Attach an idempotency key hash before any future durable usage append.",
  provider_message_hash_missing:
    "Attach the provider message hash when the WhatsApp usage path requires provider retry correlation.",
  append_only_missing:
    "Only append-only usage event candidates may reach the repository boundary.",
  metadata_not_redacted:
    "Pass only audit-safe WhatsApp trial usage metadata to the repository boundary.",
  atomic_counter_update_missing:
    "Declare that event append and counter update must happen atomically in the future repository.",
  raw_payload_included:
    "Remove raw provider, webhook, request and response payloads before trial usage persistence.",
  raw_clinical_data_included:
    "Remove clinical text, exams, images, audio, PDFs, laudos, prompts and RAG snippets before trial usage persistence.",
  raw_contact_included:
    "Replace phone, email, tutor and clinic identifiers with approved server references or tenant-scoped hashes.",
  raw_payment_data_included:
    "Remove raw payment, card, checkout, subscription and provider billing payloads before usage persistence.",
  provider_backed_requested:
    "Keep this contract provider-free until a persistence provider is approved and integration-tested.",
  database_write_requested:
    "Do not perform database writes in the provider-free trial usage repository contract.",
  prisma_requested:
    "Do not instantiate Prisma in the provider-free trial usage repository contract.",
  external_runtime_requested:
    "Do not call Meta, Mercado Pago, OpenAI, RAG, storage, Redis or other external runtimes from this contract.",
  real_data_requested:
    "Ask the user before processing real users, organizations, clinical interactions, WhatsApp traffic or billing data.",
  production_requested:
    "Ask the user before enabling production usage writes or live customer traffic.",
  cost_or_credentials_required:
    "Ask the user before paid providers, live credentials, hosted databases, queues, storage or production integrations.",
};

export function evaluateWhatsAppTrialUsageRepositoryContract(
  request: WhatsAppTrialUsageRepositoryWriteRequest,
): WhatsAppTrialUsageRepositoryContractResult {
  const skipReason = resolveSkipReason(request.usageDecision);
  const blockers = buildBlockers(request, skipReason);
  const mustAskUserNow = blockers.some((item) =>
    item.code === "cost_or_credentials_required" ||
    item.code === "real_data_requested" ||
    item.code === "production_requested",
  );
  const decision = resolveDecision({
    blockerCount: blockers.length,
    mustAskUserNow,
    skipReason,
  });
  const writeContractReady = decision === "usage_repository_contract_ready";
  const writeNotNeeded = decision === "usage_repository_skipped";
  const eventCandidate = writeContractReady
    ? buildEventCandidate(request)
    : undefined;

  return {
    version: WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_VERSION,
    decision,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    writeContractReady,
    writeNotNeeded,
    skipReason,
    providerFree: true,
    repositoryMethod: "whatsappTrialUsageRepository.appendCountedUsageEvent",
    eventPersisted: false,
    counterUpdated: false,
    databaseWritePerformed: false,
    canUseRealData: false,
    productionAllowed: false,
    eventCandidate,
    blockers,
    requiredActions: uniqueStrings(blockers.map((item) => item.requiredAction)),
    limitations: buildLimitations(decision, skipReason),
    safeSummary: buildSafeSummary({
      request,
      decision,
      blockerCount: blockers.length,
      skipReason,
    }),
  };
}

export function buildDefaultWhatsAppTrialUsageRepositoryWriteRequest(
  usageDecision: WhatsAppTrialUsageContractDecision,
): WhatsAppTrialUsageRepositoryWriteRequest {
  return {
    usageDecision,
    occurredAt: "2026-05-26T00:00:00.000Z" as ISODateTimeString,
    organizationId: "org_whatsapp_trial_usage_repository" as OrganizationId,
    trialAccountId: "trial_account_whatsapp_usage_repository",
    actorUserId: "user_whatsapp_trial_usage_repository" as UserId,
    correlationId: "correlation_whatsapp_trial_usage_repository",
    idempotencyKeyHash: "qvhash_v1_idempotency_whatsapp_trial_usage_repository",
    providerMessageIdHash: "qvhash_v1_provider_message_whatsapp_trial_usage_repository",
    providerMessageHashRequired: true,
    repositoryInterfaceDeclared: true,
    eventAppendOnly: true,
    metadataRedacted: true,
    atomicCounterUpdateDeclared: true,
    rawProviderPayloadPresent: false,
    rawClinicalTextPresent: false,
    rawContactPresent: false,
    rawPaymentDataPresent: false,
    providerBackedRequested: false,
    databaseWriteRequested: false,
    prismaRequested: false,
    externalRuntimeRequested: false,
    realDataRequested: false,
    productionUseRequested: false,
    costApprovalRequired: false,
    localEvidence: [
      "whatsapp trial usage decision",
      "append-only usage event contract",
      "atomic counter update contract",
    ],
  };
}

function buildBlockers(
  request: WhatsAppTrialUsageRepositoryWriteRequest,
  skipReason: WhatsAppTrialUsageRepositorySkipReason | undefined,
): readonly WhatsAppTrialUsageRepositoryBlocker[] {
  const blockers: WhatsAppTrialUsageRepositoryBlocker[] = [];

  if (skipReason === undefined && !isReadyCountedUsageDecision(request.usageDecision)) {
    blockers.push(blocker("usage_contract_not_ready"));
  }

  if (skipReason === undefined && !request.repositoryInterfaceDeclared) {
    blockers.push(blocker("repository_interface_missing"));
  }

  if (
    skipReason === undefined &&
    (!request.organizationId || !request.trialAccountId || !request.actorUserId)
  ) {
    blockers.push(blocker("tenant_scope_missing"));
  }

  if (skipReason === undefined && !request.correlationId) {
    blockers.push(blocker("correlation_id_missing"));
  }

  if (skipReason === undefined && !request.idempotencyKeyHash) {
    blockers.push(blocker("idempotency_key_missing"));
  }

  if (
    skipReason === undefined &&
    request.providerMessageHashRequired === true &&
    !request.providerMessageIdHash
  ) {
    blockers.push(blocker("provider_message_hash_missing"));
  }

  if (skipReason === undefined && !request.eventAppendOnly) {
    blockers.push(blocker("append_only_missing"));
  }

  if (skipReason === undefined && !request.metadataRedacted) {
    blockers.push(blocker("metadata_not_redacted"));
  }

  if (skipReason === undefined && !request.atomicCounterUpdateDeclared) {
    blockers.push(blocker("atomic_counter_update_missing"));
  }

  if (request.rawProviderPayloadPresent) {
    blockers.push(blocker("raw_payload_included"));
  }

  if (request.rawClinicalTextPresent) {
    blockers.push(blocker("raw_clinical_data_included"));
  }

  if (request.rawContactPresent) {
    blockers.push(blocker("raw_contact_included"));
  }

  if (request.rawPaymentDataPresent) {
    blockers.push(blocker("raw_payment_data_included"));
  }

  if (request.providerBackedRequested) {
    blockers.push(blocker("provider_backed_requested"));
  }

  if (request.databaseWriteRequested) {
    blockers.push(blocker("database_write_requested"));
  }

  if (request.prismaRequested) {
    blockers.push(blocker("prisma_requested"));
  }

  if (request.externalRuntimeRequested) {
    blockers.push(blocker("external_runtime_requested"));
  }

  if (request.realDataRequested) {
    blockers.push(blocker("real_data_requested"));
  }

  if (request.productionUseRequested) {
    blockers.push(blocker("production_requested"));
  }

  if (request.costApprovalRequired) {
    blockers.push(blocker("cost_or_credentials_required"));
  }

  return blockers;
}

function resolveSkipReason(
  decision: WhatsAppTrialUsageContractDecision,
): WhatsAppTrialUsageRepositorySkipReason | undefined {
  if (decision.status === "duplicate_ignored") {
    return "duplicate_delivery";
  }

  if (
    decision.status === "ready_non_counted_usage" ||
    decision.persistenceInstruction === "optional_non_counted_audit_event"
  ) {
    return "not_counted_usage";
  }

  return undefined;
}

function isReadyCountedUsageDecision(
  decision: WhatsAppTrialUsageContractDecision,
): boolean {
  return (
    decision.status === "ready_counted_usage" &&
    decision.counted === true &&
    decision.quantity === 1 &&
    decision.persistenceInstruction === "persist_counted_event"
  );
}

function resolveDecision(input: {
  readonly blockerCount: number;
  readonly mustAskUserNow: boolean;
  readonly skipReason?: WhatsAppTrialUsageRepositorySkipReason;
}): WhatsAppTrialUsageRepositoryDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockerCount > 0) {
    return "usage_repository_blocked";
  }

  if (input.skipReason !== undefined) {
    return "usage_repository_skipped";
  }

  return "usage_repository_contract_ready";
}

function buildEventCandidate(
  request: WhatsAppTrialUsageRepositoryWriteRequest,
): WhatsAppTrialUsageRepositoryEventCandidate {
  return {
    usageKind: request.usageDecision.auditSafeMetadata.usageKind,
    billingCategory: request.usageDecision.billingCategory,
    quantity: 1,
    currentCount: request.usageDecision.currentCount,
    nextCount: request.usageDecision.nextCount,
    messageLimit: request.usageDecision.messageLimit,
    wouldReachMessageLimit: request.usageDecision.wouldReachMessageLimit,
    organizationScoped: true,
    actorScoped: true,
    trialAccountScoped: true,
    hasCorrelationId: true,
    hasIdempotencyHash: true,
    hasProviderMessageHash: Boolean(request.providerMessageIdHash),
    appendOnly: true,
    counterUpdateAtomic: true,
    metadataRedacted: request.usageDecision.auditSafeMetadata,
  };
}

function buildSafeSummary(input: {
  readonly request: WhatsAppTrialUsageRepositoryWriteRequest;
  readonly decision: WhatsAppTrialUsageRepositoryDecision;
  readonly blockerCount: number;
  readonly skipReason?: WhatsAppTrialUsageRepositorySkipReason;
}): WhatsAppTrialUsageRepositorySafeSummary {
  const request = input.request;

  return {
    version: WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_VERSION,
    decision: input.decision,
    blockerCount: input.blockerCount,
    skipReason: input.skipReason,
    localEvidenceCount: request.localEvidence?.length ?? 0,
    usageDecisionStatus: request.usageDecision.status,
    usageKind: request.usageDecision.auditSafeMetadata.usageKind,
    counted: request.usageDecision.counted,
    quantity: request.usageDecision.quantity,
    billingCategory: request.usageDecision.billingCategory,
    repositoryInterfaceDeclared: request.repositoryInterfaceDeclared,
    tenantScopePresent: Boolean(
      request.organizationId &&
      request.trialAccountId &&
      request.actorUserId,
    ),
    correlationPresent: Boolean(request.correlationId),
    idempotencyHashPresent: Boolean(request.idempotencyKeyHash),
    providerMessageHashPresent: Boolean(request.providerMessageIdHash),
    eventAppendOnly: request.eventAppendOnly,
    metadataRedacted: request.metadataRedacted,
    atomicCounterUpdateDeclared: request.atomicCounterUpdateDeclared,
    providerFree: true,
    databaseRequired: false,
    prismaClientRequired: false,
    networkRequired: false,
    credentialsRequired: false,
    eventPersisted: false,
    counterUpdated: false,
    databaseWritePerformed: false,
    canUseRealData: false,
    productionAllowed: false,
    rawProviderPayloadIncluded: false,
    rawClinicalDataIncluded: false,
    rawContactIncluded: false,
    rawPaymentDataIncluded: false,
    credentialIncluded: false,
  };
}

function buildLimitations(
  decision: WhatsAppTrialUsageRepositoryDecision,
  skipReason: WhatsAppTrialUsageRepositorySkipReason | undefined,
): readonly string[] {
  const common = [
    "This contract does not write to a database or update a durable counter.",
    "Future persistence must append the usage event and update the trial counter atomically.",
    "Raw WhatsApp payloads, clinical text, contacts, payment data and credentials must stay outside usage persistence.",
  ];

  if (decision === "usage_repository_contract_ready") {
    return common;
  }

  if (decision === "usage_repository_skipped") {
    return [
      ...common,
      skipReason === "duplicate_delivery"
        ? "Duplicate deliveries must not create usage events or counter changes."
        : "Non-counted WhatsApp interactions may be audited separately without consuming trial quota.",
    ];
  }

  return [
    ...common,
    "No usage event should be persisted until all blockers are resolved.",
  ];
}

function blocker(
  code: WhatsAppTrialUsageRepositoryBlockerCode,
): WhatsAppTrialUsageRepositoryBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksWrite: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
