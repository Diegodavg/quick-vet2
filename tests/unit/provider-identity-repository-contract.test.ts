import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  PROVIDER_IDENTITY_REPOSITORY_CONTRACT_BOUNDARY,
  buildDefaultProviderIdentityRepositoryContractInput,
  evaluateProviderIdentityMapping,
  evaluateProviderIdentityRepositoryContract,
} from "../../src/modules/auth/index.js";
import type { ProviderIdentityRepositoryContractInput } from "../../src/modules/auth/index.js";
import type { OrganizationId, UserId } from "../../src/modules/core/types.js";

const USER_ID = "user_provider_repository_fixture" as UserId;
const ORG_ID = "org_provider_repository_fixture" as OrganizationId;
const PROVIDER_SUBJECT = "provider-subject-repository-fixture";
const RAW_PROVIDER_PAYLOAD = "{\"sub\":\"provider-subject-repository-fixture\"}";
const EMAIL = "vet.repository@example.test";
const TOKEN = "Bearer repository-token";
const COOKIE = "qv_session=repository-cookie";

describe("provider identity repository contract", () => {
  test("keeps the repository contract provider-free and non-executable", () => {
    assert.deepEqual(PROVIDER_IDENTITY_REPOSITORY_CONTRACT_BOUNDARY, {
      providerFree: true,
      databaseRequired: false,
      networkRequired: false,
      sdkRequired: false,
      credentialsRequired: false,
      realUserDataRequired: false,
      realTenantDataRequired: false,
      realClinicalDataRequired: false,
      middlewareInstalled: false,
      repositoryImplemented: false,
      databaseQueryPerformed: false,
      deterministicOnly: true,
      rawProviderSubjectAllowed: false,
      rawProviderPayloadAllowed: false,
      membershipReturned: false,
      clinicalProfileReturned: false,
    });
  });

  test("default input blocks before lookup without leaking local evidence", () => {
    const decision = evaluateProviderIdentityRepositoryContract(
      buildDefaultProviderIdentityRepositoryContractInput("clerk"),
    );

    assert.equal(decision.provider, "clerk");
    assert.equal(decision.decision, "blocked_before_lookup");
    assert.equal(decision.mappingInputReady, false);
    assert.equal(decision.mappingInput, undefined);
    assert.equal(decision.canAuthenticateUser, false);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "provider_subject_missing"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "repository_interface_missing"));
    assert.equal(JSON.stringify(decision.safeSummary).includes("auth safe metadata"), false);
    assert.equal(decision.auditSafeMetadata.surface, "provider_identity_repository");
    assert.equal(decision.auditSafeMetadata.databaseQueryPerformed, false);
    assert.equal(decision.auditSafeMetadata.repositoryImplemented, false);
  });

  test("builds a provider-free mapping input only after an internal link is ready", () => {
    const decision = evaluateProviderIdentityRepositoryContract(readyInput());

    assert.equal(decision.decision, "provider_free_repository_contract_ready");
    assert.equal(decision.blockers.length, 0);
    assert.equal(decision.mappingInputReady, true);
    assert.equal(decision.canAuthenticateUser, false);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.safeSummary.rawSubjectIncluded, false);
    assert.equal(decision.safeSummary.membershipReturned, false);
    assert.equal(decision.safeSummary.clinicalProfileReturned, false);
    assert.equal(decision.mappingInput?.provider, "clerk");
    assert.equal(decision.mappingInput?.internalUserId, USER_ID);
    assert.equal(decision.mappingInput?.activeOrganizationId, ORG_ID);

    const mapping = evaluateProviderIdentityMapping(decision.mappingInput);

    assert.equal(mapping.decision, "provider_free_candidate_ready");
    assert.equal(mapping.candidate?.userId, USER_ID);
    assert.equal(mapping.safeSummary.canAuthenticateUser, false);
  });

  test("reports missing internal links without falling back to local auth", () => {
    const decision = evaluateProviderIdentityRepositoryContract(
      readyInput({
        identityLinkStatus: "missing",
        internalUserId: undefined,
      }),
    );

    assert.equal(decision.decision, "requires_internal_identity_link");
    assert.equal(decision.mappingInputReady, false);
    assert.equal(decision.mappingInput, undefined);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "identity_link_missing"));
    assert.equal(decision.auditSafeMetadata.provider, "clerk");
    assert.equal(decision.auditSafeMetadata.canAuthenticateUser, false);
  });

  test("blocks unsupported providers and untrusted provider subjects", () => {
    const unsupported = evaluateProviderIdentityRepositoryContract(
      readyInput({
        provider: "local_dev",
      }),
    );
    const clientSubject = evaluateProviderIdentityRepositoryContract(
      readyInput({
        providerSubjectSource: "client_supplied",
        providerSubjectServerVerified: true,
      }),
    );

    assert.equal(unsupported.decision, "blocked_before_lookup");
    assert.ok(unsupported.blockers.some((blocker) => blocker.code === "unsupported_provider"));
    assert.equal(clientSubject.decision, "blocked_before_lookup");
    assert.ok(
      clientSubject.blockers.some((blocker) => blocker.code === "provider_subject_untrusted"),
    );
  });

  test("blocks ambiguous stale and blocked identity links", () => {
    const ambiguous = evaluateProviderIdentityRepositoryContract(
      readyInput({ identityLinkStatus: "ambiguous" }),
    );
    const stale = evaluateProviderIdentityRepositoryContract(
      readyInput({ identityLinkStatus: "stale" }),
    );
    const blocked = evaluateProviderIdentityRepositoryContract(
      readyInput({ identityLinkStatus: "blocked" }),
    );

    assert.ok(ambiguous.blockers.some((blocker) => blocker.code === "identity_link_ambiguous"));
    assert.ok(stale.blockers.some((blocker) => blocker.code === "identity_link_stale"));
    assert.ok(blocked.blockers.some((blocker) => blocker.code === "identity_link_blocked"));
  });

  test("blocks raw subjects payloads final memberships and clinical profiles", () => {
    const decision = evaluateProviderIdentityRepositoryContract(
      readyInput({
        rawProviderSubjectReturned: true,
        membershipReturned: true,
        clinicalProfileReturned: true,
        rawProviderPayloadLoggingAllowed: true,
        auditMetadataOnly: false,
        localEvidence: [
          PROVIDER_SUBJECT,
          RAW_PROVIDER_PAYLOAD,
          EMAIL,
          TOKEN,
          COOKIE,
        ],
      }),
    );
    const serialized = JSON.stringify(decision);

    assert.equal(decision.mappingInputReady, false);
    assert.ok(
      decision.blockers.some((blocker) => blocker.code === "raw_provider_subject_returned"),
    );
    assert.ok(decision.blockers.some((blocker) => blocker.code === "membership_returned"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "clinical_profile_returned"));
    assert.ok(
      decision.blockers.some(
        (blocker) => blocker.code === "raw_provider_payload_logging_allowed",
      ),
    );
    for (const unsafeValue of [
      PROVIDER_SUBJECT,
      RAW_PROVIDER_PAYLOAD,
      EMAIL,
      TOKEN,
      COOKIE,
    ]) {
      assert.equal(serialized.includes(unsafeValue), false);
    }
  });

  test("asks the user before cost credentials real data or production traffic", () => {
    const decision = evaluateProviderIdentityRepositoryContract(
      readyInput({
        costApprovalRequired: true,
        realDataRequested: true,
        productionUseRequested: true,
      }),
    );

    assert.equal(decision.decision, "must_ask_user");
    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.mappingInputReady, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "cost_or_credentials_required"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "real_data_requested"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "production_requested"));
  });
});

function readyInput(
  overrides: Partial<ProviderIdentityRepositoryContractInput> = {},
): ProviderIdentityRepositoryContractInput {
  return {
    provider: "clerk",
    providerSubjectPresent: true,
    providerSubjectSource: "server_session",
    providerSubjectServerVerified: true,
    repositoryInterfaceDeclared: true,
    lookupUsesProviderSubjectHash: true,
    identityLinkStatus: "linked",
    internalUserId: USER_ID,
    activeOrganizationResolvedServerSide: true,
    activeOrganizationId: ORG_ID,
    activeMembershipResolved: true,
    rbacPermissionMappingDeclared: true,
    roleProfileBoundaryEnforced: true,
    clinicalProfileLoadedFromInternalStore: true,
    rawProviderSubjectReturned: false,
    membershipReturned: false,
    clinicalProfileReturned: false,
    auditMetadataOnly: true,
    rawProviderPayloadLoggingAllowed: false,
    ...overrides,
  };
}
