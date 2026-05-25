import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildDefaultOfficialWhatsAppNumberActivationPacket,
  buildOfficialWhatsAppNumberActivationPacket,
} from "../../src/modules/whatsapp/index.js";

describe("Official WhatsApp number activation packet", () => {
  test("classifies Meta code verified but not reachable as verified_not_active", () => {
    const packet = buildDefaultOfficialWhatsAppNumberActivationPacket();

    assert.equal(packet.state, "verified_not_active");
    assert.equal(packet.providerFree, true);
    assert.equal(packet.externalApiCalled, false);
    assert.equal(packet.canTestWebhook, false);
    assert.equal(packet.canEnablePilotAutoReply, false);
    assert.equal(packet.rawPhoneLogged, false);
    assert.equal(packet.secretValuesLogged, false);
    assert.equal(packet.safeLog.waMeConversationOpens, false);
    assert.equal(packet.safeLog.rawPhoneIncluded, false);
    assert.equal(packet.safeLog.tokenIncluded, false);
    assert.equal(packet.safeLog.providerPayloadIncluded, false);
    assert.ok(
      packet.nextActions.some((action) =>
        action.includes("Resolver ativacao em WhatsApp Manager"),
      ),
    );
  });

  test("allows webhook test only after wa.me, WABA and manager status are ready", () => {
    const packet = buildOfficialWhatsAppNumberActivationPacket({
      phoneNumberIdConfigured: true,
      businessAccountIdConfigured: true,
      verifiedByCode: true,
      waMeConversationOpens: true,
      whatsappManagerListed: true,
      managerStatus: "ready",
      testedFromDifferentWhatsApp: true,
    });

    assert.equal(packet.state, "active_on_whatsapp_ready_for_webhook_test");
    assert.equal(packet.canTestWebhook, true);
    assert.equal(packet.canEnablePilotAutoReply, false);
    assert.deepEqual(
      packet.checks.map((check) => check.status),
      ["ready", "ready", "ready", "ready", "ready", "ready", "ready"],
    );
  });

  test("blocks when number is not connected to the expected WABA", () => {
    const packet = buildOfficialWhatsAppNumberActivationPacket({
      phoneNumberIdConfigured: false,
      businessAccountIdConfigured: false,
      verifiedByCode: true,
      waMeConversationOpens: true,
      whatsappManagerListed: false,
      managerStatus: "not_listed",
      testedFromDifferentWhatsApp: true,
    });

    assert.equal(packet.state, "blocked_until_number_added_to_waba");
    assert.equal(packet.canTestWebhook, false);
    assert.equal(packet.safeLog.phoneNumberIdConfigured, false);
    assert.equal(packet.safeLog.businessAccountIdConfigured, false);
    assert.equal(packet.safeLog.whatsappManagerListed, false);
  });

  test("keeps pending manager status blocked even with wa.me reachable", () => {
    const packet = buildOfficialWhatsAppNumberActivationPacket({
      phoneNumberIdConfigured: true,
      businessAccountIdConfigured: true,
      verifiedByCode: true,
      waMeConversationOpens: true,
      whatsappManagerListed: true,
      managerStatus: "pending",
      testedFromDifferentWhatsApp: true,
    });

    assert.equal(packet.state, "blocked_until_manager_status_ready");
    assert.equal(packet.canTestWebhook, false);
    assert.equal(
      packet.checks.find((check) => check.id === "manager_status_ready")?.status,
      "blocked",
    );
  });

  test("does not need or expose secrets, phone numbers, or provider payloads", () => {
    const packet = buildOfficialWhatsAppNumberActivationPacket({
      phoneNumberIdConfigured: true,
      businessAccountIdConfigured: true,
      verifiedByCode: false,
      waMeConversationOpens: undefined,
      whatsappManagerListed: true,
      managerStatus: "unknown",
      testedFromDifferentWhatsApp: false,
    });
    const serialized = JSON.stringify(packet);

    assert.equal(packet.providerFree, true);
    assert.equal(packet.safeLog.waMeReachabilityKnown, false);
    assert.equal(serialized.includes("+55"), false);
    assert.equal(serialized.includes("EAA"), false);
    assert.equal(serialized.includes("app_secret"), false);
    assert.equal(serialized.includes("rawPayload"), false);
    assert.equal(packet.safeLog.providerPayloadIncluded, false);
  });
});
