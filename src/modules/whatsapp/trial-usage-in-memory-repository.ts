import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";
import {
  evaluateWhatsAppTrialUsageRepositoryContract,
  type WhatsAppTrialUsageRepositoryContractResult,
  type WhatsAppTrialUsageRepositoryEventCandidate,
  type WhatsAppTrialUsageRepositoryWriteRequest,
} from "./trial-usage-repository-contract.js";
import type { WhatsAppTrialUsageKind } from "./trial-usage-contract.js";

export const WHATSAPP_TRIAL_USAGE_IN_MEMORY_REPOSITORY_VERSION =
  "whatsapp_trial_usage_in_memory_repository_v1";

export type WhatsAppTrialUsageInMemoryRepositoryStatus =
  | "usage_event_appended"
  | "usage_event_skipped"
  | "duplicate_ignored"
  | "blocked_by_contract"
  | "blocked_counter_mismatch"
  | "blocked_trial_message_limit_reached";

export interface WhatsAppTrialUsageInMemoryState {
  readonly organizationId: OrganizationId;
  readonly trialAccountId: string;
  readonly messagesConsumed: number;
  readonly messageLimit: number;
  readonly eventCount: number;
  readonly lastConsumedAt?: ISODateTimeString;
}

export interface WhatsAppTrialUsageInMemoryEvent {
  readonly organizationId: OrganizationId;
  readonly trialAccountId: string;
  readonly actorUserId: UserId;
  readonly occurredAt: ISODateTimeString;
  readonly idempotencyKeyHash: string;
  readonly providerMessageIdHash?: string;
  readonly correlationId: string;
  readonly usageKind: WhatsAppTrialUsageKind;
  readonly counted: true;
  readonly quantity: 1;
  readonly previousCount: number;
  readonly nextCount: number;
  readonly messageLimit: number;
  readonly wouldReachMessageLimit: boolean;
  readonly metadataRedacted: WhatsAppTrialUsageRepositoryEventCandidate["metadataRedacted"];
}

export interface WhatsAppTrialUsageInMemoryRepositorySafeSummary {
  readonly version: typeof WHATSAPP_TRIAL_USAGE_IN_MEMORY_REPOSITORY_VERSION;
  readonly status: WhatsAppTrialUsageInMemoryRepositoryStatus;
  readonly organizationScoped: boolean;
  readonly trialAccountScoped: boolean;
  readonly actorScoped: boolean;
  readonly idempotencyHashPresent: boolean;
  readonly eventAppended: boolean;
  readonly counterUpdated: boolean;
  readonly duplicateIgnored: boolean;
  readonly databaseWritePerformed: false;
  readonly providerCallPerformed: false;
  readonly networkCallPerformed: false;
  readonly realDataAllowed: false;
  readonly productionAllowed: false;
  readonly rawClinicalDataStored: false;
  readonly rawProviderPayloadStored: false;
  readonly rawContactStored: false;
  readonly rawPaymentDataStored: false;
  readonly currentMessagesConsumed: number;
  readonly messageLimit: number;
  readonly eventCount: number;
}

export interface WhatsAppTrialUsageInMemoryAppendResult {
  readonly version: typeof WHATSAPP_TRIAL_USAGE_IN_MEMORY_REPOSITORY_VERSION;
  readonly status: WhatsAppTrialUsageInMemoryRepositoryStatus;
  readonly appended: boolean;
  readonly skipped: boolean;
  readonly duplicateIgnored: boolean;
  readonly counterUpdated: boolean;
  readonly canContinueLocally: boolean;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly state?: WhatsAppTrialUsageInMemoryState;
  readonly event?: WhatsAppTrialUsageInMemoryEvent;
  readonly contract: WhatsAppTrialUsageRepositoryContractResult;
  readonly safeSummary: WhatsAppTrialUsageInMemoryRepositorySafeSummary;
}

export interface WhatsAppTrialUsageInMemoryRepository {
  appendCountedUsageEvent(
    request: WhatsAppTrialUsageRepositoryWriteRequest,
  ): WhatsAppTrialUsageInMemoryAppendResult;
  getTrialState(input: {
    readonly organizationId: OrganizationId;
    readonly trialAccountId: string;
  }): WhatsAppTrialUsageInMemoryState | undefined;
  listEvents(input: {
    readonly organizationId: OrganizationId;
    readonly trialAccountId: string;
  }): readonly WhatsAppTrialUsageInMemoryEvent[];
}

interface MutableTrialState {
  organizationId: OrganizationId;
  trialAccountId: string;
  messagesConsumed: number;
  messageLimit: number;
  eventCount: number;
  lastConsumedAt?: ISODateTimeString;
}

