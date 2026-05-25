import {
  createSafeMetadata,
  isForbiddenSafeMetadataKey,
  mergeSafeMetadata,
} from "../core/safe-metadata.js";
import type { SafeMetadataProfile } from "../core/safe-metadata.js";
import { createTenantScopedFingerprint } from "../core/tenant-scoped-hash.js";
import type { TenantScopedReferenceKind } from "../core/tenant-scoped-hash.js";
import type {
  BillingAuditSafeMetadata,
  BillingClinicalAccessDecision,
  BillingClinicalAccessReason,
  BillingIdempotencyDecision,
  BillingIdempotencyKey,
  BillingPlan,
  BillingPlanCode,
  BillingProvider,
  BillingProviderEvent,
  BillingProviderEventApplication,
  BillingProviderEventId,
  BillingProviderSubscriptionId,
  BillingStateTransitionOutcome,
  BillingSubscriptionSnapshot,
  BillingSubscriptionStatus,
  BillingTrialEvaluation,
  BillingTrialLimits,
  BillingTrialSnapshot,
  BillingTrialStatus,
} from "./types.js";

export const DEFAULT_BILLING_TRIAL_LIMITS: BillingTrialLimits = {
  maxDays: 7,
  maxCountedMessages: 30,
};

export const BILLING_BLOCKING_SUBSCRIPTION_STATUSES: readonly BillingSubscriptionStatus[] = [
  "pending_subscription",
  "past_due",
  "blocked",
  "canceled",
];

export const PROVIDER_FREE_BILLING_BOUNDARY = {
  mercadoPagoSdk: false,
  mercadoPagoApi: false,
  credentialsRequired: false,
  databaseRequired: false,
  deterministicOnly: true,
} as const;

export const BILLING_REFERENCE_SALT_VERSION = "provider_free_billing_reference_v1";
export const BILLING_REFERENCE_PROVIDER_FREE_SALT =
  "quick-vet-provider-free-billing-reference-contract";

const BILLING_SAFE_METADATA_ALLOWED_KEYS = [
  "access_allowed",
  "access_reason",
  "allow_billing_access",
  "billing_event",
  "block_clinical_interactions",
  "contract_mode",
  "converted_by_provider_event_id_hash",
  "counted_messages",
  "counted_messages_remaining",
  "delivery_attempt",
  "event_source",
  "event_type",
  "idempotency_key_hash",
  "idempotency_status",
  "inferred_action",
  "last_provider_event_action",
  "last_provider_event_id_hash",
  "next_status",
  "null_marker",
  "outcome",
  "payment_status",
  "preserve_history",
  "previous_status",
  "pricing_status",
  "provider",
  "provider_event_id_hash",
  "provider_free",
  "provider_payment_present",
  "provider_subscription_present",
  "retry_count",
  "signature_present",
  "subscription_status",
  "trial_active",
  "trial_status",
] as const;

const BILLING_SAFE_METADATA_PROFILE = {
  profileName: "billing_event_safe",
  allowedKeys: BILLING_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 120,
} as const satisfies SafeMetadataProfile<(typeof BILLING_SAFE_METADATA_ALLOWED_KEYS)[number]>;

