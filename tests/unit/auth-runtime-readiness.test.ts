import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUTH_RUNTIME_READINESS_BOUNDARY,
  buildDefaultQuickVetAuthRuntimeReadiness,
  evaluateAuthRuntimeReadiness,
} from "../../src/modules/auth/index.js";
import type { AuthRuntimeReadinessInput } from "../../src/modules/auth/index.js";

describe("auth runtime readiness", () => {
  test("keeps the readiness contract provider-free and deterministic", () => {
    assert.deepEqual(AUTH_RUNTIME_READINESS_BOUNDARY, {
      providerFree: true,
      databaseRequired: false,
      networkRequired: false,
      realClinicalDataRequired: false,
      realTenantDataRequired: false,
      deterministicOnly: true,
    });
  });

  test("default Quick Vet state can continue locally but blocks real data and production", () => {
    const decision = buildDefaultQuickVetAuthRuntimeReadiness();

    assert.equal(decision.canContinueLocally, true);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.mustAskUserNow, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "real_auth_provider_missing"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "server_tenant_scope_missing"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "admin_support_scope_missing"));
  });

  test("blocks local auth in production-like runtimes", () => {
    const decision = evaluateAuthRuntimeReadiness(
      buildReadyInput({
        environment: "production",
        localAuthAllowed: true,
      }),
    );

    assert.equal(decision.productionAllowed, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "local_auth_allowed_in_production"));
  });

  test("blocks real data when tenant scope is not server-resolved", () => {
    const decision = evaluateAuthRuntimeReadiness(
      buildReadyInput({
        serverTenantScopeResolved: false,
      }),
    );

    assert.equal(decision.canUseRealData, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "server_tenant_scope_missing"));
  });

  test("requires server-side session expiry validation before real data", () => {
    const decision = evaluateAuthRuntimeReadiness(
      buildReadyInput({
        sessionExpiryValidationRequired: false,
      }),
    );

    assert.equal(decision.canUseRealData, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "session_expiry_validation_missing"));
  });

  test("blocks when organization role and clinical profile boundaries are collapsed", () => {
    const decision = evaluateAuthRuntimeReadiness(
      buildReadyInput({
        roleProfileBoundaryEnforced: false,
        clinicalProfileValidationRequired: false,
      }),
    );

    assert.ok(decision.blockers.some((blocker) => blocker.code === "role_profile_boundary_missing"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "clinical_profile_validation_missing"));
    assert.equal(decision.canUseRealData, false);
  });

  test("blocks raw sensitive logging before any real user or clinical data", () => {
    const decision = evaluateAuthRuntimeReadiness(
      buildReadyInput({
        auditMetadataOnly: false,
        rawSensitiveLoggingAllowed: true,
      }),
    );

    assert.ok(decision.blockers.some((blocker) => blocker.code === "audit_metadata_not_minimized"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "raw_sensitive_logging_allowed"));
    assert.equal(decision.productionAllowed, false);
  });

  test("requires user approval before real data or production use", () => {
    const decision = evaluateAuthRuntimeReadiness(
      buildReadyInput({
        realDataRequested: true,
      }),
    );

    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.canUseRealData, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "real_data_requested"));
  });

  test("allows production only when every runtime gate is satisfied", () => {
    const decision = evaluateAuthRuntimeReadiness(
      buildReadyInput({
        environment: "production",
        localAuthAllowed: false,
      }),
    );

    assert.equal(decision.decision, "local_contract_ready");
    assert.equal(decision.blockers.length, 0);
    assert.equal(decision.canUseRealData, true);
    assert.equal(decision.productionAllowed, true);
  });

  test("safe summary counts evidence but does not expose raw evidence text", () => {
    const decision = evaluateAuthRuntimeReadiness(
      buildReadyInput({
        localEvidence: ["do not expose this raw tenant evidence"],
        serverTenantScopeResolved: false,
      }),
    );

    assert.equal(decision.safeSummary.localEvidenceCount, 1);
    assert.equal(JSON.stringify(decision.safeSummary).includes("do not expose"), false);
    assert.equal(JSON.stringify(decision.blockers).includes("do not expose"), false);
  });
});

function buildReadyInput(
  overrides: Partial<AuthRuntimeReadinessInput> = {},
): AuthRuntimeReadinessInput {
  return {
    environment: "staging",
    realAuthProviderConfigured: true,
    localAuthAllowed: false,
    serverSessionRequired: true,
    sessionExpiryValidationRequired: true,
    serverTenantScopeRequired: true,
    serverTenantScopeResolved: true,
    activeMembershipRequired: true,
    rbacPermissionMatrixDeclared: true,
    roleProfileBoundaryEnforced: true,
    clinicalProfileValidationRequired: true,
    crossTenantReadBlocked: true,
    crossTenantWriteBlocked: true,
    crossTenantRagBlocked: true,
    adminSupportTenantScoped: true,
    auditMetadataOnly: true,
    rawSensitiveLoggingAllowed: false,
    ...overrides,
  };
}