export function createWhatsAppTrialUsageInMemoryRepository(input: {
  readonly initialStates?: readonly WhatsAppTrialUsageInMemoryState[];
} = {}): WhatsAppTrialUsageInMemoryRepository {
  const states = new Map<string, MutableTrialState>();
  const eventsByTrial = new Map<string, WhatsAppTrialUsageInMemoryEvent[]>();
  const idempotencyIndex = new Set<string>();

  for (const state of input.initialStates ?? []) {
    states.set(stateKey(state.organizationId, state.trialAccountId), {
      organizationId: state.organizationId,
      trialAccountId: state.trialAccountId,
      messagesConsumed: clampCount(state.messagesConsumed),
      messageLimit: clampLimit(state.messageLimit),
      eventCount: clampCount(state.eventCount),
      lastConsumedAt: state.lastConsumedAt,
    });
  }

  return {
    appendCountedUsageEvent(request) {
      const contract = evaluateWhatsAppTrialUsageRepositoryContract(request);

      if (contract.decision === "usage_repository_skipped") {
        const status =
          contract.skipReason === "duplicate_delivery"
            ? "duplicate_ignored"
            : "usage_event_skipped";

        return result({
          status,
          contract,
          state: maybeState(states, request),
          duplicateIgnored: status === "duplicate_ignored",
          requiredActions: contract.requiredActions,
          limitations: contract.limitations,
        });
      }

      if (!contract.writeContractReady || contract.eventCandidate === undefined) {
        return result({
          status: "blocked_by_contract",
          contract,
          state: maybeState(states, request),
          requiredActions: contract.requiredActions,
          limitations: contract.limitations,
        });
      }

      if (
        !request.organizationId ||
        !request.trialAccountId ||
        !request.actorUserId ||
        !request.idempotencyKeyHash ||
        !request.correlationId
      ) {
        return result({
          status: "blocked_by_contract",
          contract,
          state: maybeState(states, request),
          requiredActions: [
            ...contract.requiredActions,
            "Resolve organization, trial account, actor, idempotency and correlation before local usage persistence.",
          ],
          limitations: contract.limitations,
        });
      }

      if (idempotencyIndex.has(request.idempotencyKeyHash)) {
        return result({
          status: "duplicate_ignored",
          contract,
          state: readState(
            states,
            request.organizationId,
            request.trialAccountId,
            contract.eventCandidate,
          ),
          duplicateIgnored: true,
          requiredActions: [],
          limitations: [
            ...contract.limitations,
            "A repeated idempotency hash was ignored by the local repository.",
          ],
        });
      }

      const state = readState(
        states,
        request.organizationId,
        request.trialAccountId,
        contract.eventCandidate,
      );
      const expectedCurrentCount = normalizeCount(
        contract.eventCandidate.currentCount,
      );

      if (state.messagesConsumed !== expectedCurrentCount) {
        return result({
          status: "blocked_counter_mismatch",
          contract,
          state: freezeState(state),
          requiredActions: [
            "Re-read trial state before appending usage; the local counter and usage decision disagree.",
          ],
          limitations: contract.limitations,
        });
      }

      if (state.messagesConsumed >= state.messageLimit) {
        return result({
          status: "blocked_trial_message_limit_reached",
          contract,
          state: freezeState(state),
          requiredActions: [
            "Block new clinical usage and route the organization to subscription before processing another counted message.",
          ],
          limitations: contract.limitations,
        });
      }

      const previousCount = state.messagesConsumed;
      const nextCount = previousCount + 1;
      const event: WhatsAppTrialUsageInMemoryEvent = {
        organizationId: request.organizationId,
        trialAccountId: request.trialAccountId,
        actorUserId: request.actorUserId,
        occurredAt: request.occurredAt,
        idempotencyKeyHash: request.idempotencyKeyHash,
        providerMessageIdHash: request.providerMessageIdHash,
        correlationId: request.correlationId,
        usageKind: contract.eventCandidate.usageKind,
        counted: true,
        quantity: 1,
        previousCount,
        nextCount,
        messageLimit: state.messageLimit,
        wouldReachMessageLimit: nextCount >= state.messageLimit,
        metadataRedacted: contract.eventCandidate.metadataRedacted,
      };

      state.messagesConsumed = nextCount;
      state.eventCount += 1;
      state.lastConsumedAt = request.occurredAt;
      idempotencyIndex.add(request.idempotencyKeyHash);

      const key = stateKey(request.organizationId, request.trialAccountId);
      const trialEvents = eventsByTrial.get(key) ?? [];
      trialEvents.push(event);
      eventsByTrial.set(key, trialEvents);

      return result({
        status: "usage_event_appended",
        contract,
        state: freezeState(state),
        event,
        requiredActions: [],
        limitations: [
          ...contract.limitations,
          "This append is local in-memory only and is lost when the process restarts.",
        ],
      });
    },

    getTrialState(input) {
      const state = states.get(stateKey(input.organizationId, input.trialAccountId));
      return state ? freezeState(state) : undefined;
    },

    listEvents(input) {
      return [
        ...(eventsByTrial.get(stateKey(input.organizationId, input.trialAccountId)) ??
          []),
      ];
    },
  };
}

