import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildDefaultWhatsAppTrialUsageRepositoryWriteRequest,
  decideWhatsAppTrialUsage,
  evaluateWhatsAppTrialUsageRepositoryContract,
  WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_BOUNDARY,
  WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_VERSION,
} from "../../src/modules/whatsapp/index.js";
import type {
  WhatsAppTrialUsageContractInput,
  WhatsAppTrialUsageRepositoryBlockerCode,
  WhatsAppTrialUsageRepositoryWriteRequest,
} from "../../src/modules/whatsapp/index.js";
import type { OrganizationId, UserId } from "../../src/modules/core/types.js";

const ORG_ID = "org_whatsapp_trial_usage_repository_test" as OrganizationId;
const USER_ID = "user_whatsapp_trial_usage_repository_test" as UserId;

const RAW_PAYLOAD = "{\"entry\":[{\"message\":\"raw provider payload\"}]}";
const RAW_CLINICAL_TEXT = "tutor says dog is prostrate with severe pain";
const RAW_CONTACT = "5544999091148";
const RAW_PAYMENT = "mercado-pago-subscription-provider-payload";
const CREDENTIAL = "Bearer trial-usage-repository-token";

describe("WhatsApp trial usage repository contract", () => {
  test("keeps the repository contract provider-free and non-persistent", () => {
    assert.deepEqual(WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_BOUNDARY, {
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
    });
  });

  test("accepts a counted usage event candidate without writing to a database", () => {
    const usageDecision = decideWhatsAppTrialUsage(
      validUsageInput({
        currentCount: 29,
        messageLimit: 30,
      }),
    );
    const result = evaluateWhatsAppTrialUsageRepositoryContract(
      buildDefaultWhatsAppTrialUsageRepositoryWriteRequest(usageDecision),
    );

    assert.equal(result.version, WHATSAPP_TRIAL_USAGE_REPOSITORY_CONTRACT_VERSION);
    assert.equal(result.decision, "usage_repository_contract_ready");
    assert.equal(result.writeContractReady, true);
    assert.equal(result.writeNotNeeded, false);
    assert.equal(result.eventPersisted, false);
    assert.equal(result.counterUpdated, false);
    assert.equal(result.databaseWritePerformed, false);
    assert.equal(result.eventCandidate?.usageKind, "USER_TEXT");
    assert.equal(result.eventCandidate?.quantity, 1);
    assert.equal(result.eventCandidate?.currentCount, 29);
    assert.equal(result.eventCandidate?.nextCount, 30);
    assert.equal(result.eventCandidate?.wouldReachMessageLimit, true);
    assert.equal(result.eventCandidate?.counterUpdateAtomic, true);
    assert.equal(result.safeSummary.eventPersisted, false);
    assert.equal(result.safeSummary.rawClinicalDataIncluded, false);
  });

  test("skips assistant replies and duplicate deliveries without event candidates", () => {
    const assistantReply = evaluateWhatsAppTrialUsageRepositoryContract(
      buildDefaultWhatsAppTrialUsageRepositoryWriteRequest(
        decideWhatsAppTrialUsage(
          validUsageInput({
            usageKind: "ASSISTANT_REPLY",
            direction: "outbound",
          }),
        ),
      ),
    );
    const duplicate = evaluateWhatsAppTrialUsageRepositoryContract(
      buildDefaultWhatsAppTrialUsageRepositoryWriteRequest(
        decideWhatsAppTrialUsage(
          validUsageInput({
            isDuplicateDelivery: true,
          }),
        ),
      ),
    );

    assert.equal(assistantReply.decision, "usage_repository_skipped");
    assert.equal(assistantReply.writeNotNeeded, true);
    assert.equal(assistantReply.skipReason, "not_counted_usage");
    assert.equal(assistantReply.eventCandidate, undefined);

    assert.equal(duplicate.decision, "usage_repository_skipped");
    assert.equal(duplicate.writeNotNeeded, true);
    assert.equal(duplicate.skipReason, "duplicate_delivery");
    assert.equal(duplicate.eventCandidate, undefined);
  });

  test("blocks missing repository interface scope correlation idempotency metadata append and atomic counter requirements", () => {
    const result = evaluateWhatsAppTrialUsageRepositoryContract(
      validWriteRequest({
        repositoryInterfaceDeclared: false,
        organizationId: undefined,
        correlationId: undefined,
        idempotencyKeyHash: undefined,
        providerMessageIdHash: undefined,
        eventAppendOnly: false,
        metadataRedacted: false,
        atomicCounterUpdateDeclared: false,
      }),
    );

    assert.equal(result.decision, "usage_repository_blocked");
    assert.equal(result.writeContractReady, false);
    assert.equal(result.eventCandidate, undefined);
    for (const code of [
      "repository_interface_missing",
      "tenant_scope_missing",
      "correlation_id_missing",
      "idempotency_key_missing",
      "provider_message_hash_missing",
      "append_only_missing",
      "metadata_not_redacted",
      "atomic_counter_update_missing",
    ] satisfies readonly WhatsAppTrialUsageRepositoryBlockerCode[]) {
      assert.ok(result.blockers.some((item) => item.code === code), code);
    }
  });

  test("blocks unsafe evidence without echoing payload clinical contact payment or credential values", () => {
    const result = evaluateWhatsAppTrialUsageRepositoryContract(
      validWriteRequest({
        rawProviderPayloadPresent: true,
        rawClinicalTextPresent: true,
        rawContactPresent: true,
        rawPaymentDataPresent: true,
        localEvidence: [
          RAW_PAYLOAD,
          RAW_CLINICAL_TEXT,
          RAW_CONTACT,
          RAW_PAYMENT,
          CREDENTIAL,
        ],
      }),
    );
    const serialized = JSON.stringify(result);

    assert.equal(result.decision, "usage_repository_blocked");
    for (const code of [
      "raw_payload_included",
      "raw_clinical_data_included",
      "raw_contact_included",
      "raw_payment_data_included",
    ] satisfies readonly WhatsAppTrialUsageRepositoryBlockerCode[]) {
      assert.ok(result.blockers.some((item) => item.code === code), code);
    }
    for (const unsafe of [
      RAW_PAYLOAD,
      RAW_CLINICAL_TEXT,
      RAW_CONTACT,
      RAW_PAYMENT,
      CREDENTIAL,
    ]) {
      assert.equal(serialized.includes(unsafe), false);
    }
    assert.equal(result.safeSummary.localEvidenceCount, 5);
    assert.equal(result.safeSummary.rawProviderPayloadIncluded, false);
    assert.equal(result.safeSummary.rawContactIncluded, false);
  });

  test("blocks provider database prisma and external runtime requests", () => {
    const result = evaluateWhatsAppTrialUsageRepositoryContract(
      validWriteRequest({
        providerBackedRequested: true,
        databaseWriteRequested: true,
        prismaRequested: true,
        externalRuntimeRequested: true,
      }),
    );

    assert.equal(result.decision, "usage_repository_blocked");
    for (const code of [
      "provider_backed_requested",
      "database_write_requested",
      "prisma_requested",
      "external_runtime_requested",
    ] satisfies readonly WhatsAppTrialUsageRepositoryBlockerCode[]) {
      assert.ok(result.blockers.some((item) => item.code === code), code);
    }
    assert.equal(result.eventPersisted, false);
    assert.equal(result.counterUpdated, false);
    assert.equal(result.databaseWritePerformed, false);
  });

  test("asks before cost credentials real data or production usage writes", () => {
    const result = evaluateWhatsAppTrialUsageRepositoryContract(
      validWriteRequest({
        costApprovalRequired: true,
        realDataRequested: true,
        productionUseRequested: true,
      }),
    );

    assert.equal(result.decision, "must_ask_user");
    assert.equal(result.mustAskUserNow, true);
    assert.equal(result.canContinueLocally, false);
    assert.equal(result.writeContractReady, false);
    assert.equal(result.eventCandidate, undefined);
    assert.ok(result.blockers.some((item) => item.code === "cost_or_credentials_required"));
    assert.ok(result.blockers.some((item) => item.code === "real_data_requested"));
    assert.ok(result.blockers.some((item) => item.code === "production_requested"));
  });
});