export const INITIAL_BILLING_PLANS: readonly BillingPlan[] = [
  {
    code: "professional_monthly" as BillingPlanCode,
    displayName: "Profissional",
    provider: "mercado_pago",
    interval: "monthly",
    currency: "BRL",
    amountCents: 0,
    limits: {
      maxOrganizationMembers: 1,
      includedClinicalInteractions: 30,
      includedFileUploads: 10,
      storageMb: 512,
    },
    features: [
      "whatsapp_clinical_intake",
      "clinical_triage",
      "rag_evidence_support",
      "file_uploads",
      "audit_history",
      "billing_management",
    ],
    active: false,
    auditSafeMetadata: {
      pricing_status: "pending_commercial_decision",
      contract_mode: "provider_free",
    },
  },
  {
    code: "clinic_monthly" as BillingPlanCode,
    displayName: "Clinica",
    provider: "mercado_pago",
    interval: "monthly",
    currency: "BRL",
    amountCents: 0,
    limits: {
      maxOrganizationMembers: 8,
      includedClinicalInteractions: 300,
      includedFileUploads: 100,
      storageMb: 4096,
    },
    features: [
      "whatsapp_clinical_intake",
      "clinical_triage",
      "rag_evidence_support",
      "file_uploads",
      "audit_history",
      "multi_user_organization",
      "billing_management",
    ],
    active: false,
    auditSafeMetadata: {
      pricing_status: "pending_commercial_decision",
      contract_mode: "provider_free",
    },
  },
  {
    code: "hospital_monthly" as BillingPlanCode,
    displayName: "Hospital",
    provider: "mercado_pago",
    interval: "monthly",
    currency: "BRL",
    amountCents: 0,
    limits: {
      maxOrganizationMembers: 30,
      includedClinicalInteractions: 1500,
      includedFileUploads: 500,
      storageMb: 20480,
    },
    features: [
      "whatsapp_clinical_intake",
      "clinical_triage",
      "rag_evidence_support",
      "file_uploads",
      "audit_history",
      "multi_user_organization",
      "billing_management",
    ],
    active: false,
    auditSafeMetadata: {
      pricing_status: "pending_commercial_decision",
      contract_mode: "provider_free",
    },
  },
];

export function createBillingTrialSnapshot(input: {
  readonly organizationId: BillingTrialSnapshot["organizationId"];
  readonly startedAt?: BillingTrialSnapshot["startedAt"];
  readonly status?: BillingTrialStatus;
  readonly countedMessages?: number;
  readonly limits?: Partial<BillingTrialLimits>;
  readonly auditSafeMetadata?: BillingAuditSafeMetadata;
}): BillingTrialSnapshot {
  const limits = resolveBillingTrialLimits(input.limits);
  const countedMessages = normalizeCount(input.countedMessages ?? 0);
  const status = input.status ?? (input.startedAt ? "active" : "not_started");

  return {
    organizationId: input.organizationId,
    status,
    startedAt: input.startedAt,
    expiresAt: input.startedAt ? addDaysIso(input.startedAt, limits.maxDays) : undefined,
    dayLimit: limits.maxDays,
    messageLimit: limits.maxCountedMessages,
    countedMessages,
    auditSafeMetadata: input.auditSafeMetadata,
  };
}

export function evaluateBillingTrial(
  snapshot: BillingTrialSnapshot,
  now: NonNullable<BillingTrialSnapshot["startedAt"]>,
): BillingTrialEvaluation {
  const dayLimit = normalizePositiveInteger(snapshot.dayLimit, DEFAULT_BILLING_TRIAL_LIMITS.maxDays);
  const messageLimit = normalizePositiveInteger(
    snapshot.messageLimit,
    DEFAULT_BILLING_TRIAL_LIMITS.maxCountedMessages,
  );
  const countedMessages = normalizeCount(snapshot.countedMessages);

  if (!snapshot.startedAt || snapshot.status === "not_started") {
    return buildTrialEvaluation({
      status: "not_started",
      active: false,
      daysUsed: 0,
      countedMessages,
      countedMessagesRemaining: messageLimit - countedMessages,
      auditSafeMetadata: snapshot.auditSafeMetadata,
    });
  }

  const expiresAt = snapshot.expiresAt ?? addDaysIso(snapshot.startedAt, dayLimit);
  const daysUsed = calculateElapsedDays(snapshot.startedAt, now);
  const countedMessagesRemaining = Math.max(0, messageLimit - countedMessages);

  if (snapshot.status === "converted" || snapshot.status === "canceled") {
    return buildTrialEvaluation({
      status: snapshot.status,
      active: false,
      daysUsed,
      countedMessages,
      countedMessagesRemaining,
      expiresAt,
      auditSafeMetadata: snapshot.auditSafeMetadata,
    });
  }

  if (snapshot.status === "expired_by_days" || isAtOrAfter(now, expiresAt)) {
    return buildTrialEvaluation({
      status: "expired_by_days",
      active: false,
      daysUsed,
      countedMessages,
      countedMessagesRemaining,
      expiresAt,
      auditSafeMetadata: snapshot.auditSafeMetadata,
    });
  }

  if (snapshot.status === "expired_by_messages" || countedMessages >= messageLimit) {
    return buildTrialEvaluation({
      status: "expired_by_messages",
      active: false,
      daysUsed,
      countedMessages,
      countedMessagesRemaining,
      expiresAt,
      auditSafeMetadata: snapshot.auditSafeMetadata,
    });
  }

  return buildTrialEvaluation({
    status: "active",
    active: true,
    daysUsed,
    countedMessages,
    countedMessagesRemaining,
    expiresAt,
    auditSafeMetadata: snapshot.auditSafeMetadata,
  });
}

