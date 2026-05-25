import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildCommercialFirstClientGoNoGoPacket,
  buildCommercialPaidPilotReadinessPacket,
  buildCommercialReadinessSnapshot,
  buildDefaultCommercialPaidPilotReadinessPacket,
} from "../../src/modules/commercial/index.js";
import { buildPilotConsentPacket } from "../../src/modules/onboarding/index.js";
import { buildOfficialWhatsAppNumberActivationPacket } from "../../src/modules/whatsapp/index.js";
import type { BillingClinicalAccessDecision } from "../../src/modules/billing/types.js";

const ALLOWED_ACCESS: BillingClinicalAccessDecision = {
  allowed: true,
  reason: "subscription_active",
  trialStatus: "converted",
  subscriptionStatus: "active",
  preserveHistory: true,
  allowBillingAccess: true,
  canViewHistory: true,
  canManageBilling: true,
  blockClinicalInteractions: false,
  requiredActions: [],
  limitations: [],
  auditSafeMetadata: {},
};

describe("commercial paid pilot readiness packet", () => {
  test("blocks default paid pilot execution while WhatsApp number is verified but not active", () => {
    const packet = buildDefaultCommercialPaidPilotReadinessPacket();

    assert.equal(packet.marker, "COMMERCIAL_PAID_PILOT_READINESS_PACKET_V1");
    assert.equal(packet.status, "blocked_until_whatsapp_number_active");
    assert.equal(packet.canOfferManualPaidPilot, false);
    assert.equal(packet.canCollectPaymentInApp, false);
    assert.equal(packet.canStartFirstPaidWhatsAppPilot, false);
    assert.equal(packet.publicSaleAllowed, false);
    assert.equal(packet.checkoutAllowed, false);
    assert.equal(packet.providerCostAllowed, false);
    assert.equal(packet.productionClinicalTrafficAllowed, false);
    assert.equal(packet.providerFree, true);
    assert.equal(packet.externalApiCalled, false);
    assert.ok(packet.assignedAgents.includes("clinical-safety-reviewer"));
    assert.ok(packet.blockedActions.includes("checkout Mercado Pago dentro do app"));
    assert.ok(packet.forbiddenData.some((item) => item.includes("token segredo")));
    assert.equal(JSON.stringify(packet).includes("WHATSAPP_ACCESS_TOKEN"), false);
    assert.equal(JSON.stringify(packet).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(packet).includes("+55"), false);
  });

  test("allows assisted paid pilot only after all mandatory gates are ready", () => {
    const packet = buildCommercialPaidPilotReadinessPacket({
      whatsappNumber: activeWhatsAppNumber(),
      consent: completeConsent(),
      firstClient: readyFirstClient(),
      manualPaymentPathReady: true,
      priceApprovedByUser: true,
      supportOwnerAssigned: true,
      credentialRotationComplete: true,
      clinicalLegalApprovalForRealUse: true,
      noOpenIncident: true,
    });

    assert.equal(packet.status, "ready_for_assisted_paid_pilot");
    assert.equal(packet.canOfferManualPaidPilot, true);
    assert.equal(packet.canStartFirstPaidWhatsAppPilot, true);
    assert.equal(packet.canCollectPaymentInApp, false);
    assert.equal(packet.checkoutAllowed, false);
    assert.equal(packet.providerCostAllowed, false);
    assert.equal(packet.productionClinicalTrafficAllowed, false);
    assert.equal(packet.safeSummary.blockedCheckCount, 0);
    assert.deepEqual(
      packet.checks.map((check) => check.status),
      ["ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready", "ready"],
    );
    assert.ok(packet.allowedActions.some((action) => action.includes("preco aprovado")));
    assert.equal(JSON.stringify(packet.safeSummary).includes("preco aprovado"), false);
  });

  test("blocks on consent before payment when WhatsApp is active", () => {
    const packet = buildCommercialPaidPilotReadinessPacket({
      whatsappNumber: activeWhatsAppNumber(),
      consent: buildPilotConsentPacket({
        acceptedDocumentIds: ["terms_of_use"],
        documentVersions: {
          terms_of_use: "terms-2026-05-25",
          privacy_policy: "privacy-2026-05-25",
          clinical_disclaimer: "clinical-2026-05-25",
          data_processing_consent: "data-2026-05-25",
          beta_notice: "beta-2026-05-25",
          support_processing_notice: "support-2026-05-25",
        },
      }),
      firstClient: readyFirstClient(),
      manualPaymentPathReady: true,
      priceApprovedByUser: true,
      supportOwnerAssigned: true,
      credentialRotationComplete: true,
      clinicalLegalApprovalForRealUse: true,
      noOpenIncident: true,
    });

    assert.equal(packet.status, "blocked_until_consent_acceptance");
    assert.equal(packet.canOfferManualPaidPilot, false);
    assert.equal(packet.canStartFirstPaidWhatsAppPilot, false);
    assert.equal(
      packet.checks.find((check) => check.id === "consent_ready")?.status,
      "blocked",
    );
  });

  test("blocks payment and cost decisions without user approval", () => {
    const packet = buildCommercialPaidPilotReadinessPacket({
      whatsappNumber: activeWhatsAppNumber(),
      consent: completeConsent(),
      firstClient: readyFirstClient(),
      manualPaymentPathReady: false,
      priceApprovedByUser: false,
      supportOwnerAssigned: true,
      credentialRotationComplete: true,
      clinicalLegalApprovalForRealUse: true,
      noOpenIncident: true,
    });

    assert.equal(packet.status, "blocked_until_payment_or_cost_approval");
    assert.equal(packet.canOfferManualPaidPilot, false);
    assert.equal(packet.canCollectPaymentInApp, false);
    assert.equal(packet.providerCostAllowed, false);
    assert.ok(packet.nextActions.some((action) => action.includes("Resolver: Pagamento manual")));
  });

  test("pauses immediately when an incident is open", () => {
    const packet = buildCommercialPaidPilotReadinessPacket({
      whatsappNumber: activeWhatsAppNumber(),
      consent: completeConsent(),
      firstClient: readyFirstClient(),
      manualPaymentPathReady: true,
      priceApprovedByUser: true,
      supportOwnerAssigned: true,
      credentialRotationComplete: true,
      clinicalLegalApprovalForRealUse: true,
      noOpenIncident: false,
    });

    assert.equal(packet.status, "paused_until_external_or_incident_review");
    assert.equal(packet.canStartFirstPaidWhatsAppPilot, false);
    assert.equal(
      packet.checks.find((check) => check.id === "no_open_incident")?.status,
      "blocked",
    );
  });
});