function validWriteRequest(
  overrides: Partial<WhatsAppTrialUsageRepositoryWriteRequest> = {},
): WhatsAppTrialUsageRepositoryWriteRequest {
  return {
    ...buildDefaultWhatsAppTrialUsageRepositoryWriteRequest(
      decideWhatsAppTrialUsage(validUsageInput()),
    ),
    occurredAt: "2026-05-26T21:30:00.000Z" as WhatsAppTrialUsageRepositoryWriteRequest["occurredAt"],
    organizationId: ORG_ID,
    actorUserId: USER_ID,
    ...overrides,
  };
}

function validUsageInput(
  overrides: Partial<WhatsAppTrialUsageContractInput> = {},
): WhatsAppTrialUsageContractInput {
  return {
    organizationId: ORG_ID,
    trialAccountId: "trial_account_whatsapp_usage_repository_test",
    actorUserId: USER_ID,
    idempotencyKeyHash: "qvhash_v1_idempotency_whatsapp_usage_repository_test",
    providerMessageIdHash: "qvhash_v1_provider_message_whatsapp_usage_repository_test",
    accessPacket: {
      status: "allowed_professional_ai",
      shouldCountTrialUsage: true,
      canRunClinicalAi: true,
      canRunAdvancedClinicalAi: true,
    },
    usageKind: "USER_TEXT",
    direction: "inbound",
    mediaKind: "text",
    isUserInitiated: true,
    isDuplicateDelivery: false,
    rawProviderPayloadPresent: false,
    rawClinicalTextPresent: false,
    currentCount: 1,
    messageLimit: 30,
    ...overrides,
  };
}
