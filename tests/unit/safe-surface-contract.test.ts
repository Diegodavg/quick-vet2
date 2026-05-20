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
  PROVIDER_FREE_SAFE_SURFACE_CONTRACT_BOUNDARY,
  evaluateSafeSurfaceContract,
} from "../../src/modules/core/safe-surface-contract.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_fixture_a" as UserId;
const NOW = "2026-05-20T18:30:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-correlation-fixture-001");

const UNSAFE_VALUES = {
  clinical: "synthetic raw clinical narrative fixture",
  payload: "synthetic provider payload fixture",
  prompt: "synthetic prompt fixture",
  payment: "synthetic payment fixture",
  secret: "synthetic secret fixture",
  url: "https://unsafe.example.test/file.pdf",
} as const;

describe("safe surface repository and endpoint contracts", () => {
  test("keeps safe surface evaluation provider-free and deterministic", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_CONTRACT_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      payloadPersisted: false,
      deterministicOnly: true,
    });
  });

  test("allows admin dashboard snapshots for future repository use without returning payload", () => {
    const snapshot = buildAdminDashboardSnapshot({
      organizationId: ORG_A,
      generatedAt: NOW,
      counts: {
        totalMembers: 3,
        auditEvents: 12,
      },
    });
    const decision = evaluateSafeSurfaceContract({
      surface: "admin_dashboard_snapshot",
      consumer: "repository",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      evaluatedAt: NOW,
      payload: snapshot as unknown as Readonly<Record<string, unknown>>,
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow");
    assert.equal(decision.safeForRepository, true);
    assert.equal(decision.safeForEndpoint, false);
    assert.equal(decision.payloadReturned, false);
    assert.equal(decision.payloadPersisted, false);
    assert.equal(decision.providerBacked, false);
    assert.equal(decision.databaseQueryPerformed, false);
    assert.equal(decision.externalApiCalled, false);
    assert.equal(decision.metadataRedacted.surface, "admin_dashboard_snapshot");
  });

  test("allows audit read query contracts for future endpoint use", () => {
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
        rawPayload: "must be ignored before query construction",
      },
      projection: buildAuditReadProjection({
        fields: ["id", "occurredAt", "metadataRedacted", "rawPayload"],
      }),
    });

    assert.equal(auditRead.allowed, true);

    const decision = evaluateSafeSurfaceContract({
      surface: "audit_read_query",
      consumer: "endpoint",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      payload: auditRead.query as unknown as Readonly<Record<string, unknown>>,
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.safeForEndpoint, true);
    assert.equal(decision.safeForRepository, false);
    assert.equal(JSON.stringify(decision).includes("must be ignored"), false);
  });

  test("denies missing tenant or correlation before repository use", () => {
    const projection = buildAdminAuditExportContract({
      organizationId: ORG_A,
      requestedByUserId: USER_A,
      requestedAt: NOW,
      action: "audit.events.export_request",
      format: "jsonl",
      correlationId: CORRELATION_ID,
    });

    assert.equal(
      evaluateSafeSurfaceContract({
        surface: "future_export_manifest",
        consumer: "repository",
        correlationId: CORRELATION_ID,
        payload: projection as unknown as Readonly<Record<string, unknown>>,
      }).outcome,
      "deny_missing_tenant_scope",
    );

    assert.equal(
      evaluateSafeSurfaceContract({
        surface: "future_export_manifest",
        consumer: "repository",
        organizationId: ORG_A,
        payload: projection as unknown as Readonly<Record<string, unknown>>,
      }).outcome,
      "deny_missing_correlation_id",
    );
  });

  test("denies raw coordinator-like payloads and does not echo unsafe values", () => {
    const rawPayload = {
      query: {
        sanitizedQuestion: UNSAFE_VALUES.clinical,
        queryTerms: ["vomito", "dor"],
      },
      retrieval: {
        results: [
          {
            sourceId: "source-raw-fixture",
            reference: {
              title: "raw title fixture",
              url: UNSAFE_VALUES.url,
            },
            sanitizedExcerpt: UNSAFE_VALUES.payload,
          },
        ],
      },
      modelPrompt: UNSAFE_VALUES.prompt,
      paymentPayload: UNSAFE_VALUES.payment,
      secretToken: UNSAFE_VALUES.secret,
    };
    const decision = evaluateSafeSurfaceContract({
      surface: "rag_safe_surface_projection",
      consumer: "repository",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      payload: rawPayload,
    });
    const serialized = JSON.stringify(decision);

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_forbidden_key");
    assert.ok(decision.violationCodes.includes("forbidden_key"));
    assert.ok(decision.forbiddenKeyCount > 0);

    for (const unsafeValue of Object.values(UNSAFE_VALUES)) {
      assert.equal(serialized.includes(unsafeValue), false);
    }
  });

  test("denies compound sensitive keys even when values look safe", () => {
    const safeLookingValues = {
      secretToken: "alpha-safe-looking-value",
      providerSecret: "bravo-safe-looking-value",
      clinicalMessageText: "charlie-safe-looking-value",
      paymentReceiptUrl: "delta-safe-looking-value",
    } as const;

    const decision = evaluateSafeSurfaceContract({
      surface: "rag_safe_surface_projection",
      consumer: "repository",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      payload: safeLookingValues,
    });
    const serialized = JSON.stringify(decision);

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_forbidden_key");
    assert.ok(decision.violationCodes.includes("forbidden_key"));
    assert.equal(decision.forbiddenKeyCount, 4);

    for (const safeLookingValue of Object.values(safeLookingValues)) {
      assert.equal(serialized.includes(safeLookingValue), false);
    }
  });

  test("denies surfaces that declare raw content cross-tenant data or provider runtime", () => {
    const rawContentDecision = evaluateSafeSurfaceContract({
      surface: "audit_event_draft",
      consumer: "repository",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      payload: {
        action: "admin.tenant_data_viewed",
        rawClinicalContentIncluded: true,
      },
    });

    assert.equal(rawContentDecision.allowed, false);
    assert.equal(rawContentDecision.outcome, "deny_raw_content_flag");
    assert.ok(rawContentDecision.violationCodes.includes("raw_content_included"));

    const crossTenantDecision = evaluateSafeSurfaceContract({
      surface: "audit_event_draft",
      consumer: "endpoint",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      payload: {
        action: "admin.tenant_data_viewed",
        crossTenantDataIncluded: true,
      },
    });

    assert.equal(crossTenantDecision.allowed, false);
    assert.equal(crossTenantDecision.outcome, "deny_cross_tenant_flag");
    assert.ok(crossTenantDecision.violationCodes.includes("cross_tenant_data_included"));

    const providerDecision = evaluateSafeSurfaceContract({
      surface: "future_export_manifest",
      consumer: "repository",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      payload: {
        runtimeImplemented: true,
        storageProviderConfigured: true,
        storageObjectCreated: true,
        signedUrlCreated: true,
        urlReturned: true,
        queueJobCreated: true,
        providerCallPerformed: true,
        exportFileCreated: true,
      },
    });

    assert.equal(providerDecision.allowed, false);
    assert.equal(providerDecision.outcome, "deny_provider_runtime_flag");
    assert.ok(providerDecision.violationCodes.includes("storage_provider_configured"));
    assert.ok(providerDecision.violationCodes.includes("storage_object_created"));
    assert.ok(providerDecision.violationCodes.includes("signed_url_created"));
    assert.ok(providerDecision.violationCodes.includes("url_returned"));
    assert.ok(providerDecision.violationCodes.includes("queue_job_created"));
    assert.ok(providerDecision.violationCodes.includes("provider_call_performed"));
    assert.ok(providerDecision.violationCodes.includes("export_file_created"));
  });
});
