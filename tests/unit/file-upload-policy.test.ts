import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { OrganizationId, UserId } from "../../src/modules/core/types.js";
import {
  FILE_UPLOAD_SIZE_LIMITS_BYTES,
  PROVIDER_FREE_FILE_UPLOAD_BOUNDARY,
  createFileUploadId,
  createFileUploadSafeMetadata,
  decideClinicalFileUpload,
} from "../../src/modules/files/index.js";
import type {
  FileUploadPolicyDecision,
  FileUploadPolicyInput,
} from "../../src/modules/files/index.js";

const FIXTURE_ORG = "org_files_fixture" as OrganizationId;
const FIXTURE_USER = "user_files_fixture" as UserId;
const RAW_CLINICAL_CONTENT = "synthetic raw clinical content that must never be logged";
const ORIGINAL_FILE_NAME = "buddy-private-ultrasound.pdf";
const BASE64_CONTENT = "c3ludGhldGljLWJhc2U2NC1jb250ZW50";
const EXTERNAL_URL = "https://files.example.test/private/buddy-private-ultrasound.pdf";
const OPAQUE_CREDENTIAL_VALUE = "fixture-upload-credential-value";

describe("provider-free clinical file upload policy", () => {
  test("keeps file upload boundary provider-free and deterministic", () => {
    assert.deepEqual(PROVIDER_FREE_FILE_UPLOAD_BOUNDARY, {
      storageProviderRequired: false,
      networkRequired: false,
      externalApiRequired: false,
      realClinicalDataRequired: false,
      rawContentLoggingAllowed: false,
      deterministicOnly: true,
    });
  });

  test("accepts PDF clinical upload with future storage reference only", () => {
    const decision = decideClinicalFileUpload(
      validUpload({
        uploadId: createFileUploadId("upload_pdf_fixture"),
        declaredMediaKind: "pdf",
        declaredMimeType: "application/pdf",
        originalFileName: ORIGINAL_FILE_NAME,
        sizeBytes: 2 * 1024 * 1024,
      }),
    );

    assert.equal(decision.outcome, "accept");
    assert.equal(decision.accepted, true);
    assert.equal(decision.initialLifecycleStatus, "quarantined");
    assert.equal(decision.clinicalProcessingAllowed, false);
    assert.equal(decision.securityScanRequired, true);
    assert.equal(decision.mediaKind, "pdf");
    assert.equal(decision.sensitivity, "clinical_highly_sensitive");
    assert.equal(decision.maxSizeBytes, FILE_UPLOAD_SIZE_LIMITS_BYTES.pdf);
    assert.equal(decision.storageReference?.kind, "future_storage_object");
    assert.equal(decision.storageReference?.providerConfigured, false);
    assert.equal(decision.storageReference?.permanentPublicUrlAllowed, false);
    assert.equal(decision.storageReference?.signedUrlRequired, true);
    assert.equal(decision.storageReference?.storesOriginalFileName, false);
    assert.equal(decision.storageReference === undefined ? false : "uploadId" in decision.storageReference, false);
    assert.equal(decision.storageReference === undefined ? false : "objectKey" in decision.storageReference, false);
    assert.match(decision.storageReference?.uploadIdHash ?? "", /^qvhash_v1_file_/);
    assert.match(decision.storageReference?.objectKeyHash ?? "", /^qvhash_v1_storage_object_/);
    assert.equal(JSON.stringify(decision.storageReference).includes("upload_pdf_fixture"), false);
    assert.equal(decision.safeLog.storage.futureStorageReferencePlanned, true);
    assert.match(decision.safeLog.uploadIdHash ?? "", /^qvhash_v1_file_/);
    assert.equal(JSON.stringify(decision.safeLog).includes("upload_pdf_fixture"), false);
    assert.equal(decision.safeLog.initialLifecycleStatus, "quarantined");
    assert.equal(decision.safeLog.clinicalProcessingAllowed, false);
    assert.equal(decision.safeLog.securityScanRequired, true);
    assertSafeLogExcludesUnsafeValues(decision);
  });

  test("accepts text upload with clinical sensitivity and smaller size limit", () => {
    const decision = decideClinicalFileUpload(
      validUpload({
        uploadId: createFileUploadId("upload_text_fixture"),
        declaredMediaKind: "text",
        declaredMimeType: "text/plain",
        originalFileName: "triage-note.txt",
        sizeBytes: 8 * 1024,
      }),
    );

    assert.equal(decision.outcome, "accept");
    assert.equal(decision.mediaKind, "text");
    assert.equal(decision.sensitivity, "clinical_sensitive");
    assert.equal(decision.maxSizeBytes, FILE_UPLOAD_SIZE_LIMITS_BYTES.text);
  });

  test("accepts image upload with high clinical sensitivity", () => {
    const decision = decideClinicalFileUpload(
      validUpload({
        uploadId: createFileUploadId("upload_image_fixture"),
        declaredMediaKind: "image",
        declaredMimeType: "image/jpeg",
        originalFileName: "lesion-photo.jpg",
        sizeBytes: 4 * 1024 * 1024,
      }),
    );

    assert.equal(decision.outcome, "accept");
    assert.equal(decision.mediaKind, "image");
    assert.equal(decision.sensitivity, "clinical_highly_sensitive");
    assert.equal(decision.safeLog.normalizedExtension, "jpg");
    assert.equal(decision.safeLog.originalFileNamePresent, true);
  });

  test("accepts audio upload with high clinical sensitivity", () => {
    const decision = decideClinicalFileUpload(
      validUpload({
        uploadId: createFileUploadId("upload_audio_fixture"),
        declaredMediaKind: "audio",
        declaredMimeType: "audio/mpeg",
        originalFileName: "consult-audio.mp3",
        sizeBytes: 5 * 1024 * 1024,
      }),
    );

    assert.equal(decision.outcome, "accept");
    assert.equal(decision.mediaKind, "audio");
    assert.equal(decision.sensitivity, "clinical_highly_sensitive");
    assert.equal(decision.safeLog.normalizedMimeType, "audio/mpeg");
    assert.equal(decision.storageReference?.providerResolved, false);
  });

  test("quarantines MIME and extension mismatch instead of clinical processing", () => {
    const decision = decideClinicalFileUpload(
      validUpload({
        uploadId: createFileUploadId("upload_mismatch_fixture"),
        declaredMediaKind: "pdf",
        declaredMimeType: "application/pdf",
        originalFileName: "synthetic-image.jpg",
        sizeBytes: 1024 * 1024,
      }),
    );

    assert.equal(decision.outcome, "quarantine");
    assert.equal(decision.quarantined, true);
    assert.equal(decision.initialLifecycleStatus, "quarantined");
    assert.equal(decision.clinicalProcessingAllowed, false);
    assert.ok(decision.reasons.includes("mime_extension_mismatch"));
    assert.ok(
      decision.requiredActions.includes(
        "Keep the file out of clinical processing until quarantine is cleared.",
      ),
    );
    assert.equal(decision.storageReference?.providerConfigured, false);
  });

  test("rejects executable or active content even when disguised", () => {
    const decision = decideClinicalFileUpload(
      validUpload({
        uploadId: createFileUploadId("upload_executable_fixture"),
        declaredMediaKind: "pdf",
        declaredMimeType: "application/x-msdownload",
        originalFileName: "clinical-report.pdf.exe",
        sizeBytes: 512 * 1024,
      }),
    );

    assert.equal(decision.outcome, "reject");
    assert.equal(decision.rejected, true);
    assert.equal(decision.initialLifecycleStatus, "rejected");
    assert.equal(decision.securityScanRequired, false);
    assert.ok(decision.reasons.includes("executable_or_active_content"));
    assert.equal(decision.storageReference, undefined);
    assert.equal(decision.safeLog.storage.futureStorageReferencePlanned, false);
  });

  test("rejects unknown file types before storage is planned", () => {
    const decision = decideClinicalFileUpload({
      organizationId: FIXTURE_ORG,
      actorUserId: FIXTURE_USER,
      source: "web_app",
      declaredMimeType: "application/zip",
      originalFileName: "clinical-archive.zip",
      sizeBytes: 512 * 1024,
      consent: {
        sensitiveDataProcessingAccepted: true,
      },
    });

    assert.equal(decision.outcome, "reject");
    assert.ok(decision.reasons.includes("unsupported_or_unknown_media_type"));
    assert.equal(decision.initialLifecycleStatus, "rejected");
    assert.equal(decision.storageReference, undefined);
    assert.equal(decision.safeLog.storage.futureStorageReferencePlanned, false);
  });

  test("keeps raw content, original names, token, URL and base64 out of safe log", () => {
    const decision = decideClinicalFileUpload(
      validUpload({
        uploadId: createFileUploadId("upload_safe_log_fixture"),
        declaredMediaKind: "pdf",
        declaredMimeType: "application/pdf",
        originalFileName: ORIGINAL_FILE_NAME,
        sizeBytes: 1024 * 1024,
        unsafeContentProbe: {
          rawText: RAW_CLINICAL_CONTENT,
          base64Content: BASE64_CONTENT,
          externalUrl: EXTERNAL_URL,
          accessToken: OPAQUE_CREDENTIAL_VALUE,
        },
      }),
    );

    assert.equal(decision.safeLog.rawContentPresent, true);
    assert.equal(decision.safeLog.base64ContentPresent, true);
    assert.equal(decision.safeLog.externalUrlPresent, true);
    assert.equal(decision.safeLog.tokenPresent, true);
    assert.equal(decision.safeLog.metadataRedacted.rawContentPresent, true);
    assert.equal(decision.safeLog.metadataRedacted.base64ContentPresent, true);
    assert.equal(decision.safeLog.metadataRedacted.externalUrlPresent, true);
    assert.equal(decision.safeLog.metadataRedacted.tokenPresent, true);
    assertSafeLogExcludesUnsafeValues(decision);
  });

  test("creates central safe metadata for upload intake without file details", () => {
    const metadata = createFileUploadSafeMetadata({
      source: "https://files.example.test/upload",
      outcome: "accept",
      tokenPresent: true,
      reasonCodeCount: 1,
      originalFileName: ORIGINAL_FILE_NAME,
      externalUrl: EXTERNAL_URL,
      base64Content: BASE64_CONTENT,
      rawClinicalText: RAW_CLINICAL_CONTENT,
      nestedPayload: { unsafe: true },
    });

    assert.deepEqual(metadata, {
      source: "[redacted:unsafe_string]",
      outcome: "accept",
      tokenPresent: true,
      reasonCodeCount: 1,
    });
    assertSafeMetadataExcludesUnsafeValues(metadata);
  });

  test("rejects upload when sensitive data consent is missing", () => {
    const decision = decideClinicalFileUpload({
      ...validUpload({
        declaredMediaKind: "image",
        declaredMimeType: "image/png",
        originalFileName: "exam.png",
        sizeBytes: 512 * 1024,
      }),
      consent: {
        sensitiveDataProcessingAccepted: false,
      },
    });

    assert.equal(decision.outcome, "reject");
    assert.ok(decision.reasons.includes("missing_sensitive_data_consent"));
    assert.equal(decision.storageReference, undefined);
  });

  test("rejects upload when tenant or actor user is absent", () => {
    const decision = decideClinicalFileUpload({
      source: "web_app",
      declaredMediaKind: "pdf",
      declaredMimeType: "application/pdf",
      originalFileName: "exam.pdf",
      sizeBytes: 1024,
      consent: {
        sensitiveDataProcessingAccepted: true,
      },
    });

    assert.equal(decision.outcome, "reject");
    assert.ok(decision.reasons.includes("missing_organization"));
    assert.ok(decision.reasons.includes("missing_actor_user"));
    assert.equal(decision.safeLog.organizationIdPresent, false);
    assert.equal(decision.safeLog.actorUserIdPresent, false);
  });
});

