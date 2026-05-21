import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUTH_AUDIT_EVENT_CONTRACT_BOUNDARY,
  buildDefaultAuthAuditEventContractInput,
  evaluateAuthAuditEventContract,
} from "../../src/modules/auth/index.js";
import { createAuditCorrelationId } from "../../src/modules/audit/index.js";
import type {
  AuthAuditEventContractInput,
} from "../../src/modules/auth/index.js";
import type { OrganizationId, UserId } from "../../src/modules/core/types.js";

const OCCURRED_AT = "2026-05-21T12:00:00.000Z" as AuthAuditEventContractInput["occurredAt"];
const ORG_ID = "org_auth_audit_fixture" as OrganizationId;
const USER_ID = "user_auth_audit_fixture" as UserId;
const CORRELATION_ID = createAuditCorrelationId("auth-audit-correlation-fixture-001");

const RAW_SUBJECT = "provider-subject-auth-audit-fixture";
const RAW_PAYLOAD = "{\"sub\":\"provider-subject-auth-audit-fixture\"}";
const EMAIL = "vet.auth.audit@example.test";
const TOKEN = "Bearer auth-audit-token";
const COOKIE = "qv_session=auth-audit-cookie";
const CLINICAL_TEXT = "synthetic clinical text must not enter auth audit";

