import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildWhatsAppAccessPacket,
  decideOfficialWhatsAppPilotContactAccess,
  resolveWhatsAppContact,
  WHATSAPP_ACCESS_PACKET_VERSION,
} from "../../src/modules/whatsapp/index.js";
import type { BillingClinicalAccessDecision } from "../../src/modules/billing/index.js";
import type { OrganizationId, UserId } from "../../src/modules/core/types.js";
import type { ClinicalCapability } from "../../src/modules/clinical-access/index.js";
import type { WhatsAppContactCandidate } from "../../src/modules/whatsapp/index.js";

const ORG_ID = "org_whatsapp_access_packet" as OrganizationId;
const USER_ID = "user_whatsapp_access_packet" as UserId;
const PHONE = "+55 (44) 99909-1148";

describe("WhatsApp access packet", () => {
  test("allows professional AI only after contact billing and clinical gates are open", () => {
    const packet = buildPacket({
      candidate: veterinarianCandidate(),
      billing: billingAccess({
        allowed: true,
        reason: "subscription_active",
      }),
      requestedCapability: "diagnostic_reasoning",
    });

    assert.equal(packet.version, WHATSAPP_ACCESS_PACKET_VERSION);
    assert.equal(packet.status, "allowed_professional_ai");
    assert.equal(packet.commercialGate.outcome, "allow_subscription_or_trial");
    assert.equal(packet.clinicalAccess?.outcome, "allow");
    assert.equal(packet.canRunClinicalAi, true);
    assert.equal(packet.canRunAdvancedClinicalAi, true);
    assert.equal(packet.shouldCountTrialUsage, true);
    assert.equal(packet.canUseMedicationTools, false);
    assert.equal(packet.safeSummary.rawContactLogged, false);
    assert.equal(packet.safeSummary.rawContentLogged, false);
    assert.equal(JSON.stringify(packet).includes("99909"), false);
  });

  test("allows RAG only when the requested professional capability is evidence support", () => {
    const packet = buildPacket({
      candidate: veterinarianCandidate(),
      billing: billingAccess({
        allowed: true,
        reason: "subscription_active",
      }),
      requestedCapability: "rag_evidence",
    });

    assert.equal(packet.status, "allowed_professional_ai");
    assert.equal(packet.canUseRag, true);
    assert.equal(packet.safeSummary.effectiveCapability, "rag_evidence");
  });

  test("downgrades attendant access to limited operational AI", () => {
    const packet = buildPacket({
      candidate: attendantCandidate(),
      billing: billingAccess({
        allowed: true,
        reason: "subscription_active",
      }),
      requestedCapability: "differential_diagnosis",
    });

    assert.equal(packet.status, "allowed_limited_ai");
    assert.equal(packet.clinicalAccess?.outcome, "downgrade");
    assert.equal(packet.clinicalAccess?.effectiveCapability, "triage");
    assert.equal(packet.canRunClinicalAi, true);
    assert.equal(packet.canRunAdvancedClinicalAi, false);
    assert.equal(packet.canUseRag, false);
    assert.equal(packet.shouldCountTrialUsage, true);
  });

  test("blocks non-emergency clinical AI when trial or subscription is inactive", () => {
    const packet = buildPacket({
      candidate: veterinarianCandidate(),
      billing: billingAccess({
        allowed: false,
        reason: "trial_expired_by_messages",
      }),
      requestedCapability: "diagnostic_reasoning",
    });

    assert.equal(packet.status, "blocked_until_subscription");
    assert.equal(packet.commercialGate.outcome, "blocked_until_subscription");
    assert.equal(packet.clinicalAccess?.outcome, "needs_subscription");
    assert.equal(packet.canRunClinicalAi, false);
    assert.equal(packet.canRunAdvancedClinicalAi, false);
    assert.equal(packet.shouldCountTrialUsage, false);
    assert.ok(packet.requiredActions.length > 0);
  });

  test("preserves emergency referral without counting trial usage", () => {
    const packet = buildPacket({
      candidate: veterinarianCandidate(),
      billing: billingAccess({
        allowed: false,
        reason: "subscription_past_due",
      }),
      requestedCapability: "diagnostic_reasoning",
      requiresImmediateReferral: true,
    });

    assert.equal(packet.status, "emergency_referral_only");
    assert.equal(packet.commercialGate.outcome, "emergency_referral_only");
    assert.equal(packet.clinicalAccess?.outcome, "emergency_referral");
    assert.equal(packet.canRunClinicalAi, false);
    assert.equal(packet.shouldCountTrialUsage, false);
    assert.equal(packet.canUseMedicationTools, false);
  });

  test("blocks tutor direct contacts before commercial or clinical AI", () => {
    const packet = buildPacket({
      candidate: {
        ...attendantCandidate(),
        contactKind: "tutor",
        membershipRole: "viewer",
        clinicalProfile: undefined,
      },
      billing: billingAccess({
        allowed: true,
        reason: "subscription_active",
      }),
      requestedCapability: "triage",
    });

    assert.equal(packet.status, "blocked_until_contact_resolution");
    assert.equal(packet.canSendWhatsAppReply, false);
    assert.equal(packet.canRunClinicalAi, false);
    assert.equal(packet.clinicalAccess, undefined);
    assert.equal(packet.safeSummary.contactStatus, "blocked_tutor_direct");
    assert.equal(JSON.stringify(packet).includes("99909"), false);
  });
});