export function decideBillingClinicalAccess(input: {
  readonly subscription?: BillingSubscriptionSnapshot;
  readonly trial: BillingTrialSnapshot;
  readonly now: NonNullable<BillingTrialSnapshot["startedAt"]>;
}): BillingClinicalAccessDecision {
  const trialEvaluation = evaluateBillingTrial(input.trial, input.now);
  const subscription = input.subscription;

  if (!subscription) {
    if (trialEvaluation.active) {
      return buildClinicalAccessDecision({
        allowed: true,
        reason: "trial_active",
        trialStatus: trialEvaluation.status,
        requiredActions: [],
        limitations: ["Clinical access is running on the free trial allowance."],
      });
    }

    return buildClinicalAccessDecision({
      allowed: false,
      reason: getTrialBlockReason(trialEvaluation.status),
      trialStatus: trialEvaluation.status,
      requiredActions: getTrialRequiredActions(trialEvaluation.status),
      limitations: ["Clinical interactions stay blocked until trial is eligible or payment is approved."],
    });
  }

  if (subscription.status === "active") {
    return buildClinicalAccessDecision({
      allowed: true,
      reason: "subscription_active",
      subscriptionStatus: subscription.status,
      trialStatus: trialEvaluation.status,
      requiredActions: [],
      limitations: [
        "Paid subscription is active; trial limits do not block clinical interactions.",
      ],
    });
  }

  if (subscription.status === "pending_subscription") {
    return buildClinicalAccessDecision({
      allowed: false,
      reason: "subscription_pending",
      subscriptionStatus: subscription.status,
      trialStatus: trialEvaluation.status,
      requiredActions: ["Wait for an approved Mercado Pago payment event before starting clinical interactions."],
      limitations: ["Pending checkout keeps billing and history reachable but does not unlock clinical interactions."],
    });
  }

  if (subscription.status === "trialing") {
    if (trialEvaluation.active) {
      return buildClinicalAccessDecision({
        allowed: true,
        reason: "trial_active",
        subscriptionStatus: subscription.status,
        trialStatus: trialEvaluation.status,
        requiredActions: [],
        limitations: ["Subscription is trialing and the trial is still inside allowed limits."],
      });
    }

    return buildClinicalAccessDecision({
      allowed: false,
      reason: getTrialBlockReason(trialEvaluation.status),
      subscriptionStatus: subscription.status,
      trialStatus: trialEvaluation.status,
      requiredActions: getTrialRequiredActions(trialEvaluation.status),
      limitations: ["Trialing subscription blocks clinical interactions after the first trial limit is reached."],
    });
  }

  if (subscription.status === "past_due") {
    return buildClinicalAccessDecision({
      allowed: false,
      reason: "subscription_past_due",
      subscriptionStatus: subscription.status,
      trialStatus: trialEvaluation.status,
      requiredActions: ["Resolve payment before starting new clinical interactions."],
      limitations: ["Past-due billing blocks clinical interactions but preserves billing and history access."],
    });
  }

  if (subscription.status === "blocked") {
    return buildClinicalAccessDecision({
      allowed: false,
      reason: "subscription_blocked",
      subscriptionStatus: subscription.status,
      trialStatus: trialEvaluation.status,
      requiredActions: ["Restore billing status before starting new clinical interactions."],
      limitations: ["Blocked billing status denies new clinical interactions."],
    });
  }

  return buildClinicalAccessDecision({
    allowed: false,
    reason: "subscription_canceled",
    subscriptionStatus: subscription.status,
    trialStatus: trialEvaluation.status,
    requiredActions: ["Create or reactivate a subscription before starting new clinical interactions."],
    limitations: ["Canceled subscription denies new clinical interactions."],
  });
}

