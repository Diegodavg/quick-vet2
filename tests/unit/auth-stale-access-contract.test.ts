import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUTH_STALE_ACCESS_CONTRACT_BOUNDARY,
  buildDefaultAuthStaleAccessContractInput,
  evaluateAuthStaleAccessContract,
} from "../../src/modules/auth/index.js";
import type {
  AuthStaleAccessBlockerCode,
  AuthStaleAccessContractInput,
} from "../../src/modules/auth/index.js";
import type { OrganizationId } from "../../src/modules/core/types.js";

const NOW = "2026-05-21T12:00:00.000Z" as AuthStaleAccessContractInput["now"];
const FUTURE = "2099-01-01T00:00:00.000Z" as AuthStaleAccessContractInput["sessionExpiresAt"];
const PAST = "2020-01-01T00:00:00.000Z" as AuthStaleAccessContractInput["sessionExpiresAt"];
const ORG_ID = "org_auth_stale_access_fixture" as OrganizationId;

const RAW_SUBJECT = "provider-subject-stale-access-fixture";
const RAW_PAYLOAD = "{\"sub\":\"provider-subject-stale-access-fixture\"}";
const EMAIL = "vet.stale@example.test";
const TOKEN = "Bearer stale-access-token";
const COOKIE = "qv_session=stale-access-cookie";
const CLINICAL_TEXT = "synthetic clinical message must not leak";

