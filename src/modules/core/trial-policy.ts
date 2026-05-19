import type { ISODateTimeString, MediaKind, MessageDirection, SubscriptionStatus } from "./types.js";

export const DEFAULT_TRIAL_LIMITS = {
  maxDays: 7,
  maxCountedMessages: 30,
  countAssistantResponses: false,
} as const;

export type TrialEndReason = "not_started" | "active" | "expired_by_days" | "expired_by_messages";

export type TrialClinicalAccessReason =
  | "paid_subscription_active"
  | "trial_active"
  | "trial_not_started"
  | "trial_expired_by_days"
  | "trial_expired_by_messages"
  | "subscription_blocked";

export type MessageBillingCategory =
  | "counted_user_interaction"
  | "counted_assistant_response"
  | "free_system_notice"
  | "free_assistant_response"
  | "free_operational_error"
  | "ignored_duplicate";

export interface TrialLimits {
  readonly maxDays: number;
  readonly maxCountedMessages: number;
  readonly countAssistantResponses: boolean;
}

export interface TrialSnapshot {
  readonly startedAt?: ISODateTimeString;
  readonly countedMessages: number;
  readonly limits?: Partial<TrialLimits>;
}

export interface TrialEvaluation {
  readonly active: boolean;
  readonly reason: TrialEndReason;
  readonly daysUsed: number;
  readonly countedMessages: number;
  readonly countedMessagesRemaining: number;
  readonly expiresAt?: ISODateTimeString;
}

export interface TrialClinicalAccessDecision {
  readonly allowed: boolean;
  readonly reason: TrialClinicalAccessReason;
  readonly evaluation: TrialEvaluation;
  readonly preserveHistory: true;
  readonly allowBillingAccess: true;
  readonly blockClinicalInteractions: boolean;
  readonly requiredActions: readonly string[];
  readonly warnings: readonly string[];
}

export interface MessageConsumptionInput {
  readonly direction: MessageDirection;
  readonly mediaKind: MediaKind;
  readonly isUserInitiated: boolean;
  readonly isClinicalOrOperationalRequest: boolean;
  readonly isSystemGenerated?: boolean;
  readonly isAssistantResponse?: boolean;
  readonly isOperationalError?: boolean;
  readonly isDuplicateDelivery?: boolean;
}

export interface MessageConsumptionDecision {
  readonly shouldCount: boolean;
  readonly category: MessageBillingCategory;
  readonly reason: string;
}

export function resolveTrialLimits(limits?: Partial<TrialLimits>): TrialLimits {
  return {
    maxDays: normalizePositiveInteger(limits?.maxDays, DEFAULT_TRIAL_LIMITS.maxDays),
    maxCountedMessages: normalizePositiveInteger(
      limits?.maxCountedMessages,
      DEFAULT_TRIAL_LIMITS.maxCountedMessages,
    ),
    countAssistantResponses: limits?.countAssistantResponses ?? DEFAULT_TRIAL_LIMITS.countAssistantResponses,
  };
}

export function evaluateTrial(snapshot: TrialSnapshot, now: Date = new Date()): TrialEvaluation {
  const limits = resolveTrialLimits(snapshot.limits);
  const countedMessages = normalizeCount(snapshot.countedMessages);

  if (!snapshot.startedAt) {
    return {
      active: false,
      reason: "not_started",
      daysUsed: 0,
      countedMessages,
      countedMessagesRemaining: limits.maxCountedMessages,
    };
  }

  const startedAt = new Date(snapshot.startedAt);
  const elapsedMs = Math.max(0, now.getTime() - startedAt.getTime());
  const daysUsed = Math.ceil(elapsedMs / 86_400_000);
  const expiresAt = getTrialExpiresAt(snapshot.startedAt, limits);
  const countedMessagesRemaining = Math.max(
    0,
    limits.maxCountedMessages - countedMessages,
  );

  if (now.getTime() >= expiresAt.getTime()) {
    return {
      active: false,
      reason: "expired_by_days",
      daysUsed,
      countedMessages,
      countedMessagesRemaining,
      expiresAt: expiresAt.toISOString() as ISODateTimeString,
    };
  }

  if (countedMessages >= limits.maxCountedMessages) {
    return {
      active: false,
      reason: "expired_by_messages",
      daysUsed,
      countedMessages,
      countedMessagesRemaining,
      expiresAt: expiresAt.toISOString() as ISODateTimeString,
    };
  }

  return {
    active: true,
    reason: "active",
    daysUsed,
    countedMessages,
    countedMessagesRemaining,
    expiresAt: expiresAt.toISOString() as ISODateTimeString,
  };
}

export function createTrialSnapshot(
  startedAt: ISODateTimeString,
  limits?: Partial<TrialLimits>,
): TrialSnapshot {
  return {
    startedAt,
    countedMessages: 0,
    limits,
  };
}

export function canStartTrial(snapshot: TrialSnapshot): boolean {
  return !snapshot.startedAt && normalizeCount(snapshot.countedMessages) === 0;
}

