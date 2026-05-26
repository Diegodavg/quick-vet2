import type { BillingClinicalAccessDecision } from "../billing/index.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";
import type { ClinicalCapability } from "../clinical-access/index.js";
import {
  buildDefaultWhatsAppTrialUsageRepositoryWriteRequest,
  evaluateWhatsAppTrialUsageRepositoryContract,
  type WhatsAppTrialUsageRepositoryContractResult,
} from "./trial-usage-repository-contract.js";
import {
  buildWhatsAppAccessPacket,
  type WhatsAppAccessPacket,
} from "./access-packet.js";
import {
  decideOfficialWhatsAppPilotContactAccess,
  resolveOfficialWhatsAppRuntimeConfig,
  type OfficialWhatsAppRuntimeSafeStatus,
} from "./official-cloud-api.js";
import {
  decideWhatsAppTrialUsage,
  type WhatsAppTrialUsageContractDecision,
  type WhatsAppTrialUsageKind,
} from "./trial-usage-contract.js";
import {
  planWhatsAppTenantAccessRepositoryRead,
  type WhatsAppTenantAccessRepositoryPlan,
} from "./tenant-access-repository-contract.js";
import {
  resolveWhatsAppContact,
  type WhatsAppContactCandidate,
} from "./contact-resolution.js";

export const WHATSAPP_RUNTIME_ACCESS_BRIDGE_VERSION =
  "whatsapp_runtime_access_bridge_v1";

export type WhatsAppRuntimeAccessBridgeStatus =
  | "dry_run_ready_counted"
  | "dry_run_ready_non_counted"
  | "dry_run_ready_send_disabled"
  | "blocked_provider_config"
  | "blocked_tenant_access_repository"
  | "blocked_access_packet"
  | "blocked_trial_usage_contract"
  | "blocked_trial_usage_repository"
  | "blocked_user_approval_required";

export interface WhatsAppRuntimeAccessBridgeInput {
  readonly officialStatus: OfficialWhatsAppRuntimeSafeStatus;
  readonly tenantAccessPlan: WhatsAppTenantAccessRepositoryPlan;
  readonly accessPacket: WhatsAppAccessPacket;
  readonly usageDecision: WhatsAppTrialUsageContractDecision;
  readonly usageRepositoryResult: WhatsAppTrialUsageRepositoryContractResult;
}

export interface WhatsAppRuntimeAccessBridge {
  readonly version: typeof WHATSAPP_RUNTIME_ACCESS_BRIDGE_VERSION;
  readonly status: WhatsAppRuntimeAccessBridgeStatus;
  readonly tenantDryRunReady: boolean;
  readonly controlledPilotReady: boolean;
  readonly realCustomerReady: false;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly safeSummary: {
    readonly version: typeof WHATSAPP_RUNTIME_ACCESS_BRIDGE_VERSION;
    readonly status: WhatsAppRuntimeAccessBridgeStatus;
    readonly providerProductionReady: boolean;
    readonly providerInboundReady: boolean;
    readonly providerOutboundReady: boolean;
    readonly sendEnabled: boolean;
    readonly tenantAccessReady: boolean;
    readonly accessPacketStatus: WhatsAppAccessPacket["status"];
    readonly usageDecisionStatus: WhatsAppTrialUsageContractDecision["status"];
    readonly usageRepositoryDecision: WhatsAppTrialUsageRepositoryContractResult["decision"];
    readonly usageCounted: boolean;
    readonly tenantDryRunReady: boolean;
    readonly controlledPilotReady: boolean;
    readonly realCustomerReady: false;
    readonly blockerCount: number;
    readonly rawContactLogged: false;
    readonly rawContentLogged: false;
    readonly rawProviderPayloadLogged: false;
    readonly rawPaymentLogged: false;
  };
  readonly projections: {
    readonly official: Pick<
      OfficialWhatsAppRuntimeSafeStatus,
      | "provider"
      | "graphApiVersion"
      | "inboundReady"
      | "outboundReady"
      | "productionReady"
      | "sendEnabled"
      | "pilotAllowedContactListConfigured"
      | "pilotAllowedContactCount"
      | "missingConfig"
    >;
    readonly tenantAccess: WhatsAppTenantAccessRepositoryPlan["safeSummary"];
    readonly access: WhatsAppAccessPacket["safeSummary"];
    readonly usage: WhatsAppTrialUsageContractDecision["safeSummary"];
    readonly repository: WhatsAppTrialUsageRepositoryContractResult["safeSummary"];
  };
}