describe("auth audit event contract", () => {
  test("keeps auth audit event construction provider-free and append-only", () => {
    assert.deepEqual(AUTH_AUDIT_EVENT_CONTRACT_BOUNDARY, {
      providerFree: true,
      databaseRequired: false,
      networkRequired: false,
      sdkRequired: false,
      credentialsRequired: false,
      realUserDataRequired: false,
      realTenantDataRequired: false,
      realClinicalDataRequired: false,
      eventPersisted: false,
      appendOnlyRequired: true,
      rawAuthMetadataAllowed: false,
      rawProviderPayloadAllowed: false,
      piiAllowed: false,
      clinicalDataAllowed: false,
      deterministicOnly: true,
    });
  });

  test("builds a global pre-tenant provider rejection event from safe auth metadata", () => {
    const decision = evaluateAuthAuditEventContract(
      buildDefaultAuthAuditEventContractInput("auth.provider_callback_rejected"),
    );

    assert.equal(decision.decision, "auth_audit_event_ready");
    assert.equal(decision.eventReady, true);
    assert.equal(decision.eventPersisted, false);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.auditPolicyDecision?.allowed, true);
    assert.equal(decision.auditPolicyDecision?.event?.category, "auth");
    assert.equal(decision.auditPolicyDecision?.event?.appendOnly, true);
    assert.deepEqual(decision.auditPolicyDecision?.event?.scope, {
      kind: "global_pre_tenant",
      reason: "pre_tenant_provider_rejection",
    });
    assert.deepEqual(decision.auditPolicyDecision?.event?.metadataRedacted, {
      reasonCode: "auth_audit_event",
      targetFamily: "auth_session",
      appendOnly: true,
    });
  });

  test("builds a tenant-scoped auth logout event without exposing session ids", () => {
    const decision = evaluateAuthAuditEventContract(
      readyInput({
        action: "auth.logout",
        organizationId: ORG_ID,
        actorUserId: USER_ID,
        target: {
          type: "auth_session",
          id: "raw-session-id-auth-audit-fixture",
          organizationId: ORG_ID,
        },
        authMetadata: {
          surface: "route_guard",
          provider: "clerk",
          reasonCode: "logout_requested",
          routeKind: "dashboard",
          auditMetadataOnly: true,
          providerFree: true,
          rawProviderPayloadIncluded: false,
          rawSubjectIncluded: false,
          piiIncluded: false,
          clinicalDataIncluded: false,
          credentialIncluded: false,
        },
      }),
    );
    const serialized = JSON.stringify(decision);

    assert.equal(decision.decision, "auth_audit_event_ready");
    assert.equal(decision.auditPolicyDecision?.allowed, true);
    assert.deepEqual(decision.auditPolicyDecision?.event?.target, {
      type: "auth_session",
      organizationId: ORG_ID,
    });
    assert.deepEqual(decision.auditPolicyDecision?.event?.metadataRedacted, {
      reasonCode: "logout_requested",
      provider: "clerk",
      routeFamily: "dashboard",
      targetFamily: "auth_session",
      correlationId: CORRELATION_ID,
      appendOnly: true,
    });
    assert.equal(serialized.includes("raw-session-id-auth-audit-fixture"), false);
  });

  test("blocks tenant-scoped auth audit events that lack server tenant scope", () => {
    const decision = evaluateAuthAuditEventContract(
      readyInput({
        action: "auth.logout",
      }),
    );

    assert.equal(decision.decision, "blocked_before_audit");
    assert.equal(decision.eventReady, false);
    assert.equal(decision.auditPolicyDecision?.allowed, false);
    assert.equal(decision.auditPolicyDecision?.outcome, "deny_missing_tenant_scope");
    assert.ok(decision.blockers.some((blocker) => blocker.code === "audit_policy_denied"));
  });

  test("blocks raw auth metadata and does not echo unsafe values", () => {
    const decision = evaluateAuthAuditEventContract(
      readyInput({
        authMetadata: {
          surface: "provider_identity_repository",
          provider: "clerk",
          auditMetadataOnly: true,
          rawProviderPayloadIncluded: true,
          rawSubjectIncluded: true,
          piiIncluded: true,
          clinicalDataIncluded: true,
          credentialIncluded: true,
          subject: RAW_SUBJECT,
          rawProviderPayload: RAW_PAYLOAD,
          email: EMAIL,
          token: TOKEN,
          cookie: COOKIE,
          clinicalText: CLINICAL_TEXT,
        },
      }),
    );
    const serialized = JSON.stringify(decision);

    assert.equal(decision.decision, "blocked_before_audit");
    assert.equal(decision.eventReady, false);
    assert.equal(decision.auditPolicyDecision, undefined);
    for (const code of [
      "auth_metadata_forbidden_keys",
      "raw_provider_payload_included",
      "raw_subject_included",
      "pii_included",
      "clinical_data_included",
      "credential_included",
    ]) {
      assert.ok(decision.blockers.some((blocker) => blocker.code === code));
    }
    for (const unsafe of [
      RAW_SUBJECT,
      RAW_PAYLOAD,
      EMAIL,
      TOKEN,
      COOKIE,
      CLINICAL_TEXT,
    ]) {
      assert.equal(serialized.includes(unsafe), false);
    }
  });

  test("blocks unknown metadata and non-minimized auth audit input", () => {
    const decision = evaluateAuthAuditEventContract(
      readyInput({
        authMetadata: {
          surface: "route_guard",
          provider: "clerk",
          debugLabel: "not allowed",
          auditMetadataOnly: false,
          rawProviderPayloadIncluded: false,
          rawSubjectIncluded: false,
          piiIncluded: false,
          clinicalDataIncluded: false,
          credentialIncluded: false,
        },
      }),
    );

    assert.equal(decision.decision, "blocked_before_audit");
    assert.ok(decision.blockers.some((blocker) => blocker.code === "auth_metadata_unknown_keys"));
    assert.ok(
      decision.blockers.some((blocker) => blocker.code === "audit_metadata_not_minimized"),
    );
  });

  test("asks the user before cost credentials real data or production auth audit writes", () => {
    const decision = evaluateAuthAuditEventContract(
      readyInput({
        costApprovalRequired: true,
        realDataRequested: true,
        productionUseRequested: true,
      }),
    );

    assert.equal(decision.decision, "must_ask_user");
    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.eventReady, false);
    assert.equal(decision.auditPolicyDecision, undefined);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "cost_or_credentials_required"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "real_data_requested"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "production_requested"));
  });
});

function readyInput(
  overrides: Partial<AuthAuditEventContractInput> = {},
): AuthAuditEventContractInput {
  return {
    action: "auth.provider_callback_rejected",
    occurredAt: OCCURRED_AT,
    correlationId: CORRELATION_ID,
    authMetadata: {
      surface: "auth_audit_event",
      provider: "clerk",
      reasonCode: "auth_audit_fixture",
      providerFree: true,
      auditMetadataOnly: true,
      canUseRealData: false,
      productionAllowed: false,
      rawProviderPayloadIncluded: false,
      rawSubjectIncluded: false,
      piiIncluded: false,
      clinicalDataIncluded: false,
      credentialIncluded: false,
    },
    ...overrides,
  };
}