describe("auth stale access contract", () => {
  test("keeps anti-stale access checks provider-free and non-executable", () => {
    assert.deepEqual(AUTH_STALE_ACCESS_CONTRACT_BOUNDARY, {
      providerFree: true,
      databaseRequired: false,
      networkRequired: false,
      sdkRequired: false,
      credentialsRequired: false,
      realUserDataRequired: false,
      realTenantDataRequired: false,
      realClinicalDataRequired: false,
      deterministicOnly: true,
      providerClaimsAuthoritative: false,
      clientClaimsAuthoritative: false,
      rawProviderPayloadAllowed: false,
      piiAllowed: false,
      clinicalDataAllowed: false,
    });
  });

  test("default input blocks before trusting stale session or membership state", () => {
    const decision = evaluateAuthStaleAccessContract(
      buildDefaultAuthStaleAccessContractInput(),
    );

    assert.equal(decision.decision, "stale_access_blocked");
    assert.equal(decision.accessAllowedByContract, false);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assertHasBlockers(decision.blockers, [
      "missing_session",
      "session_revocation_not_checked",
      "session_version_not_checked",
      "tenant_not_server_resolved",
      "membership_not_server_resolved",
      "membership_not_active",
      "membership_identity_mismatch",
      "rbac_not_recomputed",
      "clinical_profile_not_recomputed",
    ]);
    assert.equal(decision.safeSummary.localEvidenceCount, 4);
    assert.equal(JSON.stringify(decision.safeSummary).includes("auth policy"), false);
    assert.equal(decision.auditSafeMetadata.surface, "auth_stale_access_contract");
  });

  test("allows only when server session revocation membership RBAC and profile are fresh", () => {
    const decision = evaluateAuthStaleAccessContract(readyInput());

    assert.equal(decision.decision, "anti_stale_contract_ready");
    assert.equal(decision.accessAllowedByContract, true);
    assert.equal(decision.blockers.length, 0);
    assert.equal(decision.safeSummary.sessionUsable, true);
    assert.equal(decision.safeSummary.providerClaimsTrusted, true);
    assert.equal(decision.safeSummary.activeMembershipResolved, true);
    assert.equal(decision.safeSummary.sessionMembershipStale, false);
    assert.equal(decision.auditSafeMetadata.activeMembershipResolved, true);
  });

  test("blocks revoked and expired sessions even when cached membership looks active", () => {
    const revoked = evaluateAuthStaleAccessContract(
      readyInput({
        sessionStatus: "revoked",
      }),
    );
    const expiredByStatus = evaluateAuthStaleAccessContract(
      readyInput({
        sessionStatus: "expired",
      }),
    );
    const expiredByTimestamp = evaluateAuthStaleAccessContract(
      readyInput({
        sessionExpiresAt: PAST,
      }),
    );

    assertHasBlockers(revoked.blockers, ["revoked_session"]);
    assertHasBlockers(expiredByStatus.blockers, ["expired_session"]);
    assertHasBlockers(expiredByTimestamp.blockers, ["expired_session"]);
    assert.equal(revoked.accessAllowedByContract, false);
    assert.equal(expiredByStatus.accessAllowedByContract, false);
    assert.equal(expiredByTimestamp.accessAllowedByContract, false);
  });

  test("blocks stale authoritative or client-supplied provider claims", () => {
    const decision = evaluateAuthStaleAccessContract(
      readyInput({
        providerClaimsAuthoritative: true,
        providerClaimsStale: true,
        providerClaimsClientSupplied: true,
      }),
    );

    assert.equal(decision.decision, "stale_access_blocked");
    assert.equal(decision.safeSummary.providerClaimsTrusted, false);
    assertHasBlockers(decision.blockers, [
      "provider_claims_authoritative",
      "provider_claims_stale",
      "provider_claims_client_supplied",
    ]);
  });

  test("blocks removed suspended missing or stale session memberships", () => {
    const removed = evaluateAuthStaleAccessContract(
      readyInput({
        serverMembershipStatus: "removed",
        sessionMembershipStatus: "active",
      }),
    );
    const suspended = evaluateAuthStaleAccessContract(
      readyInput({
        serverMembershipStatus: "suspended",
        sessionMembershipStatus: "active",
      }),
    );
    const missing = evaluateAuthStaleAccessContract(
      readyInput({
        serverMembershipStatus: "missing",
        sessionMembershipStatus: "active",
      }),
    );

    for (const decision of [removed, suspended, missing]) {
      assert.equal(decision.decision, "stale_access_blocked");
      assert.equal(decision.safeSummary.sessionMembershipStale, true);
      assertHasBlockers(decision.blockers, [
        "membership_not_active",
        "session_membership_stale",
      ]);
    }

    assertHasBlockers(missing.blockers, ["membership_missing"]);
  });

  test("blocks malformed timestamps and missing server-side freshness checks", () => {
    const decision = evaluateAuthStaleAccessContract(
      readyInput({
        now: "not-a-date" as AuthStaleAccessContractInput["now"],
        sessionExpiresAt: "also-not-a-date" as AuthStaleAccessContractInput["sessionExpiresAt"],
        sessionRevocationCheckedServerSide: false,
        sessionVersionCheckedServerSide: false,
      }),
    );

    assert.equal(decision.safeSummary.sessionUsable, false);
    assertHasBlockers(decision.blockers, [
      "malformed_session_timestamp",
      "session_revocation_not_checked",
      "session_version_not_checked",
    ]);
  });

  test("blocks unsafe payload flags without echoing unsafe values", () => {
    const decision = evaluateAuthStaleAccessContract(
      readyInput({
        rawProviderPayloadIncluded: true,
        rawSubjectIncluded: true,
        piiIncluded: true,
        clinicalDataIncluded: true,
        credentialIncluded: true,
        localEvidence: [
          RAW_SUBJECT,
          RAW_PAYLOAD,
          EMAIL,
          TOKEN,
          COOKIE,
          CLINICAL_TEXT,
        ],
      }),
    );
    const serialized = JSON.stringify(decision);

    assertHasBlockers(decision.blockers, [
      "raw_provider_payload_included",
      "raw_subject_included",
      "pii_included",
      "clinical_data_included",
      "credential_included",
    ]);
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

  test("asks the user before cost credentials real data or production checks", () => {
    const decision = evaluateAuthStaleAccessContract(
      readyInput({
        costApprovalRequired: true,
        realDataRequested: true,
        productionUseRequested: true,
      }),
    );

    assert.equal(decision.decision, "must_ask_user");
    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assertHasBlockers(decision.blockers, [
      "cost_or_credentials_required",
      "real_data_requested",
      "production_requested",
    ]);
  });
});

function readyInput(
  overrides: Partial<AuthStaleAccessContractInput> = {},
): AuthStaleAccessContractInput {
  return {
    sessionStatus: "active",
    sessionIdentityResolved: true,
    sessionExpiresAt: FUTURE,
    now: NOW,
    sessionRevocationCheckedServerSide: true,
    sessionVersionCheckedServerSide: true,
    providerClaimsAuthoritative: false,
    providerClaimsStale: false,
    providerClaimsClientSupplied: false,
    activeOrganizationResolvedServerSide: true,
    activeOrganizationId: ORG_ID,
    membershipResolvedServerSide: true,
    serverMembershipStatus: "active",
    sessionMembershipStatus: "active",
    membershipBelongsToIdentity: true,
    rbacRecomputedServerSide: true,
    clinicalProfileRecomputedServerSide: true,
    rawProviderPayloadIncluded: false,
    rawSubjectIncluded: false,
    piiIncluded: false,
    clinicalDataIncluded: false,
    credentialIncluded: false,
    ...overrides,
  };
}

function assertHasBlockers(
  blockers: readonly { readonly code: AuthStaleAccessBlockerCode }[],
  codes: readonly AuthStaleAccessBlockerCode[],
): void {
  for (const code of codes) {
    assert.ok(
      blockers.some((blocker) => blocker.code === code),
      `Expected blocker ${code}`,
    );
  }
}
