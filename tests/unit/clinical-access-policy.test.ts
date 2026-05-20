import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { decideClinicalAccess } from "../../src/modules/clinical-access/clinical-access-policy.js";
import type {
  ClinicalAccessDecision,
  ClinicalAccessPolicyInput,
  ClinicalAccessReasonCode,
  ClinicalCapability,
  ClinicalProfileAccessSnapshot,
} from "../../src/modules/clinical-access/types.js";

describe("clinical access policy", () => {
  test("emergency referral overrides role and billing gates and disables clinical AI", () => {
    const decision = decideClinicalAccess(
      buildInput({
        billingGate: {
          allowed: false,
          state: "trial_expired",
        },
        clinicalProfile: undefined,
        membershipRole: undefined,
        referral: {
          requiresImmediateReferral: true,
          source: "clinical_safety",
          flags: ["synthetic-emergency-flag"],
        },
        requestedCapability: "diagnostic_reasoning",
      }),
    );

    assert.equal(decision.outcome, "emergency_referral");
    assert.equal(decision.effectiveCapability, "emergency_referral");
    assert.equal(decision.requiresImmediateReferral, true);
    assert.equal(decision.canRunClinicalAi, false);
    assert.equal(decision.canUseMedicationTools, false);
    assertHasReason(decision, "emergency_requires_immediate_referral");
  });

  test("autonomous prescription and definitive diagnosis are blocked for every clinical authority level", () => {
    const blockedCapabilities: readonly {
      readonly capability: ClinicalCapability;
      readonly reason: ClinicalAccessReasonCode;
    }[] = [
      {
        capability: "autonomous_prescription",
        reason: "autonomous_prescription_blocked",
      },
      {
        capability: "definitive_diagnosis",
        reason: "definitive_diagnosis_blocked",
      },
    ];

    const approvedProfiles: readonly {
      readonly name: string;
      readonly membershipRole: ClinicalAccessPolicyInput["membershipRole"];
      readonly clinicalProfile: ClinicalProfileAccessSnapshot;
    }[] = [
      {
        name: "approved veterinarian",
        membershipRole: "clinician",
        clinicalProfile: {
          type: "veterinarian",
          validationStatus: "approved",
          accessMode: "professional",
        },
      },
      {
        name: "approved student",
        membershipRole: "student",
        clinicalProfile: {
          type: "student",
          validationStatus: "approved",
          accessMode: "educational",
        },
      },
      {
        name: "approved attendant",
        membershipRole: "attendant",
        clinicalProfile: {
          type: "attendant",
          validationStatus: "approved",
          accessMode: "operational_triage",
        },
      },
    ];

    for (const { capability, reason } of blockedCapabilities) {
      for (const profile of approvedProfiles) {
        const decision = decideClinicalAccess(
          buildInput({
            clinicalProfile: profile.clinicalProfile,
            membershipRole: profile.membershipRole,
            requestedCapability: capability,
          }),
        );

        assert.equal(decision.outcome, "deny", `${profile.name} must not get ${capability}`);
        assert.equal(decision.allowed, false);
        assert.equal(decision.effectiveCapability, undefined);
        assert.equal(decision.canRunClinicalAi, false);
        assert.equal(decision.canUseMedicationTools, false);
        assertHasReason(decision, reason);
      }
    }
  });

  test("approved veterinarian with open billing can access professional reasoning", () => {
    const decision = decideClinicalAccess(
      buildInput({
        clinicalProfile: {
          type: "veterinarian",
          validationStatus: "approved",
          accessMode: "professional",
        },
        membershipRole: "clinician",
        requestedCapability: "diagnostic_reasoning",
      }),
    );

    assert.equal(decision.outcome, "allow");
    assert.equal(decision.allowed, true);
    assert.equal(decision.authorityLevel, "professional");
    assert.equal(decision.effectiveCapability, "diagnostic_reasoning");
    assert.equal(decision.canRunClinicalAi, true);
    assert.equal(decision.canUseMedicationTools, false);
  });

  test("student medication dosing is downgraded to medication information", () => {
    const decision = decideClinicalAccess(
      buildInput({
        clinicalProfile: {
          type: "student",
          validationStatus: "approved",
          accessMode: "educational",
        },
        membershipRole: "student",
        requestedCapability: "medication_dosing",
      }),
    );

    assert.equal(decision.outcome, "downgrade");
    assert.equal(decision.allowed, true);
    assert.equal(decision.authorityLevel, "educational");
    assert.equal(decision.effectiveCapability, "medication_information");
    assert.equal(decision.canRunClinicalAi, true);
    assert.equal(decision.canUseMedicationTools, false);
    assertHasReason(decision, "medication_dosing_restricted");
    assertHasReason(decision, "student_limited_to_educational_support");
    assertHasReason(decision, "capability_downgraded");
  });

  test("attendant advanced capability is downgraded to triage", () => {
    const decision = decideClinicalAccess(
      buildInput({
        clinicalProfile: {
          type: "attendant",
          validationStatus: "approved",
          accessMode: "operational_triage",
        },
        membershipRole: "attendant",
        requestedCapability: "diagnostic_reasoning",
      }),
    );

    assert.equal(decision.outcome, "downgrade");
    assert.equal(decision.allowed, true);
    assert.equal(decision.authorityLevel, "operational_triage");
    assert.equal(decision.effectiveCapability, "triage");
    assert.equal(decision.canRunClinicalAi, true);
    assert.equal(decision.canUseMedicationTools, false);
    assertHasReason(decision, "capability_requires_professional_authority");
    assertHasReason(decision, "attendant_limited_to_operational_triage");
    assertHasReason(decision, "capability_downgraded");
  });

  test("missing membership denies access before clinical authority is granted", () => {
    const decision = decideClinicalAccess(
      buildInput({
        clinicalProfile: {
          type: "veterinarian",
          validationStatus: "approved",
          accessMode: "professional",
        },
        membershipRole: undefined,
        requestedCapability: "diagnostic_reasoning",
      }),
    );

    assert.equal(decision.outcome, "deny");
    assert.equal(decision.allowed, false);
    assert.equal(decision.authorityLevel, "none");
    assert.equal(decision.effectiveCapability, undefined);
    assert.equal(decision.canRunClinicalAi, false);
    assert.equal(decision.canUseMedicationTools, false);
    assertHasReason(decision, "missing_membership_role");
  });
});

function buildInput(overrides: Partial<ClinicalAccessPolicyInput> = {}): ClinicalAccessPolicyInput {
  return {
    billingGate: {
      allowed: true,
      state: "active_subscription",
    },
    clinicalProfile: {
      type: "veterinarian",
      validationStatus: "approved",
      accessMode: "professional",
    },
    membershipRole: "clinician",
    referral: {
      requiresImmediateReferral: false,
      source: "unknown",
      flags: [],
    },
    requestedCapability: "triage",
    ...overrides,
  };
}

function assertHasReason(
  decision: ClinicalAccessDecision,
  reason: ClinicalAccessReasonCode,
): void {
  assert.ok(
    decision.reasonCodes.includes(reason),
    `Expected reason code ${reason}; got ${decision.reasonCodes.join(", ")}`,
  );
}
