import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { OrganizationId, UserId } from "../../src/modules/core/types.js";
import {
  FILE_DELETION_DERIVATIVE_KINDS,
  FILE_TEMPORARY_DOWNLOAD_URL_MAX_TTL_SECONDS,
  PROVIDER_FREE_FILE_ACCESS_BOUNDARY,
  createFileAccessSafeMetadata,
  createFileUploadId,
  decideFileAccess,
  planProviderFreeFileDeletion,
} from "../../src/modules/files/index.js";
import type {
  FileAccessActorSnapshot,
  FileAccessFileSnapshot,
  FileAccessPolicyDecision,
  FileAccessReasonCode,
  FileLifecycleStatus,
} from "../../src/modules/files/index.js";

const ORG_A = "org_files_access_a" as OrganizationId;
const ORG_B = "org_files_access_b" as OrganizationId;
const USER_A = "user_files_access_a" as UserId;

const FULL_OBJECT_KEY =
  "organizations/org_files_access_a/clinical-uploads/file_access_fixture/raw/buddy-private-exam.pdf";
const ORIGINAL_FILE_NAME = "buddy-private-exam.pdf";
const TEMPORARY_URL = "https://storage.example.test/private/buddy-private-exam.pdf?opaque=fixture";
const OPAQUE_DOWNLOAD_CREDENTIAL = "future-provider-credential-fixture";
const RAW_CLINICAL_CONTENT = "synthetic raw clinical content from an exam that must not be logged";

