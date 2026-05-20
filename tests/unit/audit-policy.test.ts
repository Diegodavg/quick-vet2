import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  PROVIDER_FREE_AUDIT_BOUNDARY,
  createAuditCorrelationId,
  evaluateAuditAppendOnlyMutation,
  evaluateAuditEventPolicy,
  mergeAuditSafeMetadata,
  redactAuditMetadata,
} from "../../src/modules/audit/audit-policy.js";
import type { AuditEventPolicyInput, AuditSafeMetadata } from "../../src/modules/audit/types.js";

type OrganizationId = NonNullable<AuditEventPolicyInput["organizationId"]>;
type UserId = NonNullable<AuditEventPolicyInput["actorUserId"]>;
type OccurredAt = AuditEventPolicyInput["occurredAt"];

const FIXTURE_ORG_A = "org_audit_fixture_a" as OrganizationId;
const FIXTURE_ORG_B = "org_audit_fixture_b" as OrganizationId;
const FIXTURE_USER = "user_audit_fixture_reviewer" as UserId;
const FIXTURE_OCCURRED_AT = "2026-05-19T12:00:00.000Z" as OccurredAt;
const FIXTURE_CORRELATION_ID = createAuditCorrelationId("audit-correlation-fixture-001");

describe("audit policy", () => {
  test("keeps audit policy boundary provider-free and deterministic", () => {
    assert.deepEqual(PROVIDER_FREE_AUDIT_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      realDataRequired: false,
      deterministicOnly: true,
    });
  });

  test("removes forbidden metadata keys while keeping allowed scalar metadata", () => {
    const metadata = redactAuditMetadata({
      reasonCode: "fixture_reason",
      provider: "synthetic-provider",
      quantity: 2,
      counted: true,
      Authorization: "Bearer fixture-token",
      clinicalContext: "synthetic clinical note",
      messagePayload: "synthetic message body",
      paymentPayload: "synthetic payment payload",
      fileContent: "synthetic file body",
      providerPayload: "synthetic provider payload",
      signedUrl: "https://fixture.example.test/download",
      tutorEmail: "fixture@example.test",
      whatsappPhone: "+5500000000000",
      nested: { unsafe: true },
      debugLabel: "not allow-listed",
      invalidNumber: Number.POSITIVE_INFINITY,
    });

    assert.deepEqual(metadata.metadataRedacted, {
      reasonCode: "fixture_reason",
      provider: "synthetic-provider",
      quantity: 2,
      counted: true,
    });
    assert.deepEqual(
      new Set(metadata.forbiddenKeys),
      new Set([
        "Authorization",
        "clinicalContext",
        "messagePayload",
        "paymentPayload",
        "fileContent",
        "providerPayload",
        "signedUrl",
        "tutorEmail",
        "whatsappPhone",
      ]),
    );
    assert.deepEqual(
      new Set(metadata.droppedKeys),
      new Set(["nested", "debugLabel", "invalidNumber"]),
    );
  });

  test("redacts overlong values and safe merge does not reintroduce forbidden metadata", () => {
    const metadata = redactAuditMetadata({
      reasonCode: "x".repeat(160),
      provider: "synthetic-provider",
      providerPayload: "synthetic provider payload",
      paymentPayload: "synthetic payment payload",
      signedUrl: "https://fixture.example.test/download",
    });

    assert.deepEqual(metadata.metadataRedacted, {
      reasonCode: "[redacted:value_too_long]",
      provider: "synthetic-provider",
    });
    assert.deepEqual(metadata.redactedKeys, ["reasonCode"]);
    assert.deepEqual(
      new Set(metadata.forbiddenKeys),
      new Set(["providerPayload", "paymentPayload", "signedUrl"]),
    );

    const merged = mergeAuditSafeMetadata(
      metadata.metadataRedacted,
      {
        reasonCode: "safe_reason",
        rawClinicalText: "synthetic clinical fixture",
        token: "synthetic-token",
        callbackUrl: "https://fixture.example.test/callback",
      } as unknown as AuditSafeMetadata,
    );

    assert.deepEqual(merged, {
      reasonCode: "safe_reason",
      provider: "synthetic-provider",
    });
  });

  test("denies tenant-scoped sensitive events when correlation id is missing", () => {
    const decision = evaluateAuditEventPolicy({
      action: "ai.unsafe_answer_blocked",
      occurredAt: FIXTURE_OCCURRED_AT,
      organizationId: FIXTURE_ORG_A,
      actorUserId: FIXTURE_USER,
      target: {
        type: "ai_request",
        id: "ai-request-fixture-001",
        organizationId: FIXTURE_ORG_A,
      },
      metadata: {
        riskTriggerCode: "unsafe_answer_fixture",
        clinicalPrompt: "synthetic prompt fixture",
      },
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_missing_correlation_id");
    assert.equal(decision.category, "ai_clinical_safety");
    assert.equal(decision.severity, "critical");
    assert.equal(decision.event, undefined);
    assert.deepEqual(decision.metadata.metadataRedacted, {
      riskTriggerCode: "unsafe_answer_fixture",
    });
    assert.deepEqual(decision.metadata.forbiddenKeys, ["clinicalPrompt"]);
    assert.ok(
      decision.requiredActions.includes(
        "Attach a server-generated correlation id before the sensitive action proceeds.",
      ),
    );
  });

  test("denies cross-tenant target attempts and sanitizes the security denial event target", () => {
    const deniedAttempt = evaluateAuditEventPolicy({
      action: "admin.tenant_data_viewed",
      occurredAt: FIXTURE_OCCURRED_AT,
      organizationId: FIXTURE_ORG_A,
      actorUserId: FIXTURE_USER,
      correlationId: FIXTURE_CORRELATION_ID,
      target: {
        type: "organization",
        id: "foreign-organization-resource-fixture",
        organizationId: FIXTURE_ORG_B,
      },
      metadata: {
        targetFamily: "organization",
        supportTicketId: "ticket-fixture-001",
        targetTenantName: "synthetic foreign tenant",
      },
    });

    assert.equal(deniedAttempt.allowed, false);
    assert.equal(deniedAttempt.outcome, "deny_cross_tenant_target");
    assert.equal(deniedAttempt.event, undefined);
    assert.deepEqual(deniedAttempt.metadata.metadataRedacted, {
      targetFamily: "organization",
      supportTicketId: "ticket-fixture-001",
      correlationId: FIXTURE_CORRELATION_ID,
    });
    assert.deepEqual(deniedAttempt.metadata.forbiddenKeys, ["targetTenantName"]);

    const securityDenialEvent = evaluateAuditEventPolicy({
      action: "security.cross_tenant_blocked",
      occurredAt: FIXTURE_OCCURRED_AT,
      organizationId: FIXTURE_ORG_A,
      actorUserId: FIXTURE_USER,
      correlationId: FIXTURE_CORRELATION_ID,
      target: {
        type: "organization",
        id: "foreign-organization-resource-fixture",
        organizationId: FIXTURE_ORG_B,
      },
      metadata: {
        reasonCode: "cross_tenant_fixture",
        targetFamily: "organization",
      },
    });

    assert.equal(securityDenialEvent.allowed, true);
    assert.equal(securityDenialEvent.event?.scope.kind, "actor_tenant_security_denial");
    assert.deepEqual(securityDenialEvent.event?.target, {
      type: "organization",
    });
    assert.equal(securityDenialEvent.event?.organizationId, FIXTURE_ORG_A);
  });

  test("blocks mutation and delete operations under append-only policy", () => {
    const updateDecision = evaluateAuditAppendOnlyMutation("update_event");
    const deleteDecision = evaluateAuditAppendOnlyMutation("delete_event");

    assert.deepEqual(updateDecision, {
      allowed: false,
      mutation: "update_event",
      reason: "append_only_blocks_mutation",
      appendOnly: true,
      requiredActions: [
        "Append a compensating event instead of updating or deleting an existing audit record.",
      ],
    });
    assert.deepEqual(deleteDecision, {
      allowed: false,
      mutation: "delete_event",
      reason: "append_only_blocks_mutation",
      appendOnly: true,
      requiredActions: [
        "Append a compensating event instead of updating or deleting an existing audit record.",
      ],
    });
  });

  test("allows global pre-tenant auth failure without organization scope", () => {
    const decision = evaluateAuditEventPolicy({
      action: "auth.login_failed_pre_tenant",
      occurredAt: FIXTURE_OCCURRED_AT,
      metadata: {
        reasonCode: "invalid_credentials_fixture",
        routeFamily: "public_auth",
        email: "fixture@example.test",
      },
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow");
    assert.equal(decision.event?.organizationId, undefined);
    assert.deepEqual(decision.event?.scope, {
      kind: "global_pre_tenant",
      reason: "pre_tenant_auth",
    });
    assert.equal(decision.event?.outcome, "failed");
    assert.deepEqual(decision.event?.metadataRedacted, {
      reasonCode: "invalid_credentials_fixture",
      routeFamily: "public_auth",
      appendOnly: true,
    });
    assert.deepEqual(decision.metadata.forbiddenKeys, ["email"]);
  });
});
