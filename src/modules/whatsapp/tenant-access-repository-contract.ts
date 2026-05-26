import type { BillingClinicalAccessDecision } from "../billing/index.js";
import type { ClinicalCapability } from "../clinical-access/index.js";
import type { ISODateTimeString } from "../core/types.js";
import type { WhatsAppContactCandidate } from "./contact-resolution.js";

export const WHATSAPP_TENANT_ACCESS_REPOSITORY_CONTRACT_VERSION =
  "whatsapp_tenant_access_repository_contract_v1";

export type WhatsAppTenantAccessLookupKind =
  | "server_normalized_phone"
  | "provider_contact_id"
  | "phone_lookup_hash";

export type WhatsAppTenantAccessRepositoryStatus =
  | "ready_for_repository_read"
  | "blocked_missing_lookup"
  | "blocked_missing_correlation"
  | "blocked_missing_idempotency"
  | "blocked_unsafe_lookup_value"
  | "blocked_raw_payload"
  | "blocked_mutation_requested"
  | "blocked_external_runtime_requested";

export interface WhatsAppTenantAccessRepositoryLookup {
  readonly kind: WhatsAppTenantAccessLookupKind;
  readonly value?: string;
}

export interface WhatsAppTenantAccessRepositoryReadRequest {
  readonly lookup: WhatsAppTenantAccessRepositoryLookup;
  readonly receivedAt: ISODateTimeString;
  readonly correlationId?: string;
  readonly idempotencyKeyHash?: string;
  readonly providerMessageIdHash?: string;
  readonly requestedCapability: ClinicalCapability;
  readonly includeContactCandidates: boolean;
  readonly includeBillingSnapshot: boolean;
  readonly includeClinicalProfile: boolean;
  readonly rawProviderPayloadPresent?: boolean;
  readonly rawClinicalTextPresent?: boolean;
  readonly writeRequested?: boolean;
  readonly externalRuntimeRequested?: boolean;
}

export interface WhatsAppTenantAccessRepositoryOutputContract {
  readonly contactCandidates: readonly WhatsAppContactCandidate[];
  readonly billingAccess?: BillingClinicalAccessDecision;
  readonly rawPhoneAllowed: false;
  readonly rawMessageAllowed: false;
  readonly rawProviderPayloadAllowed: false;
  readonly paymentDataAllowed: false;
  readonly secretAllowed: false;
}

export interface WhatsAppTenantAccessRepositoryPlan {
  readonly version: typeof WHATSAPP_TENANT_ACCESS_REPOSITORY_CONTRACT_VERSION;
  readonly status: WhatsAppTenantAccessRepositoryStatus;
  readonly ready: boolean;
  readonly providerFree: true;
  readonly readOnly: true;
  readonly externalApiCalled: false;
  readonly databaseCalled: false;
  readonly writesAllowed: false;
  readonly repositoryMethod: "whatsappTenantAccessRepository.resolveAccessContext";
  readonly request: WhatsAppTenantAccessRepositoryReadRequest;
  readonly outputContract: WhatsAppTenantAccessRepositoryOutputContract;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly safeSummary: {
    readonly version: typeof WHATSAPP_TENANT_ACCESS_REPOSITORY_CONTRACT_VERSION;
    readonly status: WhatsAppTenantAccessRepositoryStatus;
    readonly ready: boolean;
    readonly lookupKind: WhatsAppTenantAccessLookupKind;
    readonly lookupValuePresent: boolean;
    readonly correlationPresent: boolean;
    readonly idempotencyHashPresent: boolean;
    readonly providerMessageHashPresent: boolean;
    readonly requestedCapability: ClinicalCapability;
    readonly includeContactCandidates: boolean;
    readonly includeBillingSnapshot: boolean;
    readonly includeClinicalProfile: boolean;
    readonly rawProviderPayloadPresent: boolean;
    readonly rawClinicalTextPresent: boolean;
    readonly rawLookupValueLogged: false;
    readonly rawContactLogged: false;
    readonly rawContentLogged: false;
    readonly rawPaymentLogged: false;
  };
}

