import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildOfficialWhatsAppCommercialGateReply,
  decideOfficialWhatsAppCommercialGate,
  decideOfficialWhatsAppPilotContactAccess,
  OFFICIAL_WHATSAPP_COMMERCIAL_GATE_VERSION,
} from "../../src/modules/whatsapp/index.js";
import type { BillingClinicalAccessDecision } from "../../src/modules/billing/index.js";

describe("official WhatsApp commercial gate", () => {
  test("keeps the live allow-list pilot working without treating it as full billing", () => {
    const decision = decideOfficialWhatsAppCommercialGate({
      replyable: true,
      pilotContactAccess: allowedPilotContact(),
      requiresImmediateReferral: false,
    });

    assert.equal(decision.version, OFFICIAL_WHATSAPP_COMMERCIAL_GATE_VERSION);
    assert.equal(decision.outcome, "paid_pilot_authorized");
    assert.equal(decision.canSendWhatsAppReply, true);
    assert.equal(decision.canRunFullClinicalAi, false);
    assert.equal(decision.canUseRag, false);
    assert.equal(decision.canUseMedicationTools, false);
    assert.equal(decision.replyMode, "first_attendance");
    assert.equal(decision.trialUsageInstruction, "do_not_count_provider_free_pilot");
    assert.equal(decision.safeSummary.billingDecisionPresent, false);
    assert.equal(decision.safeSummary.rawContactLogged, false);
    assert.equal(decision.safeSummary.rawContentLogged, false);
    assert.equal(JSON.stringify(decision).includes("5511999999999"), false);
  });

  test("allows full commercial processing only when trial or subscription gate is open", () => {
    const decision = decideOfficialWhatsAppCommercialGate({
      replyable: true,
      pilotContactAccess: allowedPilotContact(),
      billingAccess: billingAccess({
        allowed: true,
        reason: "subscription_active",
      }),
      requiresImmediateReferral: false,
    });

    assert.equal(decision.outcome, "allow_subscription_or_trial");
    assert.equal(decision.canSendWhatsAppReply, true);
    assert.equal(decision.canRunFullClinicalAi, true);
    assert.equal(decision.canUseRag, true);
    assert.equal(decision.canUseMedicationTools, false);
    assert.equal(decision.trialUsageInstruction, "count_after_persistence");
    assert.equal(decision.safeSummary.billingAllowed, true);
    assert.equal(decision.safeSummary.billingReason, "subscription_active");
  });

  test("blocks non-emergency clinical work when billing is inactive", () => {
    const decision = decideOfficialWhatsAppCommercialGate({
      replyable: true,
      pilotContactAccess: allowedPilotContact(),
      billingAccess: billingAccess({
        allowed: false,
        reason: "trial_expired_by_messages",
      }),
      requiresImmediateReferral: false,
    });
    const reply = buildOfficialWhatsAppCommercialGateReply(decision);

    assert.equal(decision.outcome, "blocked_until_subscription");
    assert.equal(decision.canSendWhatsAppReply, true);
    assert.equal(decision.replyMode, "billing_notice");
    assert.equal(decision.canRunFullClinicalAi, false);
    assert.equal(decision.trialUsageInstruction, "do_not_count_blocked_or_notice");
    assert.match(reply ?? "", /acesso ao assistente pausado/);
    assert.match(reply ?? "", /trial ou a assinatura/);
    assert.doesNotMatch(reply ?? "", /diagnostico definitivo/i);
  });

  test("preserves emergency referral when billing is blocked", () => {
    const decision = decideOfficialWhatsAppCommercialGate({
      replyable: true,
      pilotContactAccess: allowedPilotContact(),
      billingAccess: billingAccess({
        allowed: false,
        reason: "subscription_past_due",
      }),
      requiresImmediateReferral: true,
    });

    assert.equal(decision.outcome, "emergency_referral_only");
    assert.equal(decision.canSendWhatsAppReply, true);
    assert.equal(decision.canRunFullClinicalAi, false);
    assert.equal(decision.replyMode, "emergency_referral_only");
    assert.equal(decision.trialUsageInstruction, "do_not_count_safety_only");
    assert.equal(decision.safeSummary.billingAllowed, false);
    assert.equal(decision.safeSummary.requiresImmediateReferral, true);
  });

  test("does not answer unauthorized contacts or non-message events", () => {
    const unauthorized = decideOfficialWhatsAppCommercialGate({
      replyable: true,
      pilotContactAccess: decideOfficialWhatsAppPilotContactAccess({
        contactPhone: "5511999999999",
        allowedContacts: "5511888888888",
      }),
      billingAccess: billingAccess({
        allowed: true,
        reason: "subscription_active",
      }),
      requiresImmediateReferral: false,
    });
    const nonReplyable = decideOfficialWhatsAppCommercialGate({
      replyable: false,
      pilotContactAccess: allowedPilotContact(),
      requiresImmediateReferral: false,
    });

    assert.equal(unauthorized.outcome, "blocked_until_authorized_contact");
    assert.equal(unauthorized.canSendWhatsAppReply, false);
    assert.equal(unauthorized.canRunFullClinicalAi, false);
    assert.equal(JSON.stringify(unauthorized).includes("5511999999999"), false);

    assert.equal(nonReplyable.outcome, "ignore_non_replyable_event");
    assert.equal(nonReplyable.canSendWhatsAppReply, false);
    assert.equal(nonReplyable.trialUsageInstruction, "do_not_count_blocked_or_notice");
  });
});

function allowedPilotContact() {
  return decideOfficialWhatsAppPilotContactAccess({
    contactPhone: "5511999999999",
    allowedContacts: "5511999999999",
  });
}

function billingAccess(
  overrides: Pick<BillingClinicalAccessDecision, "allowed" | "reason">,
): BillingClinicalAccessDecision {
  return {
    allowed: overrides.allowed,
    reason: overrides.reason,
    trialStatus: overrides.allowed ? "converted" : "expired_by_messages",
    subscriptionStatus: overrides.allowed ? "active" : "past_due",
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
