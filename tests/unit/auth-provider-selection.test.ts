import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUTH_PROVIDER_SELECTION_BOUNDARY,
  DEV_AUTH_SESSION_IDS,
  LocalAuthAdapter,
  UnavailableRealAuthAdapter,
  buildDefaultRealAuthAdapterContractInput,
  selectAuthProviderAdapter,
} from "../../src/modules/auth/index.js";
import type { RealAuthAdapterContractInput } from "../../src/modules/auth/index.js";

describe("auth provider selection", () => {
  test("keeps provider selection provider-free and middleware-free", () => {
    assert.deepEqual(AUTH_PROVIDER_SELECTION_BOUNDARY, {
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

  test("selects local auth adapter only when local runtime guard allows it", async () => {
    const decision = selectAuthProviderAdapter({
      requestedProvider: "local_dev",
      localRuntimeGuard: {
        runtimeEnvironment: "development",
        allowLocalAuth: true,
        source: "unit-test",
      },
    });

    assert.equal(decision.outcome, "local_adapter_selected");
    assert.equal(decision.adapterKind, "local_dev");
    assert.ok(decision.adapter instanceof LocalAuthAdapter);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.middlewareInstalled, false);
    assert.equal(decision.realSdkInstalled, false);
    assert.equal(decision.safeSummary.reasonCount, 0);
    assert.equal(decision.auditSafeMetadata.surface, "auth_provider_selection");
    assert.equal(decision.auditSafeMetadata.provider, "local_dev");
    assert.equal(decision.auditSafeMetadata.localAuthAllowed, true);
    assert.equal(decision.auditSafeMetadata.canAuthenticateUser, false);

    const session = await decision.adapter?.getSession({
      sessionId: DEV_AUTH_SESSION_IDS.ownerVet,
    });

    assert.equal(session?.ok, true);
    assert.equal(session?.provider, "local_dev");
  });

  test("blocks local auth in production-like runtimes without creating an adapter", () => {
    const decision = selectAuthProviderAdapter({
      requestedProvider: "local_dev",
      localRuntimeGuard: {
        runtimeEnvironment: "production",
        allowLocalAuth: true,
        source: "unit-test",
      },
    });

    assert.equal(decision.outcome, "selection_blocked");
    assert.equal(decision.adapterKind, "none");
    assert.equal(decision.adapter, undefined);
    assert.ok(decision.reasonCodes.includes("local_auth_blocked_in_production_like_environment"));
    assert.equal(decision.safeSummary.canUseRealData, false);
    assert.equal(decision.auditSafeMetadata.localAuthAllowed, false);
  });

  test("returns fail-closed unavailable adapters for real providers", async () => {
    const decision = selectAuthProviderAdapter({
      requestedProvider: "clerk",
      realAuthContract: buildDefaultRealAuthAdapterContractInput("clerk"),
    });

    assert.equal(decision.outcome, "real_adapter_unavailable");
    assert.equal(decision.adapterKind, "unavailable_real");
    assert.ok(decision.adapter instanceof UnavailableRealAuthAdapter);
    assert.ok(decision.reasonCodes.includes("real_adapter_not_implemented"));
    assert.ok(decision.reasonCodes.includes("real_provider_not_configured"));
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.realSdkInstalled, false);
    assert.equal(decision.auditSafeMetadata.provider, "clerk");
    assert.equal(decision.auditSafeMetadata.adapterKind, "unavailable_real");
    assert.equal(decision.auditSafeMetadata.reasonCount, decision.reasonCodes.length);
    assert.equal(decision.auditSafeMetadata.rawProviderPayloadIncluded, false);

    const session = await decision.adapter?.getSession({
      sessionId: "should-not-leak-session-id",
    });

    assert.equal(session?.ok, false);
    assert.equal(session?.provider, "clerk");
    if (session?.ok === false) {
      assert.equal(session.error.code, "session_unavailable");
      assert.equal(JSON.stringify(session.error).includes("should-not-leak-session-id"), false);
      assert.ok(session.error.requiredActions.some((action) => action.includes("Do not install")));
    }
  });

  test("keeps real provider adapter unavailable even when the contract is locally satisfied", async () => {
    const decision = selectAuthProviderAdapter({
      requestedProvider: "supabase",
      realAuthContract: readyContract({ provider: "supabase" }),
    });

    assert.equal(decision.realAuthContract?.canUseRealData, true);
    assert.equal(decision.outcome, "real_adapter_unavailable");
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);

    const signOut = await decision.adapter?.signOut({
      sessionId: "raw-provider-session",
    });

    assert.equal(signOut?.ok, false);
    if (signOut?.ok === false) {
      assert.equal(signOut.error.code, "unsupported_operation");
      assert.equal(JSON.stringify(signOut.error).includes("raw-provider-session"), false);
    }
  });

  test("blocks mismatched requested provider and real auth contract", () => {
    const decision = selectAuthProviderAdapter({
      requestedProvider: "clerk",
      realAuthContract: readyContract({ provider: "supabase" }),
    });

    assert.equal(decision.outcome, "selection_blocked");
    assert.equal(decision.adapterKind, "none");
    assert.equal(decision.adapter, undefined);
    assert.ok(decision.reasonCodes.includes("provider_contract_mismatch"));
  });

  test("blocks unsupported provider choices", () => {
    const decision = selectAuthProviderAdapter({
      requestedProvider: "unknown",
    });

    assert.equal(decision.outcome, "selection_blocked");
    assert.equal(decision.adapterKind, "none");
    assert.ok(decision.reasonCodes.includes("unsupported_provider"));
  });
});

function readyContract(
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
