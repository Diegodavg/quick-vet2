import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { decideFirstAttendanceSupport } from "../../src/modules/first-attendance/index.js";
import type { FirstAttendancePolicyInput } from "../../src/modules/first-attendance/index.js";

describe("first attendance support policy", () => {
  test("allows approved team consultation during active subscription and returns team-facing support", () => {
    const decision = decideFirstAttendanceSupport(buildInput());

    assert.equal(decision.outcome, "allow_internal_ai_consultation");
    assert.equal(decision.responseAudience, "clinic_team");
    assert.equal(decision.supportMode, "professional");
    assert.equal(decision.canCallClinicalAi, true);
    assert.equal(decision.shouldCountTrialUsage, true);
    assert.equal(decision.requiresImmediateReferral, false);
    assert.ok(decision.reasonCodes.includes("team_consultation_allowed"));
  });

  test("blocks direct tutor-to-AI attempts before clinical or commercial processing", () => {
    const decision = decideFirstAttendanceSupport(
      buildInput({
        tutorDirectToAiAttempt: true,
        commercialGate: "subscription_active",
        actorRole: "veterinarian",
      }),
    );

    assert.equal(decision.outcome, "block_tutor_direct_access");
    assert.equal(decision.canCallClinicalAi, false);
    assert.equal(decision.shouldCountTrialUsage, false);
    assert.ok(decision.reasonCodes.includes("internal_team_channel_required"));
    assert.ok(decision.reasonCodes.includes("tutor_must_be_handled_by_clinic_team"));
  });

  test("emergency signs bypass billing and produce referral-only support for the team", () => {
    const decision = decideFirstAttendanceSupport(
      buildInput({
        commercialGate: "trial_expired",
        suspectedEmergency: true,
        requestedSupport: "professional_reasoning",
      }),
    );

    assert.equal(decision.outcome, "emergency_referral_only");
    assert.equal(decision.supportMode, "operational_triage");
    assert.equal(decision.canCallClinicalAi, false);
    assert.equal(decision.shouldCountTrialUsage, false);
    assert.equal(decision.requiresImmediateReferral, true);
    assert.ok(decision.reasonCodes.includes("emergency_requires_immediate_in_person_care"));
  });

  test("blocks non-emergency consultation after trial or subscription gate closes", () => {
    const decision = decideFirstAttendanceSupport(
      buildInput({
        commercialGate: "payment_required",
      }),
    );

    assert.equal(decision.outcome, "block_trial_or_billing");
    assert.equal(decision.canCallClinicalAi, false);
    assert.equal(decision.shouldCountTrialUsage, false);
    assert.ok(decision.reasonCodes.includes("trial_or_subscription_required"));
  });

  test("attendant advanced request is downgraded to operational triage", () => {
    const decision = decideFirstAttendanceSupport(
      buildInput({
        actorRole: "attendant",
        requestedSupport: "professional_reasoning",
      }),
    );

    assert.equal(decision.outcome, "allow_with_downgrade");
    assert.equal(decision.supportMode, "operational_triage");
    assert.equal(decision.canCallClinicalAi, true);
    assert.ok(decision.reasonCodes.includes("attendant_limited_to_operational_triage"));
  });

  test("missing minimum context asks the team for more data without calling clinical AI", () => {
    const decision = decideFirstAttendanceSupport(
      buildInput({
        context: {
          hasSpecies: true,
          hasMainComplaint: true,
          hasDuration: false,
          hasSeveritySignal: false,
          mediaKinds: ["text"],
        },
      }),
    );

    assert.equal(decision.outcome, "needs_more_context");
    assert.equal(decision.canCallClinicalAi, false);
    assert.equal(decision.shouldCountTrialUsage, true);
    assert.ok(decision.reasonCodes.includes("minimum_context_missing"));
  });

  test("admin role cannot request clinical first-attendance support", () => {
    const decision = decideFirstAttendanceSupport(
      buildInput({
        actorRole: "admin",
      }),
    );

    assert.equal(decision.outcome, "deny_actor_role");
    assert.equal(decision.supportMode, "none");
    assert.equal(decision.canCallClinicalAi, false);
    assert.ok(decision.reasonCodes.includes("admin_cannot_request_clinical_support"));
  });
});

function buildInput(
  overrides: Partial<FirstAttendancePolicyInput> = {},
): FirstAttendancePolicyInput {
  return {
    actorRole: "veterinarian",
    commercialGate: "subscription_active",
    context: {
      hasSpecies: true,
      hasMainComplaint: true,
      hasDuration: true,
      hasSeveritySignal: true,
      mediaKinds: ["text"],
    },
    entryChannel: "front_desk",
    requestedSupport: "professional_reasoning",
    suspectedEmergency: false,
    tutorDirectToAiAttempt: false,
    ...overrides,
  };
}
