import { describe, test } from "node:test";
import assert from "node:assert/strict";

import type { ISODateTimeString } from "../../src/modules/core/types.js";
import {
  WHATSAPP_FREE_TRIAL_LIMITS,
  consumeWhatsAppFreeTrial,
  createWhatsAppFreeTrialRecord,
  evaluateWhatsAppFreeTrial,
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
});