export function buildWhatsAppRuntimeAccessBridge(
  input: WhatsAppRuntimeAccessBridgeInput,
): WhatsAppRuntimeAccessBridge {
  const status = resolveBridgeStatus(input);
  const blockerCount = countBlockers(input, status);
  const tenantDryRunReady =
    status === "dry_run_ready_counted" ||
    status === "dry_run_ready_non_counted" ||
    status === "dry_run_ready_send_disabled";
  const controlledPilotReady =
    tenantDryRunReady &&
    input.officialStatus.productionReady &&
    input.officialStatus.sendEnabled;
  const mustAskUserNow =
    status === "blocked_user_approval_required" ||
    input.usageRepositoryResult.mustAskUserNow;

  return {
    version: WHATSAPP_RUNTIME_ACCESS_BRIDGE_VERSION,
    status,
    tenantDryRunReady,
    controlledPilotReady,
    realCustomerReady: false,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    requiredActions: buildRequiredActions(input, status),
    limitations: buildLimitations(status),
    safeSummary: {
      version: WHATSAPP_RUNTIME_ACCESS_BRIDGE_VERSION,
      status,
      providerProductionReady: input.officialStatus.productionReady,
      providerInboundReady: input.officialStatus.inboundReady,
      providerOutboundReady: input.officialStatus.outboundReady,
      sendEnabled: input.officialStatus.sendEnabled,
      tenantAccessReady: input.tenantAccessPlan.ready,
      accessPacketStatus: input.accessPacket.status,
      usageDecisionStatus: input.usageDecision.status,
      usageRepositoryDecision: input.usageRepositoryResult.decision,
      usageCounted: input.usageDecision.counted,
      tenantDryRunReady,
      controlledPilotReady,
      realCustomerReady: false,
      blockerCount,
      rawContactLogged: false,
      rawContentLogged: false,
      rawProviderPayloadLogged: false,
      rawPaymentLogged: false,
    },
    projections: {
      official: {
        provider: input.officialStatus.provider,
        graphApiVersion: input.officialStatus.graphApiVersion,
        inboundReady: input.officialStatus.inboundReady,
        outboundReady: input.officialStatus.outboundReady,
        productionReady: input.officialStatus.productionReady,
        sendEnabled: input.officialStatus.sendEnabled,
        pilotAllowedContactListConfigured:
          input.officialStatus.pilotAllowedContactListConfigured,
        pilotAllowedContactCount: input.officialStatus.pilotAllowedContactCount,
        missingConfig: input.officialStatus.missingConfig,
      },
      tenantAccess: input.tenantAccessPlan.safeSummary,
      access: input.accessPacket.safeSummary,
      usage: input.usageDecision.safeSummary,
      repository: input.usageRepositoryResult.safeSummary,
    },
  };
}

