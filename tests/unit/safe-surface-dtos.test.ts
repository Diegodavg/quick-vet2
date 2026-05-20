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
      surface: "billing_safe_metadata",
      payload: {
        status: "trial_active",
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
