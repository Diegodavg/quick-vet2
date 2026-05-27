import type { ISODateTimeString } from "../core/types.js";

export const WHATSAPP_FREE_TRIAL_GATE_VERSION = "whatsapp_free_trial_gate_v1";

export const WHATSAPP_FREE_TRIAL_LIMITS = {
  maxDays: 7,
  maxCountedMessages: 30,
} as const;

export type WhatsAppFreeTrialStatus =
  | "active"
  | "expired_by_days"
  | "expired_by_messages";

export interface WhatsAppFreeTrialRecord {
  readonly contactHash: string;
  readonly startedAt: ISODateTimeString;
  readonly expiresAt: ISODateTimeString;
  readonly countedMessages: number;
  readonly lastInteractionAt?: ISODateTimeString;
}

export interface WhatsAppFreeTrialDecision {
  readonly version: typeof WHATSAPP_FREE_TRIAL_GATE_VERSION;
  readonly allowed: boolean;
  readonly status: WhatsAppFreeTrialStatus;
  readonly countedMessages: number;
  readonly countedMessagesRemaining: number;
  readonly expiresAt: ISODateTimeString;
  readonly shouldCountInteraction: boolean;
  readonly requiredActions: readonly string[];
  readonly safeSummary: {
    readonly version: typeof WHATSAPP_FREE_TRIAL_GATE_VERSION;
    readonly allowed: boolean;
    readonly status: WhatsAppFreeTrialStatus;
    readonly countedMessages: number;
    readonly countedMessagesRemaining: number;
    readonly rawContactLogged: false;
  };
}

export function createWhatsAppFreeTrialRecord(input: {
  readonly contactHash: string;
  readonly now: ISODateTimeString;
}): WhatsAppFreeTrialRecord {
  return {
    contactHash: input.contactHash,
    startedAt: input.now,
    expiresAt: addDaysIso(input.now, WHATSAPP_FREE_TRIAL_LIMITS.maxDays),
    countedMessages: 0,
  };
}

export function evaluateWhatsAppFreeTrial(input: {
  readonly record: WhatsAppFreeTrialRecord;
  readonly now: ISODateTimeString;
}): WhatsAppFreeTrialDecision {
  const countedMessages = normalizeCount(input.record.countedMessages);
  const countedMessagesRemaining = Math.max(
    0,
    WHATSAPP_FREE_TRIAL_LIMITS.maxCountedMessages - countedMessages,
  );
  const status = resolveStatus({
    countedMessages,
    expiresAt: input.record.expiresAt,
    now: input.now,
  });
  const allowed = status === "active";

  return {
    version: WHATSAPP_FREE_TRIAL_GATE_VERSION,
    allowed,
    status,
    countedMessages,
    countedMessagesRemaining,
    expiresAt: input.record.expiresAt,
    shouldCountInteraction: allowed,
    requiredActions: allowed
      ? []
      : ["Activate a paid subscription before sending non-emergency clinical AI replies."],
    safeSummary: {
      version: WHATSAPP_FREE_TRIAL_GATE_VERSION,
      allowed,
      status,
      countedMessages,
      countedMessagesRemaining,
      rawContactLogged: false,
    },
  };
}

export function consumeWhatsAppFreeTrial(input: {
  readonly record: WhatsAppFreeTrialRecord;
  readonly now: ISODateTimeString;
}): {
  readonly decision: WhatsAppFreeTrialDecision;
  readonly nextRecord: WhatsAppFreeTrialRecord;
} {
  const before = evaluateWhatsAppFreeTrial(input);

  if (!before.allowed) {
    return {
      decision: before,
      nextRecord: input.record,
    };
  }

  const nextRecord = {
    ...input.record,
    countedMessages: before.countedMessages + 1,
    lastInteractionAt: input.now,
  };

  return {
    decision: evaluateWhatsAppFreeTrial({
      record: nextRecord,
      now: input.now,
    }),
    nextRecord,
  };
}

function resolveStatus(input: {
  readonly countedMessages: number;
  readonly expiresAt: ISODateTimeString;
  readonly now: ISODateTimeString;
}): WhatsAppFreeTrialStatus {
  if (input.countedMessages >= WHATSAPP_FREE_TRIAL_LIMITS.maxCountedMessages) {
    return "expired_by_messages";
  }

  if (Date.parse(input.now) >= Date.parse(input.expiresAt)) {
    return "expired_by_days";
  }

  return "active";
}

function addDaysIso(value: ISODateTimeString, days: number): ISODateTimeString {
  return new Date(Date.parse(value) + days * 86_400_000).toISOString() as ISODateTimeString;
}

function normalizeCount(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.floor(value));
}