export function applyBillingProviderEvent(input: {
  readonly subscription: BillingSubscriptionSnapshot;
  readonly trial: BillingTrialSnapshot;
  readonly event: BillingProviderEvent;
  readonly processedIdempotencyKeys?: readonly BillingIdempotencyKey[];
  readonly now: NonNullable<BillingTrialSnapshot["startedAt"]>;
}): BillingProviderEventApplication {
  const idempotency = decideBillingEventIdempotency({
    event: input.event,
    processedIdempotencyKeys: input.processedIdempotencyKeys ?? [],
  });

  if (idempotency.status === "duplicate") {
    const accessDecision = decideBillingClinicalAccess({
      subscription: input.subscription,
      trial: input.trial,
      now: input.now,
    });

    return {
      accepted: false,
      outcome: "duplicate_ignored",
      idempotency,
      event: input.event,
      previousSubscription: input.subscription,
      nextSubscription: input.subscription,
      previousTrial: input.trial,
      nextTrial: input.trial,
      accessDecision,
      auditSafeMetadata: mergeBillingAuditSafeMetadata(idempotency.auditSafeMetadata, {
        outcome: "duplicate_ignored",
      }),
    };
  }

  if (isBillingProviderEventStale({ subscription: input.subscription, event: input.event })) {
    const accessDecision = decideBillingClinicalAccess({
      subscription: input.subscription,
      trial: input.trial,
      now: input.now,
    });

    return {
      accepted: false,
      outcome: "stale_ignored",
      idempotency: {
        ...idempotency,
        status: "ignored",
        reason: "Provider event occurred before the latest known subscription transition and must not mutate billing state.",
        auditSafeMetadata: mergeBillingAuditSafeMetadata(idempotency.auditSafeMetadata, {
          idempotency_status: "ignored",
          outcome: "stale_event_ignored",
        }),
      },
      event: input.event,
      previousSubscription: input.subscription,
      nextSubscription: input.subscription,
      previousTrial: input.trial,
      nextTrial: input.trial,
      accessDecision,
      auditSafeMetadata: mergeBillingAuditSafeMetadata(
        idempotency.auditSafeMetadata,
        input.event.auditSafeMetadata,
        {
          outcome: "stale_event_ignored",
          previous_status: input.subscription.status,
          access_allowed: accessDecision.allowed,
        },
      ),
    };
  }

  const nextSubscription = reduceSubscriptionByProviderEvent(input.subscription, input.event);
  const nextTrial = reduceTrialByProviderEvent(input.trial, input.event);
  const accessDecision = decideBillingClinicalAccess({
    subscription: nextSubscription,
    trial: nextTrial,
    now: input.now,
  });

  return {
    accepted: true,
    outcome: getTransitionOutcome(input.subscription, nextSubscription, input.event),
    idempotency: {
      ...idempotency,
      status: "processed",
      reason: "Provider event accepted once by deterministic idempotency contract.",
      auditSafeMetadata: mergeBillingAuditSafeMetadata(idempotency.auditSafeMetadata, {
        idempotency_status: "processed",
      }),
    },
    event: input.event,
    previousSubscription: input.subscription,
    nextSubscription,
    previousTrial: input.trial,
    nextTrial,
    accessDecision,
    auditSafeMetadata: mergeBillingAuditSafeMetadata(
      idempotency.auditSafeMetadata,
      input.event.auditSafeMetadata,
      {
        previous_status: input.subscription.status,
        next_status: nextSubscription.status,
        access_allowed: accessDecision.allowed,
      },
    ),
  };
}

