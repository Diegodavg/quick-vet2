import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildDefaultWhatsAppTrialUsageRepositoryWriteRequest,
  createWhatsAppTrialUsageInMemoryRepository,
  decideWhatsAppTrialUsage,
  WHATSAPP_TRIAL_USAGE_IN_MEMORY_REPOSITORY_VERSION,
} from "../../src/modules/whatsapp/index.js";
import type {
  WhatsAppTrialUsageContractInput,
  WhatsAppTrialUsageRepositoryWriteRequest,
} from "../../src/modules/whatsapp/index.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_ID = "org_whatsapp_trial_in_memory_test" as OrganizationId;
const USER_ID = "user_whatsapp_trial_in_memory_test" as UserId;
const TRIAL_ACCOUNT_ID = "trial_account_whatsapp_trial_in_memory_test";

const RAW_PAYLOAD = "{\"entry\":[{\"changes\":[{\"value\":{\"messages\":[]}}]}]}";
const RAW_CLINICAL_TEXT = "raw clinical text must not be stored";

describe("WhatsApp trial usage in-memory repository", () => {
  test("appends a counted event and updates the local trial counter atomically", () => {
    const repository = createWhatsAppTrialUsageInMemoryRepository();
    const result = repository.appendCountedUsageEvent(
      validWriteRequest({
        currentCount: 29,
        idempotencyKeyHash: "qvhash_v1_in_memory_append_001",
      }),
    );

    assert.equal(result.version, WHATSAPP_TRIAL_USAGE_IN_MEMORY_REPOSITORY_VERSION);
    assert.equal(result.status, "usage_event_appended");
    assert.equal(result.appended, true);
    assert.equal(result.counterUpdated, true);
    assert.equal(result.event?.previousCount, 29);
    assert.equal(result.event?.nextCount, 30);
    assert.equal(result.event?.wouldReachMessageLimit, true);
    assert.equal(result.state?.messagesConsumed, 30);
    assert.equal(result.state?.eventCount, 1);
    assert.equal(result.safeSummary.databaseWritePerformed, false);
    assert.equal(result.safeSummary.providerCallPerformed, false);
    assert.equal(result.safeSummary.rawClinicalDataStored, false);
    assert.equal(result.safeSummary.rawProviderPayloadStored, false);
  });

  test("ignores repeated idempotency hashes without double counting", () => {
    const repository = createWhatsAppTrialUsageInMemoryRepository();
    const request = validWriteRequest({
      currentCount: 1,
      idempotencyKeyHash: "qvhash_v1_in_memory_duplicate_001",
    });

    const first = repository.appendCountedUsageEvent(request);
    const duplicate = repository.appendCountedUsageEvent(request);

    assert.equal(first.status, "usage_event_appended");
    assert.equal(first.state?.messagesConsumed, 2);
    assert.equal(duplicate.status, "duplicate_ignored");
    assert.equal(duplicate.duplicateIgnored, true);
    assert.equal(duplicate.counterUpdated, false);
    assert.equal(duplicate.state?.messagesConsumed, 2);
    assert.equal(
      repository.listEvents({
        organizationId: ORG_ID,
        trialAccountId: TRIAL_ACCOUNT_ID,
      }).length,
      1,
    );
  });

  test("skips non-counted assistant replies without creating usage events", () => {
    const repository = createWhatsAppTrialUsageInMemoryRepository();
    const result = repository.appendCountedUsageEvent(
      validWriteRequest({
        usageKind: "ASSISTANT_REPLY",
        direction: "outbound",
        isUserInitiated: false,
        idempotencyKeyHash: "qvhash_v1_in_memory_assistant_reply_001",
      }),
    );

    assert.equal(result.status, "usage_event_skipped");
    assert.equal(result.appended, false);
    assert.equal(result.counterUpdated, false);
    assert.equal(result.event, undefined);
    assert.equal(result.safeSummary.eventCount, 0);
  });

  test("blocks unsafe contract requests before local persistence", () => {
    const repository = createWhatsAppTrialUsageInMemoryRepository();
    const result = repository.appendCountedUsageEvent(
      validWriteRequest({
        rawProviderPayloadPresent: true,
        rawClinicalTextPresent: true,
        localEvidence: [RAW_PAYLOAD, RAW_CLINICAL_TEXT],
      }),
    );
    const serialized = JSON.stringify(result);

    assert.equal(result.status, "blocked_by_contract");
    assert.equal(result.appended, false);
    assert.equal(result.counterUpdated, false);
    assert.equal(result.event, undefined);
    assert.equal(serialized.includes(RAW_PAYLOAD), false);
    assert.equal(serialized.includes(RAW_CLINICAL_TEXT), false);
    assert.equal(result.safeSummary.rawProviderPayloadStored, false);
    assert.equal(result.safeSummary.rawClinicalDataStored, false);
  });

  test("blocks stale counter decisions before reaching the local event store", () => {
    const repository = createWhatsAppTrialUsageInMemoryRepository({
      initialStates: [
        {
          organizationId: ORG_ID,
          trialAccountId: TRIAL_ACCOUNT_ID,
          messagesConsumed: 12,
          messageLimit: 30,
          eventCount: 12,
        },
      ],
    });
    const result = repository.appendCountedUsageEvent(
      validWriteRequest({
        currentCount: 10,
        idempotencyKeyHash: "qvhash_v1_in_memory_counter_mismatch_001",
      }),
    );

    assert.equal(result.status, "blocked_counter_mismatch");
    assert.equal(result.appended, false);
    assert.equal(result.counterUpdated, false);
    assert.equal(result.state?.messagesConsumed, 12);
    assert.ok(
      result.requiredActions.some((action) =>
        action.includes("Re-read trial state"),
      ),
    );
  });

  test("blocks counted usage after the local trial message limit is reached", () => {
    const repository = createWhatsAppTrialUsageInMemoryRepository({
      initialStates: [
        {
          organizationId: ORG_ID,
          trialAccountId: TRIAL_ACCOUNT_ID,
          messagesConsumed: 30,
          messageLimit: 30,
          eventCount: 30,
        },
      ],
    });
    const result = repository.appendCountedUsageEvent(
      validWriteRequest({
        currentCount: 30,
        idempotencyKeyHash: "qvhash_v1_in_memory_limit_reached_001",
      }),
    );

    assert.equal(result.status, "blocked_trial_message_limit_reached");
    assert.equal(result.appended, false);
    assert.equal(result.counterUpdated, false);
    assert.equal(result.state?.messagesConsumed, 30);
    assert.equal(result.canContinueLocally, true);
  });
});