export function getTrialExpiresAt(
  startedAt: ISODateTimeString,
  limits?: Partial<TrialLimits>,
): Date {
  const resolvedLimits = resolveTrialLimits(limits);
  return new Date(new Date(startedAt).getTime() + resolvedLimits.maxDays * 86_400_000);
}

export function hasTrialExpiredByDays(snapshot: TrialSnapshot, now: Date = new Date()): boolean {
  return evaluateTrial(snapshot, now).reason === "expired_by_days";
}

export function hasTrialExpiredByMessages(snapshot: TrialSnapshot): boolean {
  const limits = resolveTrialLimits(snapshot.limits);
  return normalizeCount(snapshot.countedMessages) >= limits.maxCountedMessages;
}

export function recordTrialConsumption(
  snapshot: TrialSnapshot,
  decision: MessageConsumptionDecision,
): TrialSnapshot {
  return {
    ...snapshot,
    countedMessages: normalizeCount(snapshot.countedMessages) + (decision.shouldCount ? 1 : 0),
  };
}

export function decideTrialClinicalAccess(
  snapshot: TrialSnapshot,
  subscriptionStatus: SubscriptionStatus,
  now: Date = new Date(),
): TrialClinicalAccessDecision {
  const evaluation = evaluateTrial(snapshot, now);

  if (subscriptionStatus === "active") {
    return buildTrialAccessDecision(true, "paid_subscription_active", evaluation, [
      "Paid subscription is active; trial limits no longer block clinical interactions.",
    ]);
  }

  if (subscriptionStatus === "blocked" || subscriptionStatus === "past_due") {
    return buildTrialAccessDecision(false, "subscription_blocked", evaluation, [
      "Resolve billing status before new clinical interactions.",
    ]);
  }

  if (evaluation.active) {
    return buildTrialAccessDecision(true, "trial_active", evaluation, [
      "Trial is active until the first limit is reached: 7 days or 30 counted messages.",
    ]);
  }

  if (evaluation.reason === "not_started") {
    return buildTrialAccessDecision(false, "trial_not_started", evaluation, [
      "Activate trial during onboarding before clinical interactions.",
    ]);
  }

  if (evaluation.reason === "expired_by_days") {
    return buildTrialAccessDecision(false, "trial_expired_by_days", evaluation, [
      "Open billing flow; preserve history and block new clinical interactions until payment is approved.",
    ]);
  }

  return buildTrialAccessDecision(false, "trial_expired_by_messages", evaluation, [
    "Open billing flow; preserve history and block new clinical interactions until payment is approved.",
  ]);
}

export function classifyMessageConsumption(
  input: MessageConsumptionInput,
  options?: Pick<TrialLimits, "countAssistantResponses">,
): MessageConsumptionDecision {
  const countAssistantResponses =
    options?.countAssistantResponses ?? DEFAULT_TRIAL_LIMITS.countAssistantResponses;

  if (input.isDuplicateDelivery) {
    return {
      shouldCount: false,
      category: "ignored_duplicate",
      reason: "Duplicate provider deliveries must not consume trial allowance.",
    };
  }

  if (input.isOperationalError) {
    return {
      shouldCount: false,
      category: "free_operational_error",
      reason: "Operational error notices are not user value and should not be counted.",
    };
  }

  if (input.isSystemGenerated) {
    return {
      shouldCount: false,
      category: "free_system_notice",
      reason: "System notices such as onboarding, trial warnings, and blocks are free.",
    };
  }

  if (input.direction === "outbound" || input.isAssistantResponse) {
    if (countAssistantResponses && input.isAssistantResponse && input.isClinicalOrOperationalRequest) {
      return {
        shouldCount: true,
        category: "counted_assistant_response",
        reason:
          "Assistant response counting is enabled by policy override; this is not the default trial recommendation.",
      };
    }

    return {
      shouldCount: false,
      category: "free_assistant_response",
      reason:
        "Assistant responses should not count initially because safety follow-up questions can be necessary.",
    };
  }

  if (input.direction === "inbound" && input.isUserInitiated && input.isClinicalOrOperationalRequest) {
    return {
      shouldCount: true,
      category: "counted_user_interaction",
      reason:
        "User-originated text, audio, image, PDF, document, exam, report, or relevant request consumes trial allowance.",
    };
  }

  return {
    shouldCount: false,
    category: "free_system_notice",
    reason: "Message is not a relevant user-initiated request.",
  };
}

export function getTrialMessageCountingRecommendation(): string {
  return [
    "Count inbound user-originated interactions and received files.",
    "Do not count assistant replies, system notices, trial warnings, block notices, or operational errors initially.",
    "Track provider cost separately from trial allowance.",
  ].join(" ");
}

function buildTrialAccessDecision(
  allowed: boolean,
  reason: TrialClinicalAccessReason,
  evaluation: TrialEvaluation,
  requiredActions: readonly string[],
): TrialClinicalAccessDecision {
  return {
    allowed,
    reason,
    evaluation,
    preserveHistory: true,
    allowBillingAccess: true,
    blockClinicalInteractions: !allowed,
    requiredActions,
    warnings: [
      "Trial access is a local domain decision here; payment provider and database state must be checked by later adapters.",
    ],
  };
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