export function isBillingProviderEventStale(input: {
  readonly subscription: BillingSubscriptionSnapshot;
  readonly event: BillingProviderEvent;
}): boolean {
  const eventTimestamp = input.event.occurredAt
    ? parseIsoTimestamp(input.event.occurredAt)
    : undefined;
  const latestSubscriptionTimestamp = getLatestKnownSubscriptionTransitionTimestamp(input.subscription);

  return (
    eventTimestamp !== undefined &&
    latestSubscriptionTimestamp !== undefined &&
    eventTimestamp < latestSubscriptionTimestamp
  );
}

export function decideBillingEventIdempotency(input: {
  readonly event: BillingProviderEvent;
  readonly processedIdempotencyKeys: readonly BillingIdempotencyKey[];
}): BillingIdempotencyDecision {
  const duplicate = input.processedIdempotencyKeys.includes(input.event.idempotencyKey);

  return {
    key: input.event.idempotencyKey,
    status: duplicate ? "duplicate" : "new",
    providerEventId: input.event.providerEventId,
    reason: duplicate
      ? "Provider event idempotency key was already processed; state must not change."
      : "Provider event idempotency key is new for this deterministic processing attempt.",
    auditSafeMetadata: {
      ...createBillingReferenceAuditMetadata({
        organizationId: input.event.organizationId,
        provider: input.event.provider,
        providerEventId: input.event.providerEventId,
        idempotencyKey: input.event.idempotencyKey,
      }),
      idempotency_status: duplicate ? "duplicate" : "new",
    },
  };
}

export function reduceSubscriptionByProviderEvent(
  subscription: BillingSubscriptionSnapshot,
  event: BillingProviderEvent,
): BillingSubscriptionSnapshot {
  const providerSubscriptionId = event.providerSubscriptionId ?? subscription.providerSubscriptionId;
  const amountCents = event.amountCents ?? subscription.amountCents;
  const currency = event.currency ?? subscription.currency;
  const planCode = event.planCode ?? subscription.planCode;
  const eventAt = event.occurredAt ?? event.receivedAt;
  const auditSafeMetadata = mergeBillingAuditSafeMetadata(
    subscription.auditSafeMetadata,
    event.auditSafeMetadata,
    createBillingAuditSafeMetadata({
      last_provider_event_action: event.action,
      last_provider_event_id_hash: buildBillingReferenceHash({
        organizationId: event.organizationId ?? subscription.organizationId,
        provider: event.provider,
        referenceKind: "provider_event",
        value: event.providerEventId,
      }),
    }),
  );

  if (event.action === "payment_approved" || event.action === "subscription_active") {
    return {
      ...subscription,
      providerSubscriptionId,
      amountCents,
      currency,
      planCode,
      status: "active",
      pastDueAt: undefined,
      blockedAt: undefined,
      canceledAt: undefined,
      lastPaymentApprovedAt: eventAt,
      auditSafeMetadata,
    };
  }

  if (event.action === "payment_pending") {
    return {
      ...subscription,
      providerSubscriptionId,
      amountCents,
      currency,
      planCode,
      status: subscription.status === "active" ? "active" : "pending_subscription",
      auditSafeMetadata,
    };
  }

  if (event.action === "payment_rejected" || event.action === "subscription_past_due") {
    return {
      ...subscription,
      providerSubscriptionId,
      amountCents,
      currency,
      planCode,
      status: keepTerminalStatus(subscription.status, "past_due"),
      pastDueAt: subscription.pastDueAt ?? eventAt,
      auditSafeMetadata,
    };
  }

  if (event.action === "subscription_blocked") {
    return {
      ...subscription,
      providerSubscriptionId,
      amountCents,
      currency,
      planCode,
      status: "blocked",
      blockedAt: subscription.blockedAt ?? eventAt,
      auditSafeMetadata,
    };
  }

  if (event.action === "subscription_canceled") {
    return {
      ...subscription,
      providerSubscriptionId,
      amountCents,
      currency,
      planCode,
      status: "canceled",
      canceledAt: subscription.canceledAt ?? eventAt,
      auditSafeMetadata,
    };
  }

  return {
    ...subscription,
    providerSubscriptionId,
    amountCents,
    currency,
    planCode,
    auditSafeMetadata,
  };
}

