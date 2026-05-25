import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildDefaultOfficialWhatsAppReplyDiagnosticPacket,
  buildOfficialWhatsAppReplyDiagnosticPacket,
} from "../../src/modules/whatsapp/index.js";

describe("Official WhatsApp reply diagnostic packet", () => {
  test("blocks default live reply when deploy and Meta message gates are not proven", () => {
    const packet = buildDefaultOfficialWhatsAppReplyDiagnosticPacket();

    assert.equal(packet.version, "WHATSAPP_OFFICIAL_REPLY_DIAGNOSTIC_PACKET_V1");
    assert.equal(packet.status, "blocked_until_deploy_current");
    assert.equal(packet.providerFree, true);
    assert.equal(packet.externalApiCalled, false);
    assert.equal(packet.canExpectAutoReply, false);
    assert.equal(packet.canDebugAi, false);
    assert.equal(packet.rawPhoneLogged, false);
    assert.equal(packet.secretValuesLogged, false);
    assert.equal(packet.providerPayloadLogged, false);
    assert.ok(packet.likelyCauses.some((cause) => cause.includes("deploy publico")));
    assert.ok(packet.blockedActions.some((action) => action.includes("Nao depurar IA")));
    assert.equal(JSON.stringify(packet).includes("WHATSAPP_ACCESS_TOKEN"), false);
    assert.equal(JSON.stringify(packet).includes("+55"), false);
  });

  test("allows live reply test only after all transport and allow-list gates are ready", () => {
    const packet = buildOfficialWhatsAppReplyDiagnosticPacket({
      deployedStatusEndpointReachable: true,
      deployedStatusExposesPilotAllowList: true,
      numberActiveOnWhatsApp: true,
      metaMessagesSubscriptionEnabled: true,
      inboundMessageEventSeenInLogs: true,
      sendEnabled: true,
      outboundReady: true,
      pilotAllowListConfigured: true,
      testContactAllowed: true,
      noOpenIncident: true,
    });

    assert.equal(packet.status, "ready_for_live_reply_test");
    assert.equal(packet.canExpectAutoReply, true);
    assert.equal(packet.canDebugAi, false);
    assert.equal(packet.safeSummary.blockedCheckCount, 0);
    assert.deepEqual(
      packet.checks.map((check) => check.status),
      ["ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready"],
    );
  });

  test("blocks at Meta messages subscription before inbound event debugging", () => {
    const packet = buildOfficialWhatsAppReplyDiagnosticPacket({
      deployedStatusEndpointReachable: true,
      deployedStatusExposesPilotAllowList: true,
      numberActiveOnWhatsApp: true,
      metaMessagesSubscriptionEnabled: false,
      inboundMessageEventSeenInLogs: false,
      sendEnabled: true,
      outboundReady: true,
      pilotAllowListConfigured: true,
      testContactAllowed: true,
      noOpenIncident: true,
    });

    assert.equal(packet.status, "blocked_until_meta_messages_subscription");
    assert.equal(packet.canExpectAutoReply, false);
    assert.ok(packet.nextActions.some((action) => action.includes("subscribed em messages")));
  });

  test("blocks on allow-list when webhook and outbound gates are ready", () => {
    const packet = buildOfficialWhatsAppReplyDiagnosticPacket({
      deployedStatusEndpointReachable: true,
      deployedStatusExposesPilotAllowList: true,
      numberActiveOnWhatsApp: true,
      metaMessagesSubscriptionEnabled: true,
      inboundMessageEventSeenInLogs: true,
      sendEnabled: true,
      outboundReady: true,
      pilotAllowListConfigured: false,
      testContactAllowed: false,
      noOpenIncident: true,
    });

    assert.equal(packet.status, "blocked_until_pilot_allow_list");
    assert.equal(packet.canDebugAi, false);
    assert.ok(packet.likelyCauses.some((cause) => cause.includes("allow-list")));
    assert.equal(
      packet.checks.find((check) => check.id === "pilot_allow_list_configured")?.status,
      "blocked",
    );
  });

  test("pauses live reply test while incident or external review is open", () => {
    const packet = buildOfficialWhatsAppReplyDiagnosticPacket({
      deployedStatusEndpointReachable: true,
      deployedStatusExposesPilotAllowList: true,
      numberActiveOnWhatsApp: true,
      metaMessagesSubscriptionEnabled: true,
      inboundMessageEventSeenInLogs: true,
      sendEnabled: true,
      outboundReady: true,
      pilotAllowListConfigured: true,
      testContactAllowed: true,
      noOpenIncident: false,
    });

    assert.equal(packet.status, "paused_until_incident_or_external_review");
    assert.equal(packet.canExpectAutoReply, false);
    assert.equal(packet.canDebugAi, false);
    assert.equal(packet.checks.find((check) => check.id === "no_open_incident")?.status, "blocked");
  });
});
