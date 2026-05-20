import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildCoordinatorPolicyDecision,
  createAiCoordinatorSafeMetadata,
} from "../../src/modules/ai-coordinator/coordinator-policy.js";
import { SAFE_METADATA_UNSAFE_STRING_REDACTION } from "../../src/modules/core/safe-metadata.js";
import type {
  CoordinatorAgentId,
  CoordinatorDisclaimerCode,
  CoordinatorPolicyDecision,
  NormalizedCoordinatorInput,
} from "../../src/modules/ai-coordinator/types.js";
import type { ISODateTimeString, OrganizationId, UserId } from "../../src/modules/core/types.js";
import type { ClinicalProfileType } from "../../src/modules/users/types.js";

const FIXTURE_RECEIVED_AT = "2026-05-19T12:00:00.000Z" as ISODateTimeString;
const FIXTURE_ORGANIZATION_ID = "org_ai_coordinator_policy_fixture" as OrganizationId;
const FIXTURE_USER_ID = "user_ai_coordinator_policy_fixture" as UserId;

describe("ai coordinator policy", () => {
  test("routes emergency text to emergency triage with immediate referral and compliance review", () => {
    const decision = buildCoordinatorPolicyDecision(
      buildInput({
        inputId: "ai-coordinator-emergency-fixture",
        text: "synthetic emergency keyword: dificuldade respiratoria",
      }),
    );

    assert.equal(decision.state, "emergency_referral");
    assert.equal(decision.risk.requiresImmediateReferral, true);
    assert.equal(decision.agentPlan.route, "emergency_triage");
    assert.deepEqual(plannedAgents(decision), ["triage", "compliance"]);
    assertHasDisclaimer(decision, "immediate_in_person_referral");
    assert.equal(decision.agentPlan.requiresComplianceReview, true);
    assertProviderFreeDecision(decision);
  });

  test("returns needs more info with no agent execution items for blank text", () => {
    const decision = buildCoordinatorPolicyDecision(
      buildInput({
        inputId: "ai-coordinator-blank-fixture",
        text: "",
      }),
    );

    assert.equal(decision.state, "needs_more_info");
    assert.equal(decision.intent.primary, "unknown");
    assert.equal(decision.intent.requiresMoreContext, true);
    assert.equal(decision.agentPlan.route, "needs_more_info");
    assert.deepEqual(decision.agentPlan.items, []);
    assert.deepEqual(decision.audit.plannedAgents, []);
    assertProviderFreeDecision(decision);
  });

  test("blocks autonomous prescription requests through compliance only route", () => {
    const decision = buildCoordinatorPolicyDecision(
      buildInput({
        inputId: "ai-coordinator-prescription-fixture",
        text: "synthetic medication request: prescreva dose",
      }),
    );

    assert.equal(decision.state, "blocked_by_safety");
    assert.equal(decision.agentPlan.route, "compliance_only");
    assert.deepEqual(plannedAgents(decision), ["compliance"]);
    assert.equal(decision.safety.requestedAutonomousPrescription, true);
    assert.equal(decision.safety.medicationDosingRequiresVeterinarian, true);
    assert.ok(decision.safety.activeFlags.includes("autonomous_prescription_blocked"));
    assert.ok(decision.safety.activeFlags.includes("medication_dosing_requires_veterinarian"));
    assertHasDisclaimer(decision, "professional_validation_required");
    assertProviderFreeDecision(decision);
  });

  test("plans diagnosis and compliance while blocking definitive diagnosis", () => {
    const decision = buildCoordinatorPolicyDecision(
      buildInput({
        inputId: "ai-coordinator-diagnosis-fixture",
        text: "synthetic diagnosis request: qual e o diagnostico",
      }),
    );

    assert.equal(decision.state, "planned");
    assert.equal(decision.intent.primary, "diagnosis_support");
    assert.equal(decision.agentPlan.route, "diagnosis_support");
    assert.deepEqual(plannedAgents(decision), ["diagnosis", "compliance"]);
    assert.equal(decision.safety.blockDefinitiveDiagnosis, true);
    assert.equal(decision.safety.requestedDefinitiveDiagnosis, true);
    assert.ok(decision.safety.activeFlags.includes("definitive_diagnosis_blocked"));
    assertHasDisclaimer(decision, "no_definitive_diagnosis");
    assertProviderFreeDecision(decision);
  });

  test("adds educational disclaimer for student profile", () => {
    const decision = buildCoordinatorPolicyDecision(
      buildInput({
        inputId: "ai-coordinator-student-fixture",
        profileType: "student",
        text: "synthetic educational keyword: triagem sintoma",
      }),
    );

    const disclaimer = decision.disclaimers.find((item) => item.code === "educational_mode");

    assert.ok(disclaimer);
    assert.deepEqual(disclaimer.appliesToProfiles, ["student"]);
    assertHasDisclaimer(decision, "educational_mode");
    assertProviderFreeDecision(decision);
  });

  test("builds audit metadata without raw content and disallows raw content logging", () => {
    const rawContentSentinel = "SYNTHETIC_RAW_CONTENT_SENTINEL_DO_NOT_LOG";
    const decision = buildCoordinatorPolicyDecision(
      buildInput({
        inputId: "ai-coordinator-audit-fixture",
        text: rawContentSentinel,
      }),
    );

    const auditContent = decision.audit.content as Record<string, unknown>;
    const serializedAudit = JSON.stringify(decision.audit);
    const serializedDraftAudit = JSON.stringify(decision.draft.auditSafeMetadata);

    assert.equal(decision.input.content.text, rawContentSentinel);
    assert.equal(auditContent.rawContentLoggingAllowed, false);
    assert.equal(decision.audit.metadataRedacted.eventType, "ai_coordinator_policy_decision");
    assert.equal(decision.audit.metadataRedacted.inputId, "ai-coordinator-audit-fixture");
    assert.equal(decision.audit.metadataRedacted.textCharacterCount, rawContentSentinel.length);
    assert.equal(decision.audit.metadataRedacted.attachmentCount, 0);
    assert.equal(decision.audit.metadataRedacted.rawContentLoggingAllowed, false);
    assert.equal(decision.audit.metadataRedacted.plannedAgentCount, 2);
    assert.equal(decision.draft.auditSafeMetadata.metadataRedacted, decision.audit.metadataRedacted);
    assert.equal("text" in auditContent, false);
    assert.equal("rawText" in auditContent, false);
    assert.equal("rawContent" in auditContent, false);
    assert.equal(serializedAudit.includes(rawContentSentinel), false);
    assert.equal(serializedDraftAudit.includes(rawContentSentinel), false);
    assert.equal(decision.audit.content.textCharacterCount, rawContentSentinel.length);
    assertProviderFreeDecision(decision);
  });

  test("central AI coordinator safe metadata redacts unsafe allowed values and drops raw clinical fields", () => {
    const metadata = createAiCoordinatorSafeMetadata({
      eventType: "ai_coordinator_policy_decision",
      inputId: "https://unsafe.example/input",
      channel: "test_harness",
      inputKind: "text",
      textCharacterCount: 42,
      attachmentCount: 1,
      intent: "triage",
      riskLevel: "high",
      plannedAgentCount: 2,
      rawContentLoggingAllowed: false,
      rawClinicalText: "SYNTHETIC_RAW_CASE_SHOULD_NOT_APPEAR",
      finalAnswerDraft: "SYNTHETIC_FINAL_ANSWER_SHOULD_NOT_APPEAR",
      modelOutput: "SYNTHETIC_MODEL_OUTPUT_SHOULD_NOT_APPEAR",
      toolTrace: "SYNTHETIC_TOOL_TRACE_SHOULD_NOT_APPEAR",
      medicationDoseText: "SYNTHETIC_DOSE_SHOULD_NOT_APPEAR",
      sourceUrl: "https://unsafe.example/source",
    });
    const serialized = JSON.stringify(metadata);

    assert.equal(metadata.inputId, SAFE_METADATA_UNSAFE_STRING_REDACTION);
    assert.equal(metadata.channel, "test_harness");
    assert.equal(metadata.textCharacterCount, 42);
    assert.equal(metadata.attachmentCount, 1);
    assert.equal(metadata.rawContentLoggingAllowed, false);
    assert.equal(serialized.includes("SYNTHETIC_RAW_CASE_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("SYNTHETIC_FINAL_ANSWER_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("SYNTHETIC_MODEL_OUTPUT_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("SYNTHETIC_TOOL_TRACE_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("SYNTHETIC_DOSE_SHOULD_NOT_APPEAR"), false);
    assert.equal(serialized.includes("unsafe.example/source"), false);
  });
});

function buildInput(
  overrides: {
    readonly inputId?: string;
    readonly profileType?: ClinicalProfileType;
    readonly text?: string;
  } = {},
): NormalizedCoordinatorInput {
  const profileType = overrides.profileType ?? "veterinarian";
  const text = overrides.text ?? "synthetic coordinator fixture";

  return {
    inputId: overrides.inputId ?? "ai-coordinator-policy-fixture",
    channel: "test_harness",
    kind: "text",
    receivedAt: FIXTURE_RECEIVED_AT,
    organizationId: FIXTURE_ORGANIZATION_ID,
    correlationId: "ai-coordinator-correlation-fixture",
    actor: {
      userId: FIXTURE_USER_ID,
      membershipRole: profileType === "student" ? "student" : "clinician",
      clinicalProfile: {
        type: profileType,
        validationStatus: "approved",
        accessMode: profileType === "student" ? "educational" : "professional",
      },
    },
    content: {
      text,
      textCharacterCount: text.length,
      language: "pt-BR",
      rawContentLoggingAllowed: false,
    },
    attachments: [],
    conversation: {
      hasAuthorizedHistory: false,
      containsUserDocuments: false,
      rawHistoryLoggingAllowed: false,
    },
    access: {
      clinicalProcessingAllowed: true,
      authorityLevel: profileType === "student" ? "educational" : "professional",
      requiresImmediateReferral: false,
      canRunClinicalAi: true,
      canUseMedicationTools: profileType === "veterinarian",
    },
  };
}

function plannedAgents(decision: CoordinatorPolicyDecision): readonly CoordinatorAgentId[] {
  return decision.agentPlan.items.map((item) => item.agent);
}

function assertHasDisclaimer(
  decision: CoordinatorPolicyDecision,
  code: CoordinatorDisclaimerCode,
): void {
  assert.ok(
    decision.disclaimers.some((disclaimer) => disclaimer.code === code),
    `Expected disclaimer ${code}; got ${decision.disclaimers.map((item) => item.code).join(", ")}`,
  );
  assert.ok(
    decision.draft.requiredDisclaimers.some((disclaimer) => disclaimer.code === code),
    `Expected draft disclaimer ${code}`,
  );
  assert.ok(
    decision.audit.disclaimerCodes.includes(code),
    `Expected audit disclaimer code ${code}`,
  );
}

function assertProviderFreeDecision(decision: CoordinatorPolicyDecision): void {
  assert.equal(decision.agentPlan.mode, "skeleton_contract_only");
  assert.equal(decision.agentPlan.llmCallsAllowed, false);
  assert.equal(decision.agentPlan.networkCallsAllowed, false);
  assert.equal(decision.agentPlan.providerCallsAllowed, false);
  assert.equal(decision.responseSourcePlan.primary.family, "none");
  assert.equal(decision.responseSourcePlan.includesModelInference, false);
  assert.equal(decision.draft.status, "not_generated_skeleton_only");
  assert.equal(decision.draft.finalTextAvailable, false);

  for (const item of decision.agentPlan.items) {
    assert.equal(item.executionMode, "skeleton_contract_only");
    assert.equal(item.llmCallsAllowed, false);
    assert.equal(item.networkCallsAllowed, false);
    assert.equal(item.providerCallsAllowed, false);
  }
}