export function reduceTrialByProviderEvent(
  trial: BillingTrialSnapshot,
  event: BillingProviderEvent,
): BillingTrialSnapshot {
  if (event.action !== "payment_approved" && event.action !== "subscription_active") {
    return trial;
  }

  return {
    ...trial,
    status: "converted",
    convertedAt: trial.convertedAt ?? event.occurredAt ?? event.receivedAt,
    auditSafeMetadata: mergeBillingAuditSafeMetadata(trial.auditSafeMetadata, createBillingAuditSafeMetadata({
      trial_status: "converted",
      converted_by_provider_event_id_hash: buildBillingReferenceHash({
        organizationId: event.organizationId ?? trial.organizationId,
        provider: event.provider,
        referenceKind: "provider_event",
        value: event.providerEventId,
      }),
    })),
  };
}

export function createBillingReferenceAuditMetadata(input: {
  readonly organizationId?: BillingProviderEvent["organizationId"];
  readonly provider: BillingProvider;
  readonly providerEventId?: BillingProviderEventId;
  readonly idempotencyKey?: BillingIdempotencyKey;
}): BillingAuditSafeMetadata {
  return createBillingAuditSafeMetadata({
    provider: input.provider,
    provider_event_id_hash: buildBillingReferenceHash({
      organizationId: input.organizationId,
      provider: input.provider,
      referenceKind: "provider_event",
      value: input.providerEventId,
    }),
    idempotency_key_hash: buildBillingReferenceHash({
      organizationId: input.organizationId,
      provider: input.provider,
      referenceKind: "idempotency",
      value: input.idempotencyKey,
    }),
  });
}

function buildBillingReferenceHash(input: {
  readonly organizationId?: BillingProviderEvent["organizationId"];
  readonly provider: BillingProvider;
  readonly referenceKind: Extract<TenantScopedReferenceKind, "idempotency" | "provider_event">;
  readonly value?: unknown;
}): string | undefined {
  if (!input.organizationId || input.value === undefined) {
    return undefined;
  }

  return createTenantScopedFingerprint({
    organizationId: input.organizationId,
    referenceKind: input.referenceKind,
    value: {
      provider: input.provider,
      reference: input.value,
    },
    saltVersion: BILLING_REFERENCE_SALT_VERSION,
    saltMaterial: BILLING_REFERENCE_PROVIDER_FREE_SALT,
  }).value;
}

export function buildBillingIdempotencyKey(input: {
  readonly provider: BillingProvider;
  readonly providerEventId: string;
  readonly providerSubscriptionId?: string;
}): BillingIdempotencyKey {
  const eventPart = encodeIdPart(input.providerEventId);
  const subscriptionPart = input.providerSubscriptionId
    ? `:subscription:${encodeIdPart(input.providerSubscriptionId)}`
    : "";

  return `billing:${input.provider}:event:${eventPart}${subscriptionPart}` as BillingIdempotencyKey;
}

