import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildDefaultPilotConsentPacket,
  buildPilotConsentPacket,
} from "../../src/modules/onboarding/index.js";

describe("pilot consent packet", () => {
  test("keeps the default pilot consent packet provider-free and blocked until every consent is accepted", () => {
    const packet = buildDefaultPilotConsentPacket();

    assert.equal(packet.marker, "PILOT_CONSENT_PACKET_V1");
    assert.equal(packet.status, "blocked_until_required_acceptance");
    assert.equal(packet.canStartPilotAfterConsent, false);
    assert.equal(packet.providerFree, true);
    assert.equal(packet.realDataAllowed, false);
    assert.equal(packet.safeSummary.documentCount, 6);
    assert.equal(packet.safeSummary.missingDocumentCount, 4);
    assert.ok(packet.assignedAgents.includes("privacy-reviewer"));
    assert.ok(packet.assignedAgents.includes("clinical-safety-reviewer"));
    assert.ok(packet.forbiddenData.some((item) => item.includes("token segredo")));
    assert.equal(JSON.stringify(packet.safeSummary).includes("Termos de uso"), false);
    assert.equal(JSON.stringify(packet).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(packet).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("allows manual pilot consent only when every required document is accepted and versioned", () => {
    const packet = buildPilotConsentPacket({
      acceptedDocumentIds: [
        "terms_of_use",
        "privacy_policy",
        "clinical_disclaimer",
        "data_processing_consent",
        "beta_notice",
        "support_processing_notice",
      ],
      documentVersions: {
        terms_of_use: "terms-2026-05-25",
        privacy_policy: "privacy-2026-05-25",
        clinical_disclaimer: "clinical-2026-05-25",
        data_processing_consent: "data-2026-05-25",
        beta_notice: "beta-2026-05-25",
        support_processing_notice: "support-2026-05-25",
      },
    });

    assert.equal(packet.status, "ready_for_manual_acceptance");
    assert.equal(packet.canStartPilotAfterConsent, true);
    assert.equal(packet.safeSummary.missingDocumentCount, 0);
    assert.ok(packet.allowedManualRecords.includes("versao dos documentos aceitos"));
    assert.ok(packet.nextActions.some((action) => action.includes("Registrar aceite")));
    assert.equal(JSON.stringify(packet).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("blocks consent when any document version is missing even if it was accepted", () => {
    const packet = buildPilotConsentPacket({
      acceptedDocumentIds: [
        "terms_of_use",
        "privacy_policy",
        "clinical_disclaimer",
        "data_processing_consent",
        "beta_notice",
        "support_processing_notice",
      ],
      documentVersions: {
        terms_of_use: "terms-2026-05-25",
      },
    });

    assert.equal(packet.status, "blocked_until_document_versions");
    assert.equal(packet.canStartPilotAfterConsent, false);
    assert.ok(packet.nextActions.some((action) => action.includes("versao")));
    assert.equal(JSON.stringify(packet).includes("sk-proj-"), false);
  });
});