function validUpload(
  overrides: Partial<FileUploadPolicyInput>,
): FileUploadPolicyInput {
  return {
    organizationId: FIXTURE_ORG,
    actorUserId: FIXTURE_USER,
    source: "web_app",
    declaredMediaKind: "pdf",
    declaredMimeType: "application/pdf",
    originalFileName: "fixture.pdf",
    sizeBytes: 1024,
    consent: {
      sensitiveDataProcessingAccepted: true,
      clinicalDisclaimerAccepted: true,
    },
    ...overrides,
  };
}

function assertSafeLogExcludesUnsafeValues(decision: FileUploadPolicyDecision): void {
  const safeLogJson = JSON.stringify(decision.safeLog);

  assert.equal(safeLogJson.includes(RAW_CLINICAL_CONTENT), false);
  assert.equal(safeLogJson.includes(ORIGINAL_FILE_NAME), false);
  assert.equal(safeLogJson.includes(BASE64_CONTENT), false);
  assert.equal(safeLogJson.includes(EXTERNAL_URL), false);
  assert.equal(safeLogJson.includes(OPAQUE_CREDENTIAL_VALUE), false);
}

function assertSafeMetadataExcludesUnsafeValues(metadata: unknown): void {
  const metadataJson = JSON.stringify(metadata);

  assert.equal(metadataJson.includes(RAW_CLINICAL_CONTENT), false);
  assert.equal(metadataJson.includes(ORIGINAL_FILE_NAME), false);
  assert.equal(metadataJson.includes(BASE64_CONTENT), false);
  assert.equal(metadataJson.includes(EXTERNAL_URL), false);
  assert.equal(metadataJson.includes(OPAQUE_CREDENTIAL_VALUE), false);
}