describe("provider-free file access policy", () => {
  test("keeps file access boundary provider-free", () => {
    assert.deepEqual(PROVIDER_FREE_FILE_ACCESS_BOUNDARY, {
      storageProviderRequired: false,
      networkRequired: false,
      externalApiRequired: false,
      realDeletionAllowed: false,
      realClinicalDataRequired: false,
      rawContentLoggingAllowed: false,
      permanentPublicUrlAllowed: false,
      deterministicOnly: true,
    });
  });

  test("allows same-tenant metadata access from a resolved actor", () => {
    const decision = decideFileAccess({
      action: "metadata_read",
      actor: actorFixture(),
      file: fileFixture(),
    });

    assert.equal(decision.outcome, "allow");
    assert.equal(decision.allowed, true);
    assert.deepEqual(decision.reasons, ["same_tenant_access_allowed"]);
    assert.equal(decision.temporaryUrlContract, undefined);
    assert.equal(decision.safeLog.sameTenant, true);
    assert.equal(decision.safeLog.crossTenantAttempt, false);
  });

  test("denies cross-tenant access without returning storage or target details", () => {
    const decision = decideFileAccess({
      action: "download",
      actor: actorFixture({ organizationId: ORG_A }),
      file: fileFixture({ organizationId: ORG_B }),
    });

    assert.equal(decision.outcome, "deny");
    assert.equal(decision.allowed, false);
    assertHasReason(decision, "cross_tenant_blocked");
    assert.equal(decision.temporaryUrlContract, undefined);
    assert.equal(decision.safeLog.sameTenant, false);
    assert.equal(decision.safeLog.crossTenantAttempt, true);
    assertSafeLogExcludesUnsafeValues(decision);
  });

  test("denies access when actor user or organization is absent", () => {
    const cases: readonly {
      readonly name: string;
      readonly actor?: FileAccessActorSnapshot;
      readonly reasons: readonly FileAccessReasonCode[];
    }[] = [
      {
        name: "missing actor",
        actor: undefined,
        reasons: ["missing_actor_user", "missing_actor_organization"],
      },
      {
        name: "missing user",
        actor: { organizationId: ORG_A },
        reasons: ["missing_actor_user"],
      },
      {
        name: "missing organization",
        actor: { userId: USER_A },
        reasons: ["missing_actor_organization"],
      },
    ];

    for (const current of cases) {
      const decision = decideFileAccess({
        action: "download",
        actor: current.actor,
        file: fileFixture(),
      });

      assert.equal(decision.outcome, "deny", current.name);
      assert.equal(decision.allowed, false, current.name);

      for (const reason of current.reasons) {
        assertHasReason(decision, reason);
      }
    }
  });

  test("denies download for rejected, deleted and expired files", () => {
    const blockedLifecycles: readonly FileLifecycleStatus[] = [
      "rejected",
      "deleted",
      "expired",
    ];

    for (const lifecycle of blockedLifecycles) {
      const decision = decideFileAccess({
        action: "download",
        actor: actorFixture(),
        file: fileFixture({ lifecycle }),
      });

      assert.equal(decision.outcome, "deny", lifecycle);
      assert.equal(decision.allowed, false, lifecycle);
      assertHasReason(decision, "download_lifecycle_blocked");
      assert.equal(decision.temporaryUrlContract, undefined);
    }
  });

  test("returns a future temporary download URL contract without provider data", () => {
    const decision = decideFileAccess({
      action: "download",
      actor: actorFixture(),
      file: fileFixture(),
      temporaryUrlExpiresInSeconds: FILE_TEMPORARY_DOWNLOAD_URL_MAX_TTL_SECONDS + 300,
    });

    const contract = decision.temporaryUrlContract;

    assert.equal(decision.outcome, "allow");
    assert.equal(contract?.kind, "future_temporary_download_url");
    assert.equal(contract.providerConfigured, false);
    assert.equal(contract.providerResolved, false);
    assert.equal(contract.providerCallPerformed, false);
    assert.equal(contract.urlReturned, false);
    assert.equal(contract.tokenReturned, false);
    assert.equal(contract.permanentPublicUrlAllowed, false);
    assert.equal(contract.signedUrlRequired, true);
    assert.equal(contract.expiresInSeconds, FILE_TEMPORARY_DOWNLOAD_URL_MAX_TTL_SECONDS);
    assert.equal("url" in contract, false);
    assert.equal("token" in contract, false);
  });

  test("plans provider-free deletion for raw and derived artifacts without deleting anything", () => {
    const decision = planProviderFreeFileDeletion({
      actor: actorFixture(),
      file: fileFixture(),
    });

    assert.equal(decision.outcome, "allow");
    assert.equal(decision.allowed, true);
    assert.equal(decision.plan?.providerConfigured, false);
    assert.equal(decision.plan?.providerCallPerformed, false);
    assert.equal(decision.plan?.destructiveOperationPerformed, false);
    assert.deepEqual(
      decision.plan?.derivatives.map((item) => item.kind),
      FILE_DELETION_DERIVATIVE_KINDS,
    );

    for (const item of decision.plan?.derivatives ?? []) {
      assert.equal(item.futureProviderDeletionRequired, true);
      assert.equal(item.deletionPerformed, false);
    }
  });

  test("keeps object key, original name, URL, token and raw content out of safe log", () => {
    const decision = decideFileAccess({
      action: "download",
      actor: actorFixture(),
      file: fileFixture({
        objectKey: FULL_OBJECT_KEY,
        originalFileName: ORIGINAL_FILE_NAME,
        currentUrl: TEMPORARY_URL,
        accessToken: OPAQUE_DOWNLOAD_CREDENTIAL,
        rawContentPreview: RAW_CLINICAL_CONTENT,
      }),
    });

    assert.equal(decision.safeLog.objectKeyPresent, true);
    assert.match(decision.safeLog.fileIdHash ?? "", /^qvhash_v1_file_/);
    assert.match(decision.safeLog.objectKeyHash ?? "", /^qvhash_v1_storage_object_/);
    assert.equal(decision.safeLog.originalFileNamePresent, true);
    assert.equal(decision.safeLog.urlPresent, true);
    assert.equal(decision.safeLog.tokenPresent, true);
    assert.equal(decision.safeLog.rawContentPresent, true);
    assert.equal(decision.safeLog.metadataRedacted.objectKeyPresent, true);
    assert.equal(decision.safeLog.metadataRedacted.urlPresent, true);
    assert.equal(decision.safeLog.metadataRedacted.tokenPresent, true);
    assert.equal(decision.safeLog.metadataRedacted.rawContentPresent, true);
    assertSafeLogExcludesUnsafeValues(decision);
    assert.equal(JSON.stringify(decision.temporaryUrlContract).includes(TEMPORARY_URL), false);
    assert.equal(JSON.stringify(decision.temporaryUrlContract).includes(OPAQUE_DOWNLOAD_CREDENTIAL), false);
  });

  test("creates central safe metadata for file access without storage details", () => {
    const metadata = createFileAccessSafeMetadata({
      action: "https://storage.example.test/download",
      outcome: "allow",
      urlPresent: true,
      tokenPresent: true,
      reasonCodeCount: 1,
      objectKey: FULL_OBJECT_KEY,
      originalFileName: ORIGINAL_FILE_NAME,
      currentUrl: TEMPORARY_URL,
      accessToken: OPAQUE_DOWNLOAD_CREDENTIAL,
      rawContentPreview: RAW_CLINICAL_CONTENT,
    });

    assert.deepEqual(metadata, {
      action: "[redacted:unsafe_string]",
      outcome: "allow",
      urlPresent: true,
      tokenPresent: true,
      reasonCodeCount: 1,
    });
    assertSafeMetadataExcludesUnsafeValues(metadata);
  });
});