function buildPacket(input: {
  readonly candidate: WhatsAppContactCandidate;
  readonly billing: BillingClinicalAccessDecision;
  readonly requestedCapability: ClinicalCapability;
  readonly requiresImmediateReferral?: boolean;
}) {
  const contactResolution = resolveWhatsAppContact({
    contactPhone: PHONE,
    candidates: [input.candidate],
  });

  return buildWhatsAppAccessPacket({
    replyable: true,
    pilotContactAccess: decideOfficialWhatsAppPilotContactAccess({
      contactPhone: PHONE,
      allowedContacts: "5511000000000",
    }),
    contactResolution,
    billingAccess: input.billing,
    requestedCapability: input.requestedCapability,
    referral: {
      requiresImmediateReferral: input.requiresImmediateReferral ?? false,
      source: input.requiresImmediateReferral ? "clinical_safety" : "unknown",
      flags: input.requiresImmediateReferral ? ["synthetic_emergency_flag"] : [],
    },
  });
}

function veterinarianCandidate(): WhatsAppContactCandidate {
  return {
    contactId: "contact_veterinarian",
    phoneNumber: PHONE,
    organizationId: ORG_ID,
    userId: USER_ID,
    contactKind: "professional_user",
    organizationStatus: "active",
    membershipRole: "clinician",
    membershipStatus: "active",
    clinicalProfile: {
      type: "veterinarian",
      validationStatus: "approved",
      accessMode: "professional",
    },
  };
}

function attendantCandidate(): WhatsAppContactCandidate {
  return {
    contactId: "contact_attendant",
    phoneNumber: PHONE,
    organizationId: ORG_ID,
    userId: USER_ID,
    contactKind: "clinic_team_member",
    organizationStatus: "active",
    membershipRole: "attendant",
    membershipStatus: "active",
    clinicalProfile: {
      type: "attendant",
      validationStatus: "approved",
      accessMode: "operational_triage",
    },
  };
}

function billingAccess(
  overrides: Pick<BillingClinicalAccessDecision, "allowed" | "reason">,
): BillingClinicalAccessDecision {
  return {
    allowed: overrides.allowed,
    reason: overrides.reason,
    subscriptionStatus: overrides.allowed ? "active" : "past_due",
    trialStatus: overrides.allowed ? "converted" : "expired_by_messages",
    preserveHistory: true,
    allowBillingAccess: true,
    canViewHistory: true,
    canManageBilling: true,
    blockClinicalInteractions: !overrides.allowed,
    requiredActions: overrides.allowed ? [] : ["Open billing flow."],
    limitations: overrides.allowed ? [] : ["Clinical processing blocked."],
    auditSafeMetadata: {},
  };
}
