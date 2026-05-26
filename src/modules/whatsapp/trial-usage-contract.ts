import {
  classifyMessageConsumption,
  type MessageBillingCategory,
} from "../core/trial-policy.js";
import type {
  MediaKind,
  MessageDirection,
  OrganizationId,
  UserId,
} from "../core/types.js";
import type { WhatsAppAccessPacket } from "./access-packet.js";

export const WHATSAPP_TRIAL_USAGE_CONTRACT_VERSION =
  "whatsapp_trial_usage_contract_v1";

export type WhatsAppTrialUsageKind =
  | "USER_TEXT"
  | "USER_AUDIO"
  | "USER_IMAGE"
  | "USER_PDF"
  | "USER_FILE"
  | "USER_ASSISTANT_ACTION"
  | "ASSISTANT_REPLY"
  | "BILLING_NOTICE"
  | "EMERGENCY_REFERRAL"
  | "PROVIDER_STATUS"
  | "UNSUPPORTED_OR_BLOCKED";

export type WhatsAppTrialUsageStatus =
  | "ready_counted_usage"
  | "ready_non_counted_usage"
  | "duplicate_ignored"
  | "blocked_missing_tenant_scope"
  | "blocked_missing_idempotency"
  | "blocked_raw_payload";

export type WhatsAppTrialUsagePersistenceInstruction =
  | "persist_counted_event"
  | "optional_non_counted_audit_event"
  | "do_not_persist_duplicate"
  | "do_not_persist_blocked";

export interface WhatsAppTrialUsageContractInput {
  readonly organizationId?: OrganizationId;
  readonly trialAccountId?: string;
  readonly actorUserId?: UserId;
  readonly idempotencyKeyHash?: string;
  readonly providerMessageIdHash?: string;
  readonly accessPacket: Pick<
    WhatsAppAccessPacket,
    "status" | "shouldCountTrialUsage" | "canRunClinicalAi" | "canRunAdvancedClinicalAi"
  >;
  readonly usageKind: WhatsAppTrialUsageKind;
  readonly direction: MessageDirection;
  readonly mediaKind: MediaKind;
  readonly isUserInitiated: boolean;
  readonly isDuplicateDelivery?: boolean;
  readonly rawProviderPayloadPresent?: boolean;
  readonly rawClinicalTextPresent?: boolean;
  readonly currentCount?: number;
  readonly messageLimit?: number;
}

export interface WhatsAppTrialUsageContractDecision {
  readonly version: typeof WHATSAPP_TRIAL_USAGE_CONTRACT_VERSION;
  readonly status: WhatsAppTrialUsageStatus;
  readonly counted: boolean;
  readonly quantity: 0 | 1;
  readonly billingCategory: MessageBillingCategory;
  readonly persistenceInstruction: WhatsAppTrialUsagePersistenceInstruction;
  readonly currentCount?: number;
  readonly nextCount?: number;
  readonly messageLimit?: number;
  readonly wouldReachMessageLimit: boolean;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly auditSafeMetadata: {
    readonly usageKind: WhatsAppTrialUsageKind;
    readonly counted: boolean;
    readonly quantity: 0 | 1;
    readonly billingCategory: MessageBillingCategory;
    readonly status: WhatsAppTrialUsageStatus;
    readonly accessStatus: WhatsAppAccessPacket["status"];
    readonly direction: MessageDirection;
    readonly mediaKind: MediaKind;
    readonly idempotencyHashPresent: boolean;
    readonly providerMessageHashPresent: boolean;
    readonly currentCount?: number;
    readonly nextCount?: number;
    readonly messageLimit?: number;
    readonly rawClinicalTextLogged: false;
    readonly rawProviderPayloadLogged: false;
    readonly rawPaymentLogged: false;
  };
  readonly safeSummary: {
    readonly version: typeof WHATSAPP_TRIAL_USAGE_CONTRACT_VERSION;
    readonly status: WhatsAppTrialUsageStatus;
    readonly counted: boolean;
    readonly quantity: 0 | 1;
    readonly billingCategory: MessageBillingCategory;
    readonly persistenceInstruction: WhatsAppTrialUsagePersistenceInstruction;
    readonly wouldReachMessageLimit: boolean;
    readonly rawClinicalTextLogged: false;
    readonly rawProviderPayloadLogged: false;
    readonly rawContactLogged: false;
  };
}