export function buildDefaultWhatsAppRuntimeAccessBridge(input: {
  readonly officialStatus?: OfficialWhatsAppRuntimeSafeStatus;
  readonly requestedCapability?: ClinicalCapability;
  readonly usageKind?: WhatsAppTrialUsageKind;
} = {}): WhatsAppRuntimeAccessBridge {
  const officialStatus =
    input.officialStatus ?? resolveOfficialWhatsAppRuntimeConfig({}).safeStatus;
  const requestedCapability = input.requestedCapability ?? "triage";
  const organizationId = "org_whatsapp_runtime_bridge_demo" as OrganizationId;
  const actorUserId = "user_whatsapp_runtime_bridge_demo" as UserId;
  const trialAccountId = "trial_account_whatsapp_runtime_bridge_demo";
  const occurredAt = "2026-05-26T21:45:00.000Z" as ISODateTimeString;
  const correlationId = "correlation_whatsapp_runtime_bridge_demo";
  const idempotencyKeyHash = "qvhash_v1_idempotency_runtime_bridge_demo";
  const providerMessageIdHash = "qvhash_v1_provider_message_runtime_bridge_demo";
  const tenantAccessPlan = planWhatsAppTenantAccessRepositoryRead({
    lookup: {
      kind: "phone_lookup_hash",
      value: "qvhash_v1_phone_lookup_runtime_bridge_demo",
    },
    receivedAt: occurredAt,
    correlationId,
    idempotencyKeyHash,
    providerMessageIdHash,
    requestedCapability,
    includeContactCandidates: true,
    includeBillingSnapshot: true,
    includeClinicalProfile: true,
    rawProviderPayloadPresent: false,
    rawClinicalTextPresent: false,
    writeRequested: false,
    externalRuntimeRequested: false,
  });
  const contactResolution = resolveWhatsAppContact({
    contactPhone: "+55 (11) 90000-0000",
    candidates: [
      defaultVeterinarianCandidate({
        organizationId,
        actorUserId,
      }),
    ],
  });
  const billingAccess = defaultBillingAccess();
  const accessPacket = buildWhatsAppAccessPacket({
    replyable: true,
    pilotContactAccess: decideOfficialWhatsAppPilotContactAccess({
      contactPhone: "+55 (11) 90000-0000",
      allowedContacts: "5500000000000",
    }),
    contactResolution,
    billingAccess,
    requestedCapability,
    referral: {
      requiresImmediateReferral: false,
      source: "unknown",
      flags: [],
    },
  });
  const usageDecision = decideWhatsAppTrialUsage({
    organizationId,
    trialAccountId,
    actorUserId,
    idempotencyKeyHash,
    providerMessageIdHash,
    accessPacket,
    usageKind: input.usageKind ?? "USER_TEXT",
    direction: input.usageKind === "ASSISTANT_REPLY" ? "outbound" : "inbound",
    mediaKind: "text",
    isUserInitiated: input.usageKind !== "ASSISTANT_REPLY",
    isDuplicateDelivery: false,
    rawProviderPayloadPresent: false,
    rawClinicalTextPresent: false,
    currentCount: 1,
    messageLimit: 30,
  });
  const usageRepositoryResult = evaluateWhatsAppTrialUsageRepositoryContract({
    ...buildDefaultWhatsAppTrialUsageRepositoryWriteRequest(usageDecision),
    occurredAt,
    organizationId,
    trialAccountId,
    actorUserId,
    correlationId,
    idempotencyKeyHash,
    providerMessageIdHash,
  });

  return buildWhatsAppRuntimeAccessBridge({
    officialStatus,
    tenantAccessPlan,
    accessPacket,
    usageDecision,
    usageRepositoryResult,
  });
}

function resolveBridgeStatus(
  input: WhatsAppRuntimeAccessBridgeInput,
): WhatsAppRuntimeAccessBridgeStatus {
  if (!input.officialStatus.productionReady) {
    return "blocked_provider_config";
  }

  if (!input.tenantAccessPlan.ready) {
    return "blocked_tenant_access_repository";
  }

  if (
    input.accessPacket.status === "blocked_until_contact_resolution" ||
    input.accessPacket.status === "blocked_until_profile_or_membership" ||
    input.accessPacket.status === "blocked_until_subscription"
  ) {
    return "blocked_access_packet";
  }

  if (
    input.usageDecision.status === "blocked_missing_tenant_scope" ||
    input.usageDecision.status === "blocked_missing_idempotency" ||
    input.usageDecision.status === "blocked_raw_payload"
  ) {
    return "blocked_trial_usage_contract";
  }

  if (input.usageRepositoryResult.decision === "must_ask_user") {
    return "blocked_user_approval_required";
  }

  if (input.usageRepositoryResult.decision === "usage_repository_blocked") {
    return "blocked_trial_usage_repository";
  }

  if (!input.officialStatus.sendEnabled) {
    return "dry_run_ready_send_disabled";
  }

  if (input.usageRepositoryResult.decision === "usage_repository_skipped") {
    return "dry_run_ready_non_counted";
  }

  return "dry_run_ready_counted";
}

