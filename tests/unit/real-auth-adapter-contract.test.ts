import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUTH_PROVIDER_CANDIDATES,
  REAL_AUTH_ADAPTER_CONTRACT_BOUNDARY,
  buildDefaultRealAuthAdapterContractInput,
  evaluateRealAuthAdapterContract,
  getAuthProviderCandidate,
  getInitialAuthProviderRecommendation,
} from "../../src/modules/auth/index.js";
import type { RealAuthAdapterContractInput } from "../../src/modules/auth/index.js";

describe("real auth adapter contract", () => {
  test("keeps the real auth contract provider-free and middleware-free", () => {
    assert.deepEqual(REAL_AUTH_ADAPTER_CONTRACT_BOUNDARY, {
      providerFree: true,
      databaseRequired: false,
      networkRequired: false,
      sdkRequired: false,
      credentialsRequired: false,
      realUserDataRequired: false,
      realTenantDataRequired: false,
      realClinicalDataRequired: false,
      middlewareInstalled: false,
      deterministicOnly: true,
    });
  });

  test("keeps provider candidates explicit and provisional", () => {
    const providers = AUTH_PROVIDER_CANDIDATES.map((candidate) => candidate.provider);
    const recommendation = getInitialAuthProviderRecommendation();

    assert.deepEqual(providers, ["clerk", "supabase", "authjs"]);
    assert.equal(recommendation.provider, "clerk");
    assert.equal(recommendation.decision, "recommended_for_mvp");
    assert.ok(getAuthProviderCandidate("clerk").score > getAuthProviderCandidate("supabase").score);
    assert.ok(getAuthProviderCandidate("supabase").score > getAuthProviderCandidate("authjs").score);
    assert.equal(recommendation.sourceReviewedAt, "2026-05-21");
  });

  test("default candidate can continue locally but blocks real data before provider configuration", () => {
    const decision = evaluateRealAuthAdapterContract(
      buildDefaultRealAuthAdapterContractInput("clerk"),
    );

    assert.equal(decision.provider, "clerk");
    assert.equal(decision.decision, "blocked_before_real_data");
    assert.equal(decision.canContinueLocally, true);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "real_provider_not_configured"));
    assert.equal(JSON.stringify(decision.safeSummary).includes("auth provider candidate matrix"), false);
  });

  test("allows real data only when every real auth gate is explicitly satisfied", () => {
    const decision = evaluateRealAuthAdapterContract(readyInput());

    assert.equal(decision.decision, "provider_free_contract_ready");
    assert.equal(decision.blockers.length, 0);
    assert.equal(decision.canUseRealData, true);
    assert.equal(decision.productionAllowed, true);
    assert.equal(decision.mustAskUserNow, false);
  });

  test("asks the user before cost credentials real data or production traffic", () => {
    const decision = evaluateRealAuthAdapterContract(
      readyInput({
        costApprovalRequired: true,
        realDataRequested: true,
        productionUseRequested: true,
      }),
    );

    assert.equal(decision.decision, "must_ask_user");
    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.canUseRealData, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "cost_or_credentials_required"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "real_data_requested"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "production_requested"));
  });

  test("blocks user-editable provider metadata as an authorization source", () => {
    const decision = evaluateRealAuthAdapterContract(
      readyInput({
        provider: "supabase",
        userEditableMetadataAuthoritative: true,
      }),
    );

    assert.equal(decision.canUseRealData, false);
    assert.ok(
      decision.blockers.some((blocker) => blocker.code === "user_editable_metadata_authoritative"),
    );
  });

  test("blocks jwt-only sessions without revocation strategy for clinical SaaS use", () => {
    const decision = evaluateRealAuthAdapterContract(
      readyInput({
        provider: "authjs",
        sessionStrategy: "jwt_session",
      }),
    );

    assert.equal(decision.canUseRealData, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "jwt_session_not_revocable"));
  });

  test("blocks provider secret exposure and raw provider payload logging", () => {
    const decision = evaluateRealAuthAdapterContract(
      readyInput({
        providerSecretsServerSideOnly: false,
        rawProviderPayloadLoggingAllowed: true,
      }),
    );

    assert.equal(decision.canUseRealData, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "provider_secret_exposure"));
    assert.ok(
      decision.blockers.some((blocker) => blocker.code === "raw_provider_payload_logging_allowed"),
    );
  });

  test("fails closed for unsupported providers", () => {
    const decision = evaluateRealAuthAdapterContract(
      readyInput({
        provider: "unknown",
      }),
    );

    assert.equal(decision.canUseRealData, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "unsupported_provider"));
  });
});

function readyInput(
  overrides: Partial<RealAuthAdapterContractInput> = {},
): RealAuthAdapterContractInput {
  return {
    provider: "clerk",
    realProviderConfigured: true,
    sessionStrategy: "managed_provider_session",
    serverSessionResolved: true,
    sessionExpiryValidated: true,
    activeOrganizationResolvedServerSide: true,
    membershipSyncedServerSide: true,
    rbacPermissionMappingDeclared: true,
    customPermissionClaimsServerReadable: true,
    roleProfileBoundaryEnforced: true,
    clinicalProfileValidationExternalized: true,
    userEditableMetadataAuthoritative: false,
    providerSecretsServerSideOnly: true,
    auditMetadataOnly: true,
    rawProviderPayloadLoggingAllowed: false,
    ...overrides,
  };
}
