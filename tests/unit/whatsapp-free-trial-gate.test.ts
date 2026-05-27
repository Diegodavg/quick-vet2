import { describe, test } from "node:test";
import assert from "node:assert/strict";

import type { ISODateTimeString } from "../../src/modules/core/types.js";
import {
  WHATSAPP_FREE_TRIAL_LIMITS,
  activateWhatsAppPaidContact,
  activateWhatsAppPaidContactHash,
  buildWhatsAppMvpContactHash,
  consumeWhatsAppFreeTrial,
  createWhatsAppFreeTrialRecord,
  evaluateWhatsAppFreeTrial,
  parseWhatsAppPaidContactPlanCode,
  resolveAndConsumeWhatsAppMvpAccess,
} from "../../src/modules/whatsapp/index.js";

const NOW = "2026-05-27T12:00:00.000Z" as ISODateTimeString;

describe("WhatsApp free trial gate", () => {
  test("starts a free trial with 7 days and 30 counted messages", () => {
    const record = createWhatsAppFreeTrialRecord({
      contactHash: "contact_hash_fixture",
      now: NOW,
    });
    const decision = evaluateWhatsAppFreeTrial({ record, now: NOW });

    assert.equal(decision.allowed, true);
    assert.equal(decision.status, "active");
    assert.equal(decision.countedMessagesRemaining, WHATSAPP_FREE_TRIAL_LIMITS.maxCountedMessages);
    assert.equal(record.expiresAt, "2026-06-03T12:00:00.000Z");
    assert.equal(decision.safeSummary.rawContactLogged, false);
  });

  test("counts a user interaction before allowing the WhatsApp AI reply", () => {
    const record = createWhatsAppFreeTrialRecord({
      contactHash: "contact_hash_fixture",
      now: NOW,
    });
    const result = consumeWhatsAppFreeTrial({ record, now: NOW });

    assert.equal(result.decision.allowed, true);
    assert.equal(result.nextRecord.countedMessages, 1);
    assert.equal(result.decision.countedMessagesRemaining, 29);
  });

  test("blocks when the 30-message limit is reached", () => {
    const record = {
      ...createWhatsAppFreeTrialRecord({
        contactHash: "contact_hash_fixture",
        now: NOW,
      }),
      countedMessages: 30,
    };
    const result = consumeWhatsAppFreeTrial({ record, now: NOW });

    assert.equal(result.decision.allowed, false);
    assert.equal(result.decision.status, "expired_by_messages");
    assert.equal(result.nextRecord.countedMessages, 30);
  });

  test("blocks when the 7-day limit is reached", () => {
    const record = createWhatsAppFreeTrialRecord({
      contactHash: "contact_hash_fixture",
      now: NOW,
    });
    const decision = evaluateWhatsAppFreeTrial({
      record,
      now: "2026-06-03T12:00:00.000Z" as ISODateTimeString,
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.status, "expired_by_days");
  });

  test("activates a paid contact without exposing raw phone", async () => {
    const record = await activateWhatsAppPaidContact({
      contactPhone: "+55 44 99909-1148",
      planCode: "pro_monthly",
      activatedAt: NOW,
      providerSubscriptionId: "preapproval-subscription-fixture",
      trialStoreSalt: "unit-test-paid-contact-salt",
    });

    assert.equal(record.planCode, "pro_monthly");
    assert.equal(record.provider, "mercado_pago");
    assert.equal(record.source, "n8n_webhook");
    assert.equal(record.contactHash.includes("999091148"), false);
    assert.equal(record.providerSubscriptionHash?.includes("preapproval-subscription-fixture"), false);

    const access = await resolveAndConsumeWhatsAppMvpAccess({
      contactPhone: "5544999091148",
      now: NOW,
      paidContacts: [],
      trialStoreSalt: "unit-test-paid-contact-salt",
    });

    assert.equal(access.allowed, true);
    assert.equal(access.source, "paid_contact");
  });

  test("normalizes paid contact plan codes for n8n payloads", () => {
    assert.equal(parseWhatsAppPaidContactPlanCode("starter"), "starter_monthly");
    assert.equal(parseWhatsAppPaidContactPlanCode("starter_monthly"), "starter_monthly");
    assert.equal(parseWhatsAppPaidContactPlanCode("pro"), "pro_monthly");
    assert.equal(parseWhatsAppPaidContactPlanCode("pro_monthly"), "pro_monthly");
    assert.equal(parseWhatsAppPaidContactPlanCode("enterprise"), undefined);
  });

  test("activates a paid contact from a stored checkout contact hash", async () => {
    const contactHash = buildWhatsAppMvpContactHash({
      contactPhone: "5544999091148",
      salt: "unit-test-checkout-hash-salt",
    });
    const record = await activateWhatsAppPaidContactHash({
      contactHash,
      planCode: "starter_monthly",
      activatedAt: NOW,
      providerSubscriptionId: "preapproval-checkout-fixture",
      source: "checkout_intent",
      trialStoreSalt: "unit-test-checkout-hash-salt",
    });
    const access = await resolveAndConsumeWhatsAppMvpAccess({
      contactPhone: "5544999091148",
      now: NOW,
      paidContacts: [],
      trialStoreSalt: "unit-test-checkout-hash-salt",
    });

    assert.equal(record.source, "checkout_intent");
    assert.equal(access.allowed, true);
    assert.equal(access.source, "paid_contact");
  });
});
