import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  PROVIDER_IDENTITY_MAPPING_BOUNDARY,
  buildDefaultProviderIdentityMappingInput,
  evaluateProviderIdentityMapping,
} from "../../src/modules/auth/index.js";
import type { ProviderIdentityMappingInput } from "../../src/modules/auth/index.js";
import type { OrganizationId, UserId } from "../../src/modules/core/types.js";

const USER_ID = "user_provider_mapping_fixture" as UserId;
const ORG_ID = "org_provider_mapping_fixture" as OrganizationId;

describe("provider identity mapping contract", () => {
  test("keeps provider identity mapping provider-free and payload-free", () => {
    assert.deepEqual(PROVIDER_IDENTITY_MAPPING_BOUNDARY, {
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
      rawProviderPayloadAllowed: false,
    });
  });

  test("default input can continue locally but blocks real identity mapping", () => {
    const decision = evaluateProviderIdentityMapping(
      buildDefaultProviderIdentityMappingInput("clerk"),
    );

    assert.equal(decision.provider, "clerk");
    assert.equal(decision.decision, "blocked_before_real_data");
    assert.equal(decision.canContinueLocally, true);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.candidate, undefined);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "provider_subject_missing"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "internal_user_link_missing"));
    assert.equal(JSON.stringify(decision.safeSummary).includes("auth provider selection"), false);
    assert.equal(decision.auditSafeMetadata.surface, "provider_identity_mapping");
    assert.equal(decision.auditSafeMetadata.provider, "clerk");
    assert.equal(decision.auditSafeMetadata.subjectPresent, false);
    assert.equal(decision.auditSafeMetadata.canAuthenticateUser, false);
  });

  test("creates only an internal identity candidate and never authenticates a real user", () => {
    const decision = evaluateProviderIdentityMapping(readyInput());

    assert.equal(decision.decision, "provider_free_candidate_ready");
    assert.equal(decision.blockers.length, 0);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.productionAllowed, false);
    assert.equal(decision.candidate?.provider, "clerk");
    assert.equal(decision.candidate?.userId, USER_ID);
    assert.equal(decision.candidate?.activeOrganizationId, ORG_ID);
    assert.equal(decision.candidate?.identityAuthority, "internal_identity_link");
    assert.equal(decision.candidate?.tenantAuthority, "server_resolved_internal_membership");
    assert.equal(decision.candidate?.clinicalAuthority, "internal_clinical_profile");
    assert.equal(decision.candidate?.providerRolesClinicalAuthority, false);
    assert.equal(decision.safeSummary.candidateReady, true);
    assert.equal(decision.safeSummary.canAuthenticateUser, false);
    assert.equal(decision.safeSummary.rawProviderPayloadIncluded, false);
    assert.equal(decision.auditSafeMetadata.candidateReady, true);
    assert.equal(decision.auditSafeMetadata.activeOrganizationResolvedServerSide, true);
    assert.equal(decision.auditSafeMetadata.activeMembershipResolved, true);
    assert.equal(decision.auditSafeMetadata.rbacMappingDeclared, true);
    assert.equal(decision.auditSafeMetadata.canAuthenticateUser, false);
    assert.equal(decision.auditSafeMetadata.canUseRealData, false);
  });

  test("reports a link-only state when provider subject is trusted but no internal user link exists", () => {
    const decision = evaluateProviderIdentityMapping(
      readyInput({
        internalUserLinkResolved: false,
        internalUserId: undefined,
      }),
    );

    assert.equal(decision.decision, "requires_internal_identity_repository");
    assert.equal(decision.canUseRealData, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "internal_user_link_missing"));
  });

  test("blocks client supplied or user-editable provider subjects", () => {
    const clientSupplied = evaluateProviderIdentityMapping(
      readyInput({
        providerSubjectSource: "client_supplied",
        providerSubjectServerVerified: true,
      }),
    );

    const userEditable = evaluateProviderIdentityMapping(
      readyInput({
        providerSubjectSource: "user_editable_metadata",
        providerSubjectServerVerified: true,
        userEditableMetadataAuthoritative: true,
      }),
    );

    assert.equal(clientSupplied.canUseRealData, false);
    assert.ok(
      clientSupplied.blockers.some((blocker) => blocker.code === "provider_subject_untrusted"),
    );
    assert.ok(
      userEditable.blockers.some(
        (blocker) => blocker.code === "user_editable_metadata_authoritative",
      ),
    );
    assert.equal(JSON.stringify(userEditable.auditSafeMetadata).includes(USER_ID), false);
    assert.equal(JSON.stringify(userEditable.auditSafeMetadata).includes(ORG_ID), false);
  });

  test("blocks provider roles and provider clinical metadata as clinical authority", () => {
    const decision = evaluateProviderIdentityMapping(
      readyInput({
        providerRoleAuthoritativeForClinicalAccess: true,
        clinicalProfileLoadedFromInternalStore: false,
        roleProfileBoundaryEnforced: false,
      }),
    );

    assert.equal(decision.canUseRealData, false);
    assert.ok(
      decision.blockers.some(
        (blocker) => blocker.code === "provider_role_authoritative_for_clinical_access",
      ),
    );
    assert.ok(decision.blockers.some((blocker) => blocker.code === "clinical_profile_from_provider"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "role_profile_boundary_missing"));
  });

  test("blocks tenant and RBAC mapping before protected app access", () => {
    const decision = evaluateProviderIdentityMapping(
      readyInput({
        activeOrganizationResolvedServerSide: false,
        activeOrganizationId: undefined,
        activeMembershipResolved: false,
        rbacPermissionMappingDeclared: false,
      }),
    );

    assert.equal(decision.canUseRealData, false);
    assert.ok(
      decision.blockers.some(
        (blocker) => blocker.code === "active_organization_not_server_resolved",
      ),
    );
    assert.ok(decision.blockers.some((blocker) => blocker.code === "active_membership_missing"));
    assert.ok(decision.blockers.some((blocker) => blocker.code === "rbac_mapping_missing"));
  });

  test("asks the user before cost credentials real data or production traffic", () => {
    const decision = evaluateProviderIdentityMapping(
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

  test("blocks unsupported providers and raw provider payload logging", () => {
    const decision = evaluateProviderIdentityMapping(
      readyInput({
        provider: "local_dev",
        auditMetadataOnly: false,
        rawProviderPayloadLoggingAllowed: true,
        localEvidence: ["do-not-leak-provider-subject-or-email"],
      }),
    );

    assert.equal(decision.canUseRealData, false);
    assert.ok(decision.blockers.some((blocker) => blocker.code === "unsupported_provider"));
    assert.ok(
      decision.blockers.some(
        (blocker) => blocker.code === "raw_provider_payload_logging_allowed",
      ),
    );
    assert.equal(JSON.stringify(decision).includes("do-not-leak-provider-subject-or-email"), false);
  });
});

function readyInput(
  overrides: Partial<ProviderIdentityMappingInput> = {},
): ProviderIdentityMappingInput {
  return {
    provider: "clerk",
    providerSubjectPresent: true,
    providerSubjectSource: "server_session",
    providerSubjectServerVerified: true,
    internalUserLinkResolved: true,
    internalUserId: USER_ID,
    activeOrganizationResolvedServerSide: true,
    activeOrganizationId: ORG_ID,
    activeMembershipResolved: true,
    rbacPermissionMappingDeclared: true,
    roleProfileBoundaryEnforced: true,
    clinicalProfileLoadedFromInternalStore: true,
    userEditableMetadataAuthoritative: false,
    providerRoleAuthoritativeForClinicalAccess: false,
    auditMetadataOnly: true,
    rawProviderPayloadLoggingAllowed: false,
    ...overrides,
  };
}
