import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildAdminAuditExportContract,
  buildAdminDashboardSnapshot,
} from "../../src/modules/admin/index.js";
import {
  buildAuditReadProjection,
  createAuditCorrelationId,
  evaluateAuditReadPolicy,
} from "../../src/modules/audit/index.js";
import {
  PROVIDER_FREE_SAFE_SURFACE_DTO_BOUNDARY,
  evaluateSafeSurfaceDto,
} from "../../src/modules/core/safe-surface-dtos.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_dto_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_dto_fixture_a" as UserId;
const NOW = "2026-05-20T19:30:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-dto-correlation-fixture-001");

describe("safe surface DTO contracts", () => {
  test("keeps DTO evaluation provider-free and non-persisting", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_DTO_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      payloadReturned: false,
      payloadPersisted: false,
      deterministicOnly: true,
    });
  });

  test("allows admin dashboard snapshot DTO with only approved top-level keys", () => {
    const payload = buildAdminDashboardSnapshot({
      organizationId: ORG_A,
      generatedAt: NOW,
      counts: {
        totalMembers: 3,
        clinicalSafetyBlocks: 2,
      },
    });
    const decision = evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload: payload as unknown as Readonly<Record<string, unknown>>,
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow_dto");
    assert.equal(decision.unknownKeyCount, 0);
    assert.equal(decision.forbiddenNestedKeyCount, 0);
    assert.equal(decision.payloadReturned, false);
    assert.equal(decision.payloadPersisted, false);
  });

  test("allows audit read query DTO when filters and projection are minimized", () => {
    const auditRead = evaluateAuditReadPolicy({
      actor: {
        kind: "tenant_member",
        userId: USER_A,
        organizationId: ORG_A,
        permissions: ["audit.read"],
      },
      requestedOrganizationId: ORG_A,
      occurredAt: NOW,
      correlationId: CORRELATION_ID,
      filters: {
        outcome: "denied",
      },
      projection: buildAuditReadProjection({
        fields: ["id", "occurredAt", "metadataRedacted"],
      }),
    });

    assert.equal(auditRead.allowed, true);
    assert.ok(auditRead.query);

    const decision = evaluateSafeSurfaceDto({
      surface: "audit_read_query",
      payload: auditRead.query as unknown as Readonly<Record<string, unknown>>,
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow_dto");
    assert.equal(decision.unknownKeyCount, 0);
    assert.equal(decision.forbiddenNestedKeyCount, 0);
  });

  test("allows future export manifest DTO while runtime remains fully false", () => {
    const payload = buildAdminAuditExportContract({
      organizationId: ORG_A,
      requestedByUserId: USER_A,
      requestedAt: NOW,
      action: "audit.events.export_request",
      format: "jsonl",
      correlationId: CORRELATION_ID,
    });
    const decision = evaluateSafeSurfaceDto({
      surface: "future_export_manifest",
      payload: payload as unknown as Readonly<Record<string, unknown>>,
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow_dto");
    assert.equal(decision.unsafeRuntimeFlagCount, 0);
  });

  test("allows RAG safe projection DTO with hashes counts codes and false raw flags", () => {
    const decision = evaluateSafeSurfaceDto({
      surface: "rag_safe_surface_projection",
      payload: buildRagSafeProjectionFixture(),
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow_dto");
    assert.equal(decision.forbiddenNestedKeyCount, 0);
    assert.equal(decision.forbiddenValueCount, 0);
  });

  test("allows billing files WhatsApp and support DTOs with only safe metadata", () => {
    const fixtures = [
      {
        surface: "billing_safe_metadata" as const,
        payload: buildBillingSafeMetadataFixture(),
      },
      {
        surface: "files_safe_metadata" as const,
        payload: buildFilesSafeMetadataFixture(),
      },
      {
        surface: "whatsapp_safe_metadata" as const,
        payload: buildWhatsAppSafeMetadataFixture(),
      },
      {
        surface: "admin_support_access" as const,
        payload: buildAdminSupportAccessFixture(),
      },
    ];

    for (const fixture of fixtures) {
      const decision = evaluateSafeSurfaceDto({
        surface: fixture.surface,
        payload: fixture.payload,
        organizationId: ORG_A,
        correlationId: CORRELATION_ID,
      });

      assert.equal(decision.allowed, true, fixture.surface);
      assert.equal(decision.outcome, "allow_dto", fixture.surface);
      assert.equal(decision.unknownKeyCount, 0, fixture.surface);
      assert.equal(decision.forbiddenNestedKeyCount, 0, fixture.surface);
      assert.equal(decision.forbiddenValueCount, 0, fixture.surface);
      assert.equal(decision.unsafeRuntimeFlagCount, 0, fixture.surface);
    }
  });

  test("denies missing tenant and missing correlation before accepting DTO shape", () => {
    const payload = buildRagSafeProjectionFixture();

    assert.equal(
      evaluateSafeSurfaceDto({
        surface: "rag_safe_surface_projection",
        payload,
        correlationId: CORRELATION_ID,
      }).outcome,
      "deny_missing_tenant_scope",
    );

    assert.equal(
      evaluateSafeSurfaceDto({
        surface: "rag_safe_surface_projection",
        payload,
        organizationId: ORG_A,
      }).outcome,
      "deny_missing_correlation_id",
    );
  });

  test("denies missing tenant and correlation for each newly supported DTO surface", () => {
    const fixtures = [
      {
        surface: "billing_safe_metadata" as const,
        payload: buildBillingSafeMetadataFixture(),
      },
      {
        surface: "files_safe_metadata" as const,
        payload: buildFilesSafeMetadataFixture(),
      },
      {
        surface: "whatsapp_safe_metadata" as const,
        payload: buildWhatsAppSafeMetadataFixture(),
      },
      {
        surface: "admin_support_access" as const,
        payload: buildAdminSupportAccessFixture(),
      },
    ];

    for (const fixture of fixtures) {
      assert.equal(
        evaluateSafeSurfaceDto({
          surface: fixture.surface,
          payload: fixture.payload,
          correlationId: CORRELATION_ID,
        }).outcome,
        "deny_missing_tenant_scope",
        fixture.surface,
      );

      assert.equal(
        evaluateSafeSurfaceDto({
          surface: fixture.surface,
          payload: fixture.payload,
          organizationId: ORG_A,
        }).outcome,
        "deny_missing_correlation_id",
        fixture.surface,
      );
    }
  });

  test("denies unknown top-level keys without returning the unsafe value", () => {
    const unsafeValue = "synthetic raw clinical narrative fixture";
    const decision = evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload: {
        ...buildAdminDashboardSnapshot({
          organizationId: ORG_A,
          generatedAt: NOW,
        }),
        note: unsafeValue,
      },
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_forbidden_value");
    assert.equal(JSON.stringify(decision).includes(unsafeValue), false);
  });

  test("denies unsafe nested keys in newly supported DTO surfaces without echoing values", () => {
    const unsafeValue = "fixture-token-that-must-not-echo";
    const fixtures = [
      {
        surface: "billing_safe_metadata" as const,
        payload: {
          ...buildBillingSafeMetadataFixture(),
          metadataRedacted: {
            providerPayload: unsafeValue,
          },
        },
      },
      {
        surface: "files_safe_metadata" as const,
        payload: {
          ...buildFilesSafeMetadataFixture(),
          metadataRedacted: {
            originalFilename: "private-exam.pdf",
          },
        },
      },
      {
        surface: "whatsapp_safe_metadata" as const,
        payload: {
          ...buildWhatsAppSafeMetadataFixture(),
          metadataRedacted: {
            messageBody: "clinical message fixture",
          },
        },
      },
      {
        surface: "admin_support_access" as const,
        payload: {
          ...buildAdminSupportAccessFixture(),
          metadataRedacted: {
            supportTicketId: unsafeValue,
          },
        },
      },
    ];

    for (const fixture of fixtures) {
      const decision = evaluateSafeSurfaceDto({
        surface: fixture.surface,
        payload: fixture.payload,
        organizationId: ORG_A,
        correlationId: CORRELATION_ID,
      });

      assert.equal(decision.allowed, false, fixture.surface);
      assert.equal(decision.outcome, "deny_forbidden_nested_key", fixture.surface);
      assert.ok(decision.forbiddenNestedKeyCount > 0, fixture.surface);
      assert.equal(JSON.stringify(decision).includes(unsafeValue), false, fixture.surface);
    }
  });

  test("denies unsafe values and runtime flags in newly supported DTO surfaces", () => {
    const unsafeUrl = "https://unsafe.example.test/private-resource";
    const unsafeValueDecision = evaluateSafeSurfaceDto({
      surface: "billing_safe_metadata",
      payload: {
        ...buildBillingSafeMetadataFixture(),
        metadataRedacted: {
          outcome: unsafeUrl,
        },
      },
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });

    assert.equal(unsafeValueDecision.allowed, false);
    assert.equal(unsafeValueDecision.outcome, "deny_forbidden_value");
    assert.equal(JSON.stringify(unsafeValueDecision).includes(unsafeUrl), false);

    const runtimeFixtures = [
      {
        surface: "billing_safe_metadata" as const,
        payload: {
          ...buildBillingSafeMetadataFixture(),
          paymentDataIncluded: true,
        },
      },
      {
        surface: "files_safe_metadata" as const,
        payload: {
          ...buildFilesSafeMetadataFixture(),
          signedUrlCreated: true,
        },
      },
      {
        surface: "whatsapp_safe_metadata" as const,
        payload: {
          ...buildWhatsAppSafeMetadataFixture(),
          rawPayloadIncluded: true,
        },
      },
      {
        surface: "admin_support_access" as const,
        payload: {
          ...buildAdminSupportAccessFixture(),
          crossTenantDataIncluded: true,
        },
      },
    ];

    for (const fixture of runtimeFixtures) {
      const decision = evaluateSafeSurfaceDto({
        surface: fixture.surface,
        payload: fixture.payload,
        organizationId: ORG_A,
        correlationId: CORRELATION_ID,
      });

      assert.equal(decision.allowed, false, fixture.surface);
      assert.equal(decision.outcome, "deny_runtime_flags", fixture.surface);
      assert.equal(decision.unsafeRuntimeFlagCount, 1, fixture.surface);
    }
  });

  test("denies nested RAG references labels and URLs even when top-level keys are valid", () => {
    const unsafeValue = "https://unsafe.example.test/source";
    const decision = evaluateSafeSurfaceDto({
      surface: "rag_safe_surface_projection",
      payload: {
        ...buildRagSafeProjectionFixture(),
        citationProjections: [
          {
            citationIndex: 0,
            sourceReferenceLabel: "raw label fixture",
            url: unsafeValue,
          },
        ],
      },
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_forbidden_nested_key");
    assert.ok(decision.forbiddenNestedKeyCount > 0);
    assert.equal(JSON.stringify(decision).includes(unsafeValue), false);
  });

  test("denies future export DTO when nested runtime flags become true", () => {
    const payload = buildAdminAuditExportContract({
      organizationId: ORG_A,
      requestedByUserId: USER_A,
      requestedAt: NOW,
      action: "audit.events.export_request",
      format: "jsonl",
      correlationId: CORRELATION_ID,
    });
    const decision = evaluateSafeSurfaceDto({
      surface: "future_export_manifest",
      payload: {
        ...payload,
        runtime: {
          ...payload.runtime,
          signedUrlCreated: true,
        },
      },
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_runtime_flags");
    assert.equal(decision.unsafeRuntimeFlagCount, 1);
  });

  test("denies unsupported surfaces until a dedicated DTO schema exists", () => {
    const decision = evaluateSafeSurfaceDto({
      surface: "audit_event_draft",
      payload: {
        status: "audit_event_draft",
        redactedByDefault: true,
      },
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_unsupported_surface");
    assert.equal(decision.supportedSurface, false);
  });
});

function buildRagSafeProjectionFixture(): Readonly<Record<string, unknown>> {
  return {
    agent: "rag_clinical",
    version: "rag_clinical_agent_v1",
    surface: "coordinator_boundary",
    status: "ready_for_coordinator",
    organizationScoped: true,
    safeForDurableSurface: true,
    sourcePolicyAllowed: true,
    sourcePolicyOutcome: "allow",
    retrievalStatus: "sources_available",
    retrievalResultCount: 2,
    allowedSourceCount: 2,
    excludedSourceCount: 0,
    evidenceItemCount: 2,
    citationCount: 1,
    requestIdHash: "qvhash_v1_request_1234567890abcdef",
    sourceIdHashes: ["qvhash_v1_source_1234567890abcdef"],
    documentIdHashes: ["qvhash_v1_document_1234567890abcdef"],
    evidenceIdHashes: ["qvhash_v1_evidence_1234567890abcdef"],
    blockSignals: [],
    warningSignals: [
      {
        code: "weak_evidence",
        evidenceIdHash: "qvhash_v1_evidence_1234567890abcdef",
      },
    ],
    citationProjections: [
      {
        citationIndex: 0,
        sourceIdHash: "qvhash_v1_source_1234567890abcdef",
        sourceType: "scientific_literature",
        bucket: "peer_reviewed_article",
        evidenceStrength: "moderate",
        citationLabelPresent: true,
        locatorPresent: true,
        rawReferenceIncluded: false,
      },
    ],
    evidenceCountByBucket: {
      peer_reviewed_article: 1,
      guideline_or_consensus: 0,
      user_document: 0,
      practical_case: 0,
      model_inference: 0,
    },
    provenancePrimarySourceType: "scientific_literature",
    provenanceReferenceCount: 1,
    includesModelInference: false,
    queryTextIncluded: false,
    matchedQueryTermsIncluded: false,
    sanitizedExcerptIncluded: false,
    sanitizedFindingIncluded: false,
    citationLabelIncluded: false,
    sourceReferenceIncluded: false,
    rawContentIncluded: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
  };
}

function buildBillingSafeMetadataFixture(): Readonly<Record<string, unknown>> {
  return {
    organizationId: ORG_A,
    generatedAt: NOW,
    tenantScoped: true,
    dataScope: "single_tenant",
    surface: "billing_safe_metadata",
    status: "trial_active",
    outcome: "billing_projection_ready",
    redactedByDefault: true,
    trialStatus: "active",
    subscriptionStatus: "none",
    billingAccessOutcome: "clinical_access_trial_allowed",
    accessReasonCode: "trial_active",
    countedMessages: 4,
    countedMessagesRemaining: 26,
    providerCode: "mercado_pago",
    providerFree: true,
    providerPaymentPresent: false,
    providerSubscriptionPresent: false,
    signaturePresent: false,
    retryCount: 0,
    providerEventIdHash: "qvhash_v1_provider_event_1234567890abcdef",
    idempotencyKeyHash: "qvhash_v1_idempotency_1234567890abcdef",
    lastProviderEventIdHash: "qvhash_v1_provider_event_last1234567890",
    convertedByProviderEventIdHash: "qvhash_v1_provider_event_converted123456",
    paymentDataIncluded: false,
    rawPayloadIncluded: false,
    rawClinicalContentIncluded: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
    auditSafeMetadata: {
      outcome: "billing_projection_ready",
      status: "trial_active",
      providerFree: true,
    },
    metadataRedacted: {
      outcome: "billing_projection_ready",
      status: "trial_active",
      providerFree: true,
    },
  };
}

function buildFilesSafeMetadataFixture(): Readonly<Record<string, unknown>> {
  return {
    organizationId: ORG_A,
    generatedAt: NOW,
    tenantScoped: true,
    dataScope: "single_tenant",
    surface: "files_safe_metadata",
    action: "metadata_read",
    outcome: "allow",
    redactedByDefault: true,
    sourceType: "whatsapp",
    declaredMediaType: "pdf",
    resolvedMediaType: "pdf",
    normalizedMimeType: "application_pdf",
    normalizedExtension: "pdf",
    sizeBucket: "under_25mb",
    sensitivity: "clinical_highly_sensitive",
    lifecycleStatus: "quarantined",
    actorUserIdPresent: true,
    fileIdPresent: true,
    uploadIdPresent: true,
    fileOrganizationIdPresent: true,
    ownerUserIdPresent: true,
    checksumSha256Present: true,
    originalFilenamePresent: true,
    objectKeyPresent: true,
    urlPresent: false,
    tokenPresent: false,
    rawContentPresent: false,
    fileIdHash: "qvhash_v1_file_1234567890abcdef",
    uploadIdHash: "qvhash_v1_file_upload1234567890",
    objectKeyHash: "qvhash_v1_storage_object_1234567890abcdef",
    sameTenant: true,
    crossTenantAttempt: false,
    reasonCodeCount: 1,
    clinicalProcessingOutcome: "blocked_until_security_scan",
    securityScanRequired: true,
    storageReferenceOutcome: "future_storage_reference_only",
    signedUrlCreated: false,
    storageProviderCalled: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
    metadataRedacted: {
      outcome: "allow",
      sensitivity: "clinical_highly_sensitive",
      reasonCodeCount: 1,
    },
  };
}

function buildWhatsAppSafeMetadataFixture(): Readonly<Record<string, unknown>> {
  return {
    organizationId: ORG_A,
    receivedAt: NOW,
    tenantScoped: true,
    dataScope: "single_tenant",
    surface: "whatsapp_safe_metadata",
    providerCode: "official_cloud_api",
    eventType: "text",
    directionType: "inbound",
    status: "normalized",
    redactedByDefault: true,
    idempotencyKeyHash: "qvhash_v1_idempotency_1234567890abcdef",
    providerEventIdHash: "qvhash_v1_provider_event_1234567890abcdef",
    providerMessageIdHash: "qvhash_v1_provider_message_1234567890abcdef",
    providerMediaIdHash: "qvhash_v1_provider_media_1234567890abcdef",
    textPresent: true,
    textCharacterCount: 72,
    mediaPresent: false,
    mediaEventType: "none",
    mediaMimeType: "none",
    mediaSizeBucket: "none",
    fileNamePresent: false,
    sha256Present: false,
    trialGateStatus: "pending",
    subscriptionGateStatus: "pending",
    profileGateStatus: "pending",
    warningCount: 2,
    rawClinicalContentIncluded: false,
    rawPayloadIncluded: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
    metadataRedacted: {
      providerCode: "official_cloud_api",
      eventType: "text",
      warningCount: 2,
    },
  };
}

function buildAdminSupportAccessFixture(): Readonly<Record<string, unknown>> {
  return {
    organizationId: ORG_A,
    actorUserId: USER_A,
    correlationId: CORRELATION_ID,
    tenantScoped: true,
    dataScope: "single_tenant_redacted",
    surface: "admin_support_access",
    action: "support.tenant_data.view",
    permission: "admin.support.tenant_data_view",
    outcome: "allowed_redacted_projection",
    reasonCode: "support_justification_accepted",
    targetFamily: "support_access",
    supportAccessReasonCode: "customer_request",
    supportTicketIdPresent: true,
    supportTicketIdHash: "qvhash_v1_support_ticket_1234567890abcdef",
    supportGrantStatus: "open",
    supportGrantScopeCount: 1,
    expiresAtPresent: true,
    timeScoped: true,
    targetDisclosureOutcome: "generic_only",
    foreignTenantMetadataReturned: false,
    crossTenantDataIncluded: false,
    rawClinicalContentIncluded: false,
    clinicalContentIncluded: false,
    rawPayloadIncluded: false,
    promptIncluded: false,
    paymentDataIncluded: false,
    secretIncluded: false,
    urlIncluded: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
    auditSafeMetadata: {
      outcome: "allowed_redacted_projection",
      reasonCode: "support_justification_accepted",
    },
    metadataRedacted: {
      outcome: "allowed_redacted_projection",
      reasonCode: "support_justification_accepted",
    },
  };
}
