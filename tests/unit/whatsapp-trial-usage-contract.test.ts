import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  decideWhatsAppTrialUsage,
  WHATSAPP_TRIAL_USAGE_CONTRACT_VERSION,
} from "../../src/modules/whatsapp/index.js";
import type {
  WhatsAppTrialUsageContractInput,
  WhatsAppTrialUsageKind,
} from "../../src/modules/whatsapp/index.js";
import type { OrganizationId, UserId } from "../../src/modules/core/types.js";

const ORG_ID = "org_whatsapp_trial_usage" as OrganizationId;
const USER_ID = "user_whatsapp_trial_usage" as UserId;

describe("WhatsApp trial usage contract", () => {
  test("counts one inbound user clinical interaction after access gates approve", () => {
    const decision = decideWhatsAppTrialUsage(
      validInput({
        usageKind: "USER_TEXT",
        mediaKind: "text",
        currentCount: 29,
        messageLimit: 30,
      }),
    );

    assert.equal(decision.version, WHATSAPP_TRIAL_USAGE_CONTRACT_VERSION);
    assert.equal(decision.status, "ready_counted_usage");
    assert.equal(decision.counted, true);
    assert.equal(decision.quantity, 1);
    assert.equal(decision.billingCategory, "counted_user_interaction");
    assert.equal(decision.persistenceInstruction, "persist_counted_event");
    assert.equal(decision.currentCount, 29);
    assert.equal(decision.nextCount, 30);
    assert.equal(decision.wouldReachMessageLimit, true);
    assert.equal(decision.auditSafeMetadata.idempotencyHashPresent, true);
    assert.equal(decision.auditSafeMetadata.rawClinicalTextLogged, false);
    assert.equal(JSON.stringify(decision).includes("Meu cachorro"), false);
  });

  test("does not count assistant replies billing notices provider statuses or emergency-only safety messages", () => {
    const freeKinds: readonly WhatsAppTrialUsageKind[] = [
      "ASSISTANT_REPLY",
      "BILLING_NOTICE",
      "PROVIDER_STATUS",
      "EMERGENCY_REFERRAL",
    ];

    for (const usageKind of freeKinds) {
      const decision = decideWhatsAppTrialUsage(
        validInput({
          usageKind,
          direction: usageKind === "ASSISTANT_REPLY" ? "outbound" : "inbound",
          mediaKind: "text",
          accessPacket: {
            status: usageKind === "EMERGENCY_REFERRAL"
              ? "emergency_referral_only"
              : "allowed_professional_ai",
            shouldCountTrialUsage: usageKind !== "EMERGENCY_REFERRAL",
            canRunClinicalAi: usageKind !== "EMERGENCY_REFERRAL",
            canRunAdvancedClinicalAi: usageKind !== "EMERGENCY_REFERRAL",
          },
        }),
      );

      assert.equal(decision.status, "ready_non_counted_usage", usageKind);
      assert.equal(decision.counted, false, usageKind);
      assert.equal(decision.quantity, 0, usageKind);
      assert.equal(decision.persistenceInstruction, "optional_non_counted_audit_event");
      assert.equal(decision.wouldReachMessageLimit, false);
    }
  });

  test("ignores duplicate deliveries without persistence or counter changes", () => {
    const decision = decideWhatsAppTrialUsage(
      validInput({
        isDuplicateDelivery: true,
        currentCount: 12,
        messageLimit: 30,
      }),
    );

    assert.equal(decision.status, "duplicate_ignored");
    assert.equal(decision.counted, false);
    assert.equal(decision.quantity, 0);
    assert.equal(decision.nextCount, 12);
    assert.equal(decision.persistenceInstruction, "do_not_persist_duplicate");
  });

  test("blocks counted usage when tenant scope or idempotency is missing", () => {
    const missingTenant = decideWhatsAppTrialUsage(
      validInput({
        organizationId: undefined,
      }),
    );
    const missingIdempotency = decideWhatsAppTrialUsage(
      validInput({
        idempotencyKeyHash: undefined,
      }),
    );

    assert.equal(missingTenant.status, "blocked_missing_tenant_scope");
    assert.equal(missingTenant.counted, false);
    assert.equal(missingTenant.persistenceInstruction, "do_not_persist_blocked");
    assert.ok(missingTenant.requiredActions.some((action) => action.includes("organization")));

    assert.equal(missingIdempotency.status, "blocked_missing_idempotency");
    assert.equal(missingIdempotency.counted, false);
    assert.ok(missingIdempotency.requiredActions.some((action) => action.includes("idempotency")));
  });

  test("blocks raw clinical text or provider payload before usage planning", () => {
    const rawPayload = decideWhatsAppTrialUsage(
      validInput({
        rawProviderPayloadPresent: true,
      }),
    );
    const rawClinicalText = decideWhatsAppTrialUsage(
      validInput({
        rawClinicalTextPresent: true,
      }),
    );

    assert.equal(rawPayload.status, "blocked_raw_payload");
    assert.equal(rawClinicalText.status, "blocked_raw_payload");
    assert.equal(rawPayload.counted, false);
    assert.equal(rawPayload.persistenceInstruction, "do_not_persist_blocked");
    assert.equal(rawPayload.auditSafeMetadata.rawProviderPayloadLogged, false);
    assert.equal(rawClinicalText.auditSafeMetadata.rawClinicalTextLogged, false);
  });
});

function validInput(
  overrides: Partial<WhatsAppTrialUsageContractInput> = {},
): WhatsAppTrialUsageContractInput {
  return {
    organizationId: ORG_ID,
    trialAccountId: "trial_account_whatsapp_usage",
    actorUserId: USER_ID,
    idempotencyKeyHash: "qvhash_v1_idempotency_whatsapp_usage",
    providerMessageIdHash: "qvhash_v1_provider_message_whatsapp_usage",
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