function actorFixture(
  overrides: Partial<FileAccessActorSnapshot> = {},
): FileAccessActorSnapshot {
  return {
    userId: USER_A,
    organizationId: ORG_A,
    ...overrides,
  };
}

function fileFixture(
  overrides: Partial<FileAccessFileSnapshot> = {},
): FileAccessFileSnapshot {
  return {
    fileId: createFileUploadId("file_access_fixture"),
    organizationId: ORG_A,
    owner: {
      userId: USER_A,
    },
    lifecycle: "available",
    sensitivity: "clinical_highly_sensitive",
    mediaKind: "pdf",
    objectKey: FULL_OBJECT_KEY,
    originalFileName: ORIGINAL_FILE_NAME,
    currentUrl: TEMPORARY_URL,
    accessToken: OPAQUE_DOWNLOAD_CREDENTIAL,
    rawContentPreview: RAW_CLINICAL_CONTENT,
    ...overrides,
  };
}

function assertHasReason(
  decision: FileAccessPolicyDecision,
  reason: FileAccessReasonCode,
): void {
  assert.ok(
    decision.reasons.includes(reason),
    `Expected reason code ${reason}; got ${decision.reasons.join(", ")}`,
  );
}

function assertSafeLogExcludesUnsafeValues(decision: FileAccessPolicyDecision): void {
  const safeLogJson = JSON.stringify(decision.safeLog);

  assert.equal(safeLogJson.includes(FULL_OBJECT_KEY), false);
  assert.equal(safeLogJson.includes("file_access_fixture"), false);
  assert.equal(safeLogJson.includes(ORIGINAL_FILE_NAME), false);
  assert.equal(safeLogJson.includes(TEMPORARY_URL), false);
  assert.equal(safeLogJson.includes(OPAQUE_DOWNLOAD_CREDENTIAL), false);
  assert.equal(safeLogJson.includes(RAW_CLINICAL_CONTENT), false);
}

function assertSafeMetadataExcludesUnsafeValues(metadata: unknown): void {
  const metadataJson = JSON.stringify(metadata);

  assert.equal(metadataJson.includes(FULL_OBJECT_KEY), false);
  assert.equal(metadataJson.includes(ORIGINAL_FILE_NAME), false);
  assert.equal(metadataJson.includes(TEMPORARY_URL), false);
  assert.equal(metadataJson.includes(OPAQUE_DOWNLOAD_CREDENTIAL), false);
  assert.equal(metadataJson.includes(RAW_CLINICAL_CONTENT), false);
}