export function createProviderEventId(value: string): BillingProviderEventId {
  return encodeIdPart(value) as BillingProviderEventId;
}

export function createProviderSubscriptionId(value: string): BillingProviderSubscriptionId {
  return encodeIdPart(value) as BillingProviderSubscriptionId;
}

export function createBillingAuditSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): BillingAuditSafeMetadata {
  return createSafeMetadata(metadata, BILLING_SAFE_METADATA_PROFILE);
}

export function mergeBillingAuditSafeMetadata(
  ...entries: readonly (BillingAuditSafeMetadata | undefined)[]
): BillingAuditSafeMetadata {
  return mergeSafeMetadata(BILLING_SAFE_METADATA_PROFILE, ...entries);
}

export function isUnsafeAuditMetadataKey(key: string): boolean {
  return isForbiddenSafeMetadataKey(key, BILLING_SAFE_METADATA_PROFILE);
}

export function resolveBillingTrialLimits(limits?: Partial<BillingTrialLimits>): BillingTrialLimits {
  return {
    maxDays: normalizePositiveInteger(limits?.maxDays, DEFAULT_BILLING_TRIAL_LIMITS.maxDays),
    maxCountedMessages: normalizePositiveInteger(
      limits?.maxCountedMessages,
      DEFAULT_BILLING_TRIAL_LIMITS.maxCountedMessages,
    ),
  };
}

export function isSubscriptionClinicallyActive(status: BillingSubscriptionStatus): boolean {
  return status === "active";
}

export function isSubscriptionBlockingClinicalAccess(status: BillingSubscriptionStatus): boolean {
  return BILLING_BLOCKING_SUBSCRIPTION_STATUSES.includes(status);
}

function buildClinicalAccessDecision(input: {
  readonly allowed: boolean;
  readonly reason: BillingClinicalAccessReason;
  readonly subscriptionStatus?: BillingSubscriptionStatus;
  readonly trialStatus: BillingTrialStatus;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
}): BillingClinicalAccessDecision {
  return {
    allowed: input.allowed,
    reason: input.reason,
    subscriptionStatus: input.subscriptionStatus,
    trialStatus: input.trialStatus,
    preserveHistory: true,
    allowBillingAccess: true,
    canViewHistory: true,
    canManageBilling: true,
    blockClinicalInteractions: !input.allowed,
    requiredActions: input.requiredActions,
    limitations: input.limitations,
    auditSafeMetadata: createBillingAuditSafeMetadata({
      access_allowed: input.allowed,
      access_reason: input.reason,
      subscription_status: input.subscriptionStatus ?? "none",
      trial_status: input.trialStatus,
      preserve_history: true,
      allow_billing_access: true,
      block_clinical_interactions: !input.allowed,
    }),
  };
}

function buildTrialEvaluation(input: {
  readonly status: BillingTrialStatus;
  readonly active: boolean;
  readonly daysUsed: number;
  readonly countedMessages: number;
  readonly countedMessagesRemaining: number;
  readonly expiresAt?: BillingTrialEvaluation["expiresAt"];
  readonly auditSafeMetadata?: BillingAuditSafeMetadata;
}): BillingTrialEvaluation {
  return {
    status: input.status,
    active: input.active,
    daysUsed: input.daysUsed,
    countedMessages: input.countedMessages,
    countedMessagesRemaining: Math.max(0, input.countedMessagesRemaining),
    expiresAt: input.expiresAt,
    auditSafeMetadata: mergeBillingAuditSafeMetadata(input.auditSafeMetadata, {
      trial_status: input.status,
      trial_active: input.active,
      counted_messages: input.countedMessages,
      counted_messages_remaining: Math.max(0, input.countedMessagesRemaining),
    }),
  };
}