function readState(
  states: Map<string, MutableTrialState>,
  organizationId: OrganizationId,
  trialAccountId: string,
  eventCandidate: WhatsAppTrialUsageRepositoryEventCandidate,
): MutableTrialState {
  const key = stateKey(organizationId, trialAccountId);
  const existing = states.get(key);

  if (existing) {
    return existing;
  }

  const created: MutableTrialState = {
    organizationId,
    trialAccountId,
    messagesConsumed: normalizeCount(eventCandidate.currentCount),
    messageLimit: clampLimit(eventCandidate.messageLimit ?? 30),
    eventCount: 0,
  };
  states.set(key, created);
  return created;
}

function maybeState(
  states: Map<string, MutableTrialState>,
  request: WhatsAppTrialUsageRepositoryWriteRequest,
): WhatsAppTrialUsageInMemoryState | undefined {
  if (!request.organizationId || !request.trialAccountId) {
    return undefined;
  }

  const state = states.get(stateKey(request.organizationId, request.trialAccountId));
  return state ? freezeState(state) : undefined;
}

function result(input: {
  readonly status: WhatsAppTrialUsageInMemoryRepositoryStatus;
  readonly contract: WhatsAppTrialUsageRepositoryContractResult;
  readonly state?: WhatsAppTrialUsageInMemoryState;
  readonly event?: WhatsAppTrialUsageInMemoryEvent;
  readonly duplicateIgnored?: boolean;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
}): WhatsAppTrialUsageInMemoryAppendResult {
  const appended = input.status === "usage_event_appended";
  const duplicateIgnored = input.duplicateIgnored === true;
  const skipped =
    input.status === "usage_event_skipped" ||
    input.status === "duplicate_ignored";
  const state = input.state;

  return {
    version: WHATSAPP_TRIAL_USAGE_IN_MEMORY_REPOSITORY_VERSION,
    status: input.status,
    appended,
    skipped,
    duplicateIgnored,
    counterUpdated: appended,
    canContinueLocally:
      input.status !== "blocked_by_contract" &&
      input.status !== "blocked_counter_mismatch",
    requiredActions: uniqueStrings(input.requiredActions),
    limitations: uniqueStrings([
      ...input.limitations,
      "This repository is for local deterministic tests only; it is not production persistence.",
    ]),
    state,
    event: input.event,
    contract: input.contract,
    safeSummary: {
      version: WHATSAPP_TRIAL_USAGE_IN_MEMORY_REPOSITORY_VERSION,
      status: input.status,
      organizationScoped: Boolean(state?.organizationId),
      trialAccountScoped: Boolean(state?.trialAccountId),
      actorScoped: Boolean(input.event?.actorUserId),
      idempotencyHashPresent: Boolean(input.event?.idempotencyKeyHash),
      eventAppended: appended,
      counterUpdated: appended,
      duplicateIgnored,
      databaseWritePerformed: false,
      providerCallPerformed: false,
      networkCallPerformed: false,
      realDataAllowed: false,
      productionAllowed: false,
      rawClinicalDataStored: false,
      rawProviderPayloadStored: false,
      rawContactStored: false,
      rawPaymentDataStored: false,
      currentMessagesConsumed: state?.messagesConsumed ?? 0,
      messageLimit: state?.messageLimit ?? 30,
      eventCount: state?.eventCount ?? 0,
    },
  };
}

function freezeState(state: MutableTrialState): WhatsAppTrialUsageInMemoryState {
  return {
    organizationId: state.organizationId,
    trialAccountId: state.trialAccountId,
    messagesConsumed: state.messagesConsumed,
    messageLimit: state.messageLimit,
    eventCount: state.eventCount,
    lastConsumedAt: state.lastConsumedAt,
  };
}

function stateKey(organizationId: OrganizationId, trialAccountId: string): string {
  return `${organizationId}::${trialAccountId}`;
}

function normalizeCount(value: number | undefined): number {
  return clampCount(value ?? 0);
}

function clampCount(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  return Math.floor(value);
}

function clampLimit(value: number): number {
  if (!Number.isFinite(value) || value < 1) {
    return 30;
  }

  return Math.floor(value);
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
