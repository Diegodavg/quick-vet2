import type { ISODateTimeString, MediaKind, MessageDirection } from "./types.js";

export const DEFAULT_TRIAL_LIMITS = {
  maxDays: 7,
  maxCountedMessages: 30,
  countAssistantResponses: false,
} as const;

export type TrialEndReason = "not_started" | "active" | "expired_by_days" | "expired_by_messages";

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
    ...DEFAULT_TRIAL_LIMITS,
    ...limits,
  };
}

export function evaluateTrial(snapshot: TrialSnapshot, now: Date = new Date()): TrialEvaluation {
  const limits = resolveTrialLimits(snapshot.limits);

  if (!snapshot.startedAt) {
    return {
      active: false,
      reason: "not_started",
      daysUsed: 0,
      countedMessages: snapshot.countedMessages,
      countedMessagesRemaining: limits.maxCountedMessages,
    };
  }

  const startedAt = new Date(snapshot.startedAt);
  const elapsedMs = Math.max(0, now.getTime() - startedAt.getTime());
  const daysUsed = Math.ceil(elapsedMs / 86_400_000);
  const expiresAt = new Date(startedAt.getTime() + limits.maxDays * 86_400_000);
  const countedMessagesRemaining = Math.max(
    0,
    limits.maxCountedMessages - snapshot.countedMessages,
  );

  if (now.getTime() >= expiresAt.getTime()) {
    return {
      active: false,
      reason: "expired_by_days",
      daysUsed,
      countedMessages: snapshot.countedMessages,
      countedMessagesRemaining,
      expiresAt: expiresAt.toISOString() as ISODateTimeString,
    };
  }

  if (snapshot.countedMessages >= limits.maxCountedMessages) {
    return {
      active: false,
      reason: "expired_by_messages",
      daysUsed,
      countedMessages: snapshot.countedMessages,
      countedMessagesRemaining,
      expiresAt: expiresAt.toISOString() as ISODateTimeString,
    };
  }

  return {
    active: true,
    reason: "active",
    daysUsed,
    countedMessages: snapshot.countedMessages,
    countedMessagesRemaining,
    expiresAt: expiresAt.toISOString() as ISODateTimeString,
  };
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