function validWriteRequest(input: {
  readonly currentCount?: number;
  readonly usageKind?: WhatsAppTrialUsageContractInput["usageKind"];
  readonly direction?: WhatsAppTrialUsageContractInput["direction"];
  readonly isUserInitiated?: boolean;
  readonly idempotencyKeyHash?: string;
  readonly rawProviderPayloadPresent?: boolean;
  readonly rawClinicalTextPresent?: boolean;
  readonly localEvidence?: readonly string[];
} = {}): WhatsAppTrialUsageRepositoryWriteRequest {
  const usageDecision = decideWhatsAppTrialUsage(validUsageInput(input));

  return {
    ...buildDefaultWhatsAppTrialUsageRepositoryWriteRequest(usageDecision),
    occurredAt: "2026-05-26T23:10:00.000Z" as ISODateTimeString,
    organizationId: ORG_ID,
    trialAccountId: TRIAL_ACCOUNT_ID,
    actorUserId: USER_ID,
    correlationId: "correlation_whatsapp_trial_in_memory_test",
    idempotencyKeyHash:
      input.idempotencyKeyHash ?? "qvhash_v1_in_memory_default",
    providerMessageIdHash: "qvhash_v1_in_memory_provider_message",
    rawProviderPayloadPresent: input.rawProviderPayloadPresent ?? false,
    rawClinicalTextPresent: input.rawClinicalTextPresent ?? false,
    localEvidence: input.localEvidence,
  };
}

function validUsageInput(input: {
  readonly currentCount?: number;
  readonly usageKind?: WhatsAppTrialUsageContractInput["usageKind"];
  readonly direction?: WhatsAppTrialUsageContractInput["direction"];
  readonly isUserInitiated?: boolean;
} = {}): WhatsAppTrialUsageContractInput {
  const usageKind = input.usageKind ?? "USER_TEXT";

  return {
    organizationId: ORG_ID,
    trialAccountId: TRIAL_ACCOUNT_ID,
    actorUserId: USER_ID,
    idempotencyKeyHash: "qvhash_v1_in_memory_default",
    providerMessageIdHash: "qvhash_v1_in_memory_provider_message",
    accessPacket: {
      status: "allowed_professional_ai",
      shouldCountTrialUsage: usageKind !== "ASSISTANT_REPLY",
      canRunClinicalAi: true,
      canRunAdvancedClinicalAi: true,
    },
    usageKind,
    direction: input.direction ?? "inbound",
    mediaKind: "text",
    isUserInitiated: input.isUserInitiated ?? true,
    isDuplicateDelivery: false,
    rawProviderPayloadPresent: false,
    rawClinicalTextPresent: false,
    currentCount: input.currentCount ?? 1,
    messageLimit: 30,
  };
}