function activeWhatsAppNumber() {
  return buildOfficialWhatsAppNumberActivationPacket({
    phoneNumberIdConfigured: true,
    businessAccountIdConfigured: true,
    verifiedByCode: true,
    waMeConversationOpens: true,
    whatsappManagerListed: true,
    managerStatus: "ready",
    testedFromDifferentWhatsApp: true,
  });
}

function completeConsent() {
  return buildPilotConsentPacket({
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
}

function readyFirstClient() {
  const snapshot = buildCommercialReadinessSnapshot({
    whatsappPilotReady: true,
    whatsappSendEnabled: true,
    landingPublished: true,
    supportOwnerAssigned: true,
    manualTermsReady: true,
    netlifyPublicReleaseCheckPassed: true,
    credentialRotationComplete: true,
    numberActiveConfirmed: true,
    authRuntimeReady: true,
    organizationRuntimeReady: true,
    trialRuntimeReady: true,
    billingRuntimeReady: true,
    persistenceRuntimeReady: true,
    auditRuntimeReady: true,
    legalClinicalApproved: true,
    pilotActivationSteps: {
      beta_plan_approved: true,
      channel_defined: true,
      client_qualified: true,
      first_assisted_test_passed: true,
      profiles_validated: true,
      responsible_identified: true,
      review_scheduled: true,
      terms_accepted: true,
    },
    billingAccessDecision: ALLOWED_ACCESS,
  });

  return buildCommercialFirstClientGoNoGoPacket(snapshot);
}