function countBlockers(
  input: WhatsAppRuntimeAccessBridgeInput,
  status: WhatsAppRuntimeAccessBridgeStatus,
): number {
  let count = 0;

  if (status.startsWith("blocked_")) {
    count += 1;
  }

  count += input.tenantAccessPlan.ready ? 0 : 1;
  count += input.accessPacket.requiredActions.length;
  count += input.usageDecision.requiredActions.length;
  count += input.usageRepositoryResult.blockers.length;

  return count;
}

function buildRequiredActions(
  input: WhatsAppRuntimeAccessBridgeInput,
  status: WhatsAppRuntimeAccessBridgeStatus,
): readonly string[] {
  const actions = [
    ...providerActions(input.officialStatus),
    ...input.tenantAccessPlan.requiredActions,
    ...input.accessPacket.requiredActions,
    ...input.usageDecision.requiredActions,
    ...input.usageRepositoryResult.requiredActions,
  ];

  if (status === "dry_run_ready_send_disabled") {
    actions.push("Enable WhatsApp real sending only after explicit cost and pilot approval.");
  }

  return uniqueStrings(actions);
}

function buildLimitations(
  status: WhatsAppRuntimeAccessBridgeStatus,
): readonly string[] {
  const common = [
    "This bridge exposes safe readiness summaries only; it does not persist trial usage.",
    "Broad sale remains blocked until real auth, database persistence, Mercado Pago recurrence, legal/LGPD and clinical approvals are complete.",
    "Raw contact, clinical content, provider payload and payment data must not be logged here.",
  ];

  if (status === "dry_run_ready_counted" || status === "dry_run_ready_non_counted") {
    return [
      ...common,
      "Controlled pilot can continue, but real customer readiness remains false.",
    ];
  }

  if (status === "dry_run_ready_send_disabled") {
    return [
      ...common,
      "Tenant dry-run is ready, but outbound WhatsApp sending is disabled by configuration.",
    ];
  }

  return [
    ...common,
    "Do not route customer clinical traffic through this bridge until blockers are resolved.",
  ];
}

function providerActions(
  status: OfficialWhatsAppRuntimeSafeStatus,
): readonly string[] {
  const actions: string[] = [];

  if (!status.productionReady) {
    actions.push("Complete official WhatsApp runtime configuration before live customer traffic.");
  }

  if (!status.sendEnabled) {
    actions.push("Keep WHATSAPP_SEND_ENABLED controlled by explicit cost approval.");
  }

  return actions;
}

function defaultVeterinarianCandidate(input: {
  readonly organizationId: OrganizationId;
  readonly actorUserId: UserId;
}): WhatsAppContactCandidate {
  return {
    contactId: "contact_whatsapp_runtime_bridge_demo",
    phoneNumber: "+55 (11) 90000-0000",
    organizationId: input.organizationId,
    userId: input.actorUserId,
    contactKind: "professional_user",
    organizationStatus: "active",
    membershipRole: "clinician",
    membershipStatus: "active",
    clinicalProfile: {
      type: "veterinarian",
      validationStatus: "approved",
      accessMode: "professional",
    },
  };
}

function defaultBillingAccess(): BillingClinicalAccessDecision {
  return {
    allowed: true,
    reason: "trial_active",
    subscriptionStatus: "trialing",
    trialStatus: "active",
    preserveHistory: true,
    allowBillingAccess: true,
    canViewHistory: true,
    canManageBilling: true,
    blockClinicalInteractions: false,
    requiredActions: [],
    limitations: ["Runtime bridge uses provider-free trial access until persistence is implemented."],
    auditSafeMetadata: {
      access_allowed: true,
      access_reason: "trial_active",
      trial_status: "active",
      provider_free: true,
    },
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