export function planWhatsAppTenantAccessRepositoryRead(
  request: WhatsAppTenantAccessRepositoryReadRequest,
): WhatsAppTenantAccessRepositoryPlan {
  const status = resolveStatus(request);
  const ready = status === "ready_for_repository_read";

  return {
    version: WHATSAPP_TENANT_ACCESS_REPOSITORY_CONTRACT_VERSION,
    status,
    ready,
    providerFree: true,
    readOnly: true,
    externalApiCalled: false,
    databaseCalled: false,
    writesAllowed: false,
    repositoryMethod: "whatsappTenantAccessRepository.resolveAccessContext",
    request,
    outputContract: {
      contactCandidates: [],
      billingAccess: undefined,
      rawPhoneAllowed: false,
      rawMessageAllowed: false,
      rawProviderPayloadAllowed: false,
      paymentDataAllowed: false,
      secretAllowed: false,
    },
    requiredActions: buildRequiredActions(status),
    limitations: buildLimitations(status),
    safeSummary: {
      version: WHATSAPP_TENANT_ACCESS_REPOSITORY_CONTRACT_VERSION,
      status,
      ready,
      lookupKind: request.lookup.kind,
      lookupValuePresent: hasLookupValue(request.lookup),
      correlationPresent: Boolean(request.correlationId),
      idempotencyHashPresent: Boolean(request.idempotencyKeyHash),
      providerMessageHashPresent: Boolean(request.providerMessageIdHash),
      requestedCapability: request.requestedCapability,
      includeContactCandidates: request.includeContactCandidates,
      includeBillingSnapshot: request.includeBillingSnapshot,
      includeClinicalProfile: request.includeClinicalProfile,
      rawProviderPayloadPresent: request.rawProviderPayloadPresent === true,
      rawClinicalTextPresent: request.rawClinicalTextPresent === true,
      rawLookupValueLogged: false,
      rawContactLogged: false,
      rawContentLogged: false,
      rawPaymentLogged: false,
    },
  };
}

function resolveStatus(
  request: WhatsAppTenantAccessRepositoryReadRequest,
): WhatsAppTenantAccessRepositoryStatus {
  if (!hasLookupValue(request.lookup)) {
    return "blocked_missing_lookup";
  }

  if (!request.correlationId) {
    return "blocked_missing_correlation";
  }

  if (!request.idempotencyKeyHash) {
    return "blocked_missing_idempotency";
  }

  if (isUnsafeLookupValue(request.lookup.value ?? "")) {
    return "blocked_unsafe_lookup_value";
  }

  if (request.rawProviderPayloadPresent || request.rawClinicalTextPresent) {
    return "blocked_raw_payload";
  }

  if (request.writeRequested) {
    return "blocked_mutation_requested";
  }

  if (request.externalRuntimeRequested) {
    return "blocked_external_runtime_requested";
  }

  return "ready_for_repository_read";
}

function hasLookupValue(lookup: WhatsAppTenantAccessRepositoryLookup): boolean {
  return Boolean(lookup.value?.trim());
}

function isUnsafeLookupValue(value: string): boolean {
  const normalized = value.trim();

  if (!normalized) {
    return false;
  }

  return (
    normalized.length > 120 ||
    /^https?:\/\//iu.test(normalized) ||
    /bearer\s+/iu.test(normalized) ||
    /eyJ[A-Za-z0-9_-]{20,}/u.test(normalized) ||
    /-----BEGIN /u.test(normalized)
  );
}

function buildRequiredActions(
  status: WhatsAppTenantAccessRepositoryStatus,
): readonly string[] {
  switch (status) {
    case "ready_for_repository_read":
      return [];
    case "blocked_missing_lookup":
      return ["Provide a server-side WhatsApp sender lookup reference before repository read."];
    case "blocked_missing_correlation":
      return ["Attach a correlation id before resolving tenant access."];
    case "blocked_missing_idempotency":
      return ["Attach an idempotency key hash derived before repository read."];
    case "blocked_unsafe_lookup_value":
      return ["Replace unsafe lookup values with a server-only phone lookup or approved hash."];
    case "blocked_raw_payload":
      return ["Remove raw provider payload and raw clinical text before repository planning."];
    case "blocked_mutation_requested":
      return ["Use a separate audited command path for writes; this contract is read-only."];
    case "blocked_external_runtime_requested":
      return ["Keep repository planning provider-free; external provider calls are not allowed here."];
  }
}

function buildLimitations(
  status: WhatsAppTenantAccessRepositoryStatus,
): readonly string[] {
  const common = [
    "The repository method may return only DTO-safe contact candidates and billing/profile snapshots.",
    "It must not return raw phone, raw clinical text, raw provider payload, payment data or secrets.",
  ];

  if (status === "ready_for_repository_read") {
    return common;
  }

  return [
    ...common,
    "No WhatsApp access packet should be built from this repository plan until the blocker is resolved.",
  ];
}