function getTrialBlockReason(status: BillingTrialStatus): BillingClinicalAccessReason {
  if (status === "expired_by_days") {
    return "trial_expired_by_days";
  }

  if (status === "expired_by_messages") {
    return "trial_expired_by_messages";
  }

  if (status === "converted" || status === "canceled") {
    return "subscription_missing";
  }

  return status === "active" ? "trial_active" : "trial_not_started";
}

function getTrialRequiredActions(status: BillingTrialStatus): readonly string[] {
  if (status === "expired_by_days" || status === "expired_by_messages") {
    return ["Open billing flow; preserve history and wait for approved payment before clinical access."];
  }

  return ["Start an eligible trial or activate a paid subscription before clinical access."];
}

function getTransitionOutcome(
  previous: BillingSubscriptionSnapshot,
  next: BillingSubscriptionSnapshot,
  event: BillingProviderEvent,
): BillingStateTransitionOutcome {
  if (previous.status === next.status && event.action === "subscription_updated") {
    return "updated";
  }

  if (previous.status === next.status) {
    return "no_change";
  }

  if (next.status === "active") {
    return "activated";
  }

  if (next.status === "pending_subscription") {
    return "pending_subscription";
  }

  if (next.status === "past_due") {
    return "past_due";
  }

  if (next.status === "blocked") {
    return "blocked";
  }

  return "canceled";
}

function keepTerminalStatus(
  currentStatus: BillingSubscriptionStatus,
  fallback: BillingSubscriptionStatus,
): BillingSubscriptionStatus {
  if (currentStatus === "blocked" || currentStatus === "canceled") {
    return currentStatus;
  }

  return fallback;
}

function getLatestKnownSubscriptionTransitionTimestamp(
  subscription: BillingSubscriptionSnapshot,
): number | undefined {
  const timestamps = [
    subscription.lastPaymentApprovedAt,
    subscription.pastDueAt,
    subscription.blockedAt,
    subscription.canceledAt,
  ]
    .map((value) => (value ? parseIsoTimestamp(value) : undefined))
    .filter((value): value is number => value !== undefined);

  if (timestamps.length === 0) {
    return undefined;
  }

  return Math.max(...timestamps);
}

function addDaysIso(
  value: NonNullable<BillingTrialSnapshot["startedAt"]>,
  days: number,
): NonNullable<BillingTrialSnapshot["expiresAt"]> {
  const timestamp = parseIsoTimestamp(value);
  const safeTimestamp = timestamp ?? 0;

  return new Date(safeTimestamp + days * 86_400_000).toISOString() as NonNullable<
    BillingTrialSnapshot["expiresAt"]
  >;
}

function calculateElapsedDays(
  startedAt: NonNullable<BillingTrialSnapshot["startedAt"]>,
  now: NonNullable<BillingTrialSnapshot["startedAt"]>,
): number {
  const startedAtMs = parseIsoTimestamp(startedAt);
  const nowMs = parseIsoTimestamp(now);

  if (startedAtMs === undefined || nowMs === undefined) {
    return 0;
  }

  return Math.max(0, Math.ceil((nowMs - startedAtMs) / 86_400_000));
}

function isAtOrAfter(
  value: NonNullable<BillingTrialSnapshot["startedAt"]>,
  comparison: NonNullable<BillingTrialSnapshot["startedAt"]>,
): boolean {
  const valueTimestamp = parseIsoTimestamp(value);
  const comparisonTimestamp = parseIsoTimestamp(comparison);

  if (valueTimestamp === undefined || comparisonTimestamp === undefined) {
    return false;
  }

  return valueTimestamp >= comparisonTimestamp;
}

function parseIsoTimestamp(value: string): number | undefined {
  const timestamp = Date.parse(value);

  return Number.isNaN(timestamp) ? undefined : timestamp;
}

function normalizePositiveInteger(value: number | undefined, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.max(1, Math.floor(value));
}

function normalizeCount(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.floor(value));
}

function encodeIdPart(value: string): string {
  return encodeURIComponent(value.trim()).replace(/%20/g, "+");
}