export function decideWhatsAppTrialUsage(
  input: WhatsAppTrialUsageContractInput,
): WhatsAppTrialUsageContractDecision {
  if (input.rawProviderPayloadPresent || input.rawClinicalTextPresent) {
    return buildDecision({
      input,
      status: "blocked_raw_payload",
      counted: false,
      billingCategory: "free_operational_error",
      persistenceInstruction: "do_not_persist_blocked",
      requiredActions: ["Remove raw provider payload and raw clinical text before trial usage planning."],
      limitations: ["Trial usage metadata must never include raw clinical content or provider payload."],
    });
  }

  if (input.isDuplicateDelivery) {
    return buildDecision({
      input,
      status: "duplicate_ignored",
      counted: false,
      billingCategory: "ignored_duplicate",
      persistenceInstruction: "do_not_persist_duplicate",
      requiredActions: [],
      limitations: ["Duplicate provider deliveries must not consume trial allowance."],
    });
  }

  const messageConsumption = classifyMessageConsumption({
    direction: input.direction,
    mediaKind: input.mediaKind,
    isUserInitiated: input.isUserInitiated,
    isClinicalOrOperationalRequest: isClinicalOrOperationalUsage(input.usageKind),
    isSystemGenerated: isSystemGeneratedUsage(input.usageKind),
    isAssistantResponse: input.usageKind === "ASSISTANT_REPLY",
    isOperationalError: input.usageKind === "UNSUPPORTED_OR_BLOCKED",
  });
  const shouldCount =
    messageConsumption.shouldCount &&
    input.accessPacket.shouldCountTrialUsage &&
    input.usageKind !== "EMERGENCY_REFERRAL";

  if (!shouldCount) {
    return buildDecision({
      input,
      status: "ready_non_counted_usage",
      counted: false,
      billingCategory: messageConsumption.category,
      persistenceInstruction: "optional_non_counted_audit_event",
      requiredActions: [],
      limitations: [
        "Assistant replies, billing notices, provider statuses, blocked notices and safety-only emergency referrals do not consume trial quota.",
      ],
    });
  }

  if (!input.organizationId || !input.trialAccountId || !input.actorUserId) {
    return buildDecision({
      input,
      status: "blocked_missing_tenant_scope",
      counted: false,
      billingCategory: messageConsumption.category,
      persistenceInstruction: "do_not_persist_blocked",
      requiredActions: [
        "Resolve organization, trial account and actor user before counting WhatsApp trial usage.",
      ],
      limitations: ["Counted trial usage requires server-side tenant scope."],
    });
  }

  if (!input.idempotencyKeyHash) {
    return buildDecision({
      input,
      status: "blocked_missing_idempotency",
      counted: false,
      billingCategory: messageConsumption.category,
      persistenceInstruction: "do_not_persist_blocked",
      requiredActions: ["Attach an idempotency key hash before counting trial usage."],
      limitations: ["Provider retries must not create duplicate trial usage events."],
    });
  }

  return buildDecision({
    input,
    status: "ready_counted_usage",
    counted: true,
    billingCategory: messageConsumption.category,
    persistenceInstruction: "persist_counted_event",
    requiredActions: [],
    limitations: [
      "Persist the usage event and counter update atomically in the future repository implementation.",
    ],
  });
}

function buildDecision(input: {
  readonly input: WhatsAppTrialUsageContractInput;
  readonly status: WhatsAppTrialUsageStatus;
  readonly counted: boolean;
  readonly billingCategory: MessageBillingCategory;
  readonly persistenceInstruction: WhatsAppTrialUsagePersistenceInstruction;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
}): WhatsAppTrialUsageContractDecision {
  const quantity = input.counted ? 1 : 0;
  const currentCount = normalizeOptionalCount(input.input.currentCount);
  const messageLimit = normalizeOptionalCount(input.input.messageLimit);
  const nextCount = currentCount === undefined ? undefined : currentCount + quantity;
  const wouldReachMessageLimit =
    input.counted &&
    nextCount !== undefined &&
    messageLimit !== undefined &&
    nextCount >= messageLimit;

  return {
    version: WHATSAPP_TRIAL_USAGE_CONTRACT_VERSION,
    status: input.status,
    counted: input.counted,
    quantity,
    billingCategory: input.billingCategory,
    persistenceInstruction: input.persistenceInstruction,
    currentCount,
    nextCount,
    messageLimit,
    wouldReachMessageLimit,
    requiredActions: input.requiredActions,
    limitations: input.limitations,
    auditSafeMetadata: {
      usageKind: input.input.usageKind,
      counted: input.counted,
      quantity,
      billingCategory: input.billingCategory,
      status: input.status,
      accessStatus: input.input.accessPacket.status,
      direction: input.input.direction,
      mediaKind: input.input.mediaKind,
      idempotencyHashPresent: Boolean(input.input.idempotencyKeyHash),
      providerMessageHashPresent: Boolean(input.input.providerMessageIdHash),
      currentCount,
      nextCount,
      messageLimit,
      rawClinicalTextLogged: false,
      rawProviderPayloadLogged: false,
      rawPaymentLogged: false,
    },
    safeSummary: {
      version: WHATSAPP_TRIAL_USAGE_CONTRACT_VERSION,
      status: input.status,
      counted: input.counted,
      quantity,
      billingCategory: input.billingCategory,
      persistenceInstruction: input.persistenceInstruction,
      wouldReachMessageLimit,
      rawClinicalTextLogged: false,
      rawProviderPayloadLogged: false,
      rawContactLogged: false,
    },
  };
}

function isClinicalOrOperationalUsage(kind: WhatsAppTrialUsageKind): boolean {
  return (
    kind === "USER_TEXT" ||
    kind === "USER_AUDIO" ||
    kind === "USER_IMAGE" ||
    kind === "USER_PDF" ||
    kind === "USER_FILE" ||
    kind === "USER_ASSISTANT_ACTION"
  );
}

function isSystemGeneratedUsage(kind: WhatsAppTrialUsageKind): boolean {
  return (
    kind === "BILLING_NOTICE" ||
    kind === "EMERGENCY_REFERRAL" ||
    kind === "PROVIDER_STATUS" ||
    kind === "UNSUPPORTED_OR_BLOCKED"
  );
}

function normalizeOptionalCount(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value)) {
    return undefined;
  }

  return Math.max(0, Math.floor(value));
}
