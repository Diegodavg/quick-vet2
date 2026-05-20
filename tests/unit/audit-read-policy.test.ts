import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUDIT_READ_MAX_PAGE_LIMIT,
  PROVIDER_FREE_AUDIT_READ_BOUNDARY,
  buildAuditReadCursor,
  createAuditCorrelationId,
  evaluateAuditReadPolicy,
  projectAuditReadRecord,
} from "../../src/modules/audit/index.js";
import type {
  AuditEventId,
  AuditEventRecord,
  AuditReadActorContext,
  AuditReadPolicyInput,
  AuditReadProjectionField,
} from "../../src/modules/audit/index.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_audit_read_fixture_a" as OrganizationId;
const ORG_B = "org_audit_read_fixture_b" as OrganizationId;
const USER_A = "user_audit_read_fixture_a" as UserId;
const NOW = "2026-05-20T18:00:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("audit-read-correlation-fixture-001");

const UNSAFE_FIELD_NAMES = [
  "rawPayload",
  "providerPayload",
  "modelPrompt",
  "clinicalNarrative",
  "paymentPayload",
  "secretToken",
  "signedUrl",
] as const;

describe("audit read provider-free policy", () => {
  test("keeps read boundary provider-free and permits same-tenant audit reads", () => {
    assert.deepEqual(PROVIDER_FREE_AUDIT_READ_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      realDataRequired: false,
      queryExecuted: false,
      deterministicOnly: true,
    });

    const decision = evaluateAuditReadPolicy(readInput());

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow");
    assert.equal(decision.organizationId, ORG_A);
    assert.equal(decision.actorUserId, USER_A);
    assert.deepEqual(decision.reasons, ["same_tenant_allowed"]);
    assert.equal(decision.projectionEvaluated, true);
    assert.equal(decision.query?.organizationId, ORG_A);
    assert.equal(decision.query?.filters.organizationId, ORG_A);
    assert.equal(decision.query?.providerBacked, false);
    assert.equal(decision.query?.databaseQueryPerformed, false);
    assert.equal(decision.query?.externalApiCalled, false);
    assert.equal(decision.query?.realDataRequired, false);
    assert.equal(decision.auditEventCandidate?.allowed, true);
    assert.equal(decision.auditEventCandidate?.event?.action, "admin.tenant_data_viewed");
    assert.equal(decision.auditEventCandidate?.event?.correlationId, CORRELATION_ID);
    assert.equal(decision.metadataRedacted.surface, "audit_read");
    assert.equal(decision.metadataRedacted.outcome, "allow");
    assert.equal(decision.metadataRedacted.tenantScoped, true);
    assert.equal(decision.metadataRedacted.projectionMode, "minimized_redacted");
    assert.equal(decision.metadataRedacted.rawClinicalContentIncluded, false);
    assert.equal(decision.query?.projection.metadataRedacted.surface, "audit_read_projection");
    assertSafeGovernanceMetadata(decision.metadataRedacted);
    assertSafeGovernanceMetadata(decision.query?.projection.metadataRedacted ?? {});
  });

  test("blocks cross-tenant reads before projection and without foreign tenant leakage", () => {
    const decision = evaluateAuditReadPolicy(
      readInput({
        requestedOrganizationId: ORG_B,
        projection: {
          fields: ["id", ...UNSAFE_FIELD_NAMES],
        },
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_cross_tenant");
    assert.equal(decision.organizationId, ORG_A);
    assert.equal(decision.query, undefined);
    assert.equal(decision.projectionEvaluated, false);
    assert.equal(decision.auditEventCandidate?.allowed, true);
    assert.equal(decision.auditEventCandidate?.event?.action, "security.cross_tenant_blocked");
    assert.equal(decision.auditEventCandidate?.event?.organizationId, ORG_A);
    assert.equal(JSON.stringify(decision).includes(ORG_B), false);
    assert.equal(decision.metadataRedacted.outcome, "deny_cross_tenant");
    assert.equal(decision.metadataRedacted.targetExistsDisclosed, false);
    assert.equal(decision.metadataRedacted.foreignTenantMetadataReturned, false);
    assertSafeGovernanceMetadata(decision.metadataRedacted);
  });

  test("keeps server tenant scope even when filters try to remove or replace it", () => {
    const decision = evaluateAuditReadPolicy(
      readInput({
        filters: {
          organizationId: ORG_B,
          category: ["admin", "security"],
          severity: "critical",
          clinicalText: "synthetic clinical fixture that must not shape audit reads",
          paymentPayload: "synthetic payment fixture",
          unsupportedLabel: "synthetic unsupported filter",
        },
      }),
    );

    assert.equal(decision.allowed, true);
    assert.equal(decision.query?.filters.organizationId, ORG_A);
    assert.deepEqual(decision.query?.filters.category, ["admin", "security"]);
    assert.deepEqual(decision.query?.filters.severity, ["critical"]);
    assert.deepEqual(decision.query?.filterNormalization.ignoredFilterKeys, ["organizationId"]);
    assert.deepEqual(
      new Set(decision.query?.filterNormalization.forbiddenFilterKeys),
      new Set(["clinicalText", "paymentPayload"]),
    );
    assert.deepEqual(decision.query?.filterNormalization.droppedFilterKeys, ["unsupportedLabel"]);
  });

  test("normalizes deterministic pagination and caps the maximum page limit", () => {
    const decision = evaluateAuditReadPolicy(
      readInput({
        pagination: {
          limit: AUDIT_READ_MAX_PAGE_LIMIT + 500,
          pageWalkDepth: 2,
        },
      }),
    );

    assert.equal(decision.allowed, true);
    assert.equal(decision.query?.pagination.limit, AUDIT_READ_MAX_PAGE_LIMIT);
    assert.equal(decision.query?.pagination.requestedLimit, AUDIT_READ_MAX_PAGE_LIMIT + 500);
    assert.equal(decision.query?.pagination.limitCapped, true);
    assert.equal(decision.query?.pagination.cursor, undefined);
    assert.equal(decision.query?.pagination.cursorBinding.requested, false);
    assert.equal(decision.query?.pagination.cursorBinding.valid, true);
    assert.equal(decision.query?.pagination.pageWalkDepth, 2);
    assert.equal(decision.query?.pagination.pageWalkDepthExceeded, false);
    assert.deepEqual(decision.query?.pagination.orderBy, [
      {
        field: "occurredAt",
        direction: "desc",
      },
      {
        field: "id",
        direction: "desc",
      },
    ]);
  });

  test("accepts cursor only when bound to the same actor tenant filters projection order and correlation", () => {
    const firstPage = evaluateAuditReadPolicy(readInput());
    assert.equal(firstPage.allowed, true);

    const cursor = buildAuditReadCursor({
      anchor: {
        occurredAt: NOW,
        auditEventId: "audit-read-cursor-anchor-fixture" as AuditEventId,
      },
      actor: actorFixture(),
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      filters: firstPage.query?.filters,
      projection: firstPage.query!.projection,
      orderBy: firstPage.query!.pagination.orderBy,
    });
    const decision = evaluateAuditReadPolicy(
      readInput({
        pagination: {
          cursor,
          pageWalkDepth: 1,
        },
      }),
    );

    assert.equal(decision.allowed, true);
    assert.equal(decision.query?.pagination.cursorBinding.requested, true);
    assert.equal(decision.query?.pagination.cursorBinding.valid, true);
    assert.equal(decision.query?.pagination.cursorBinding.outcome, "valid");
    assert.equal(decision.query?.pagination.cursorBinding.anchor?.auditEventId, "audit-read-cursor-anchor-fixture");
    assert.match(decision.query?.pagination.cursor ?? "", /^qvhash_v1_audit_cursor_/);
    assert.equal(JSON.stringify(decision).includes(cursor), false);
    assert.equal(decision.metadataRedacted.cursorRequested, true);
    assert.equal(decision.metadataRedacted.cursorValid, true);
    assert.equal(decision.metadataRedacted.cursorOutcome, "valid");
    assert.equal(decision.metadataRedacted.cursorBound, true);
  });

  test("denies cursor reuse when filters actor or tenant context changes", () => {
    const base = evaluateAuditReadPolicy(readInput());
    const cursor = buildAuditReadCursor({
      anchor: {
        occurredAt: NOW,
        auditEventId: "audit-read-cursor-anchor-fixture" as AuditEventId,
      },
      actor: actorFixture(),
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      filters: base.query?.filters,
      projection: base.query!.projection,
      orderBy: base.query!.pagination.orderBy,
    });
    const filterMismatch = evaluateAuditReadPolicy(
      readInput({
        filters: {
          category: "security",
        },
        pagination: {
          cursor,
        },
      }),
    );
    const actorMismatch = evaluateAuditReadPolicy(
      readInput({
        actor: actorFixture({
          userId: "user_audit_read_fixture_other" as UserId,
        }),
        pagination: {
          cursor,
        },
      }),
    );
    const tenantMismatch = evaluateAuditReadPolicy(
      readInput({
        requestedOrganizationId: ORG_B,
        pagination: {
          cursor,
        },
      }),
    );

    assert.equal(filterMismatch.allowed, false);
    assert.equal(filterMismatch.outcome, "deny_cursor_context_mismatch");
    assert.equal(filterMismatch.query, undefined);
    assert.equal(filterMismatch.metadataRedacted.cursorRequested, true);
    assert.equal(filterMismatch.metadataRedacted.cursorValid, false);
    assert.equal(filterMismatch.metadataRedacted.cursorOutcome, "deny_cursor_context_mismatch");
    assert.equal(JSON.stringify(filterMismatch).includes(cursor), false);

    assert.equal(actorMismatch.allowed, false);
    assert.equal(actorMismatch.outcome, "deny_cursor_context_mismatch");
    assert.equal(actorMismatch.query, undefined);
    assert.equal(JSON.stringify(actorMismatch).includes(cursor), false);

    assert.equal(tenantMismatch.allowed, false);
    assert.equal(tenantMismatch.outcome, "deny_cross_tenant");
    assert.equal(tenantMismatch.query, undefined);
    assert.equal(JSON.stringify(tenantMismatch).includes(ORG_B), false);
  });

  test("denies malformed cursor before query and without exposing raw cursor", () => {
    const rawCursor = "not-a-valid-cursor";
    const decision = evaluateAuditReadPolicy(
      readInput({
        pagination: {
          cursor: rawCursor,
        },
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_cursor_context_mismatch");
    assert.equal(decision.query, undefined);
    assert.equal(decision.metadataRedacted.cursorRequested, true);
    assert.equal(decision.metadataRedacted.cursorValid, false);
    assert.equal(decision.metadataRedacted.cursorOutcome, "deny_malformed_cursor");
    assert.equal(JSON.stringify(decision).includes(rawCursor), false);
  });

  test("minimizes projection and excludes raw payload prompt clinical payment secret and URL fields", () => {
    const decision = evaluateAuditReadPolicy(
      readInput({
        projection: {
          fields: [
            "id",
            "occurredAt",
            "metadataRedacted",
            ...UNSAFE_FIELD_NAMES,
          ],
        },
      }),
    );

    const projection = decision.query?.projection;
    const fields = projection?.fields ?? [];

    assert.equal(decision.allowed, true);
    assert.ok(fields.includes("id"));
    assert.ok(fields.includes("occurredAt"));
    assert.ok(fields.includes("metadataRedacted"));
    assert.equal(projection?.rawPayloadIncluded, false);
    assert.equal(projection?.promptIncluded, false);
    assert.equal(projection?.clinicalContentIncluded, false);
    assert.equal(projection?.paymentDataIncluded, false);
    assert.equal(projection?.secretIncluded, false);
    assert.equal(projection?.urlIncluded, false);
    assert.equal(projection?.metadataRedacted.projectionFieldCount, 3);
    assert.equal(projection?.metadataRedacted.forbiddenFieldCount, UNSAFE_FIELD_NAMES.length);
    assert.equal(projection?.metadataRedacted.rawPayloadIncluded, false);
    assert.equal(projection?.metadataRedacted.clinicalContentIncluded, false);

    for (const unsafeField of UNSAFE_FIELD_NAMES) {
      assert.equal(fields.includes(unsafeField as AuditReadProjectionField), false);
      assert.ok(projection?.forbiddenFields.includes(unsafeField));
    }
  });

  test("re-redacts persisted audit metadata before record projection", () => {
    const record = auditRecordFixture({
      metadataRedacted: {
        reasonCode: "audit_read_allowed",
        targetFamily: "audit",
        provider: "https://unsafe-provider.example/audit",
        supportTicketId: "ticket-raw-fixture-should-not-leak",
        supportTicketIdHash: "qvhash_v1_support_ticket_fixture",
        clinicalNarrative: "animal with synthetic clinical fixture",
        paymentPayload: "synthetic payment fixture",
      } as unknown as AuditEventRecord["metadataRedacted"],
    });

    const projected = projectAuditReadRecord({
      record,
      projection: {
        fields: ["id", "targetId", "targetFamily", "metadataRedacted"],
      },
    });
    const metadata = projected.metadataRedacted as Readonly<Record<string, unknown>>;
    const serialized = JSON.stringify(projected);

    assert.equal(projected.id, record.id);
    assert.equal(projected.targetId, "audit-target-fixture");
    assert.equal(projected.targetFamily, "audit");
    assert.equal(metadata.reasonCode, "audit_read_allowed");
    assert.equal(metadata.targetFamily, "audit");
    assert.equal(metadata.provider, "[redacted:unsafe_string]");
    assert.equal("supportTicketId" in metadata, false);
    assert.equal(metadata.supportTicketIdHash, "qvhash_v1_support_ticket_fixture");
    assert.equal("clinicalNarrative" in metadata, false);
    assert.equal("paymentPayload" in metadata, false);
    assert.equal(serialized.includes("ticket-raw-fixture-should-not-leak"), false);
    assert.equal(serialized.includes("animal with synthetic clinical fixture"), false);
    assert.equal(serialized.includes("synthetic payment fixture"), false);
  });

  test("requires correlation id for sensitive audit reads before projection", () => {
    const decision = evaluateAuditReadPolicy(
      readInput({
        correlationId: undefined,
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_missing_correlation_id");
    assert.equal(decision.query, undefined);
    assert.equal(decision.auditEventCandidate, undefined);
    assert.equal(decision.projectionEvaluated, false);
    assert.equal(decision.metadataRedacted.surface, "audit_read");
    assert.equal(decision.metadataRedacted.outcome, "deny_missing_correlation_id");
    assert.ok(
      decision.requiredActions.includes(
        "Attach a server-generated correlation id before projecting audit events.",
      ),
    );
  });

  test("blocks support audit reads when the support grant has the wrong scope", () => {
    const decision = evaluateAuditReadPolicy(
      readInput({
        actor: {
          userId: USER_A,
          kind: "internal_support",
          permissions: ["audit.support_read"],
          supportGrant: {
            organizationId: ORG_A,
            status: "open",
            scopes: ["billing.status_read"],
            expiresAt: "2026-05-20T19:00:00.000Z" as ISODateTimeString,
            approved: true,
          },
        },
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_support_wrong_scope");
    assert.equal(decision.organizationId, ORG_A);
    assert.equal(decision.query, undefined);
    assert.equal(decision.projectionEvaluated, false);
    assert.equal(decision.metadataRedacted.supportGrantStatus, "open");
    assert.equal(decision.metadataRedacted.supportGrantScopeCount, 1);
    assert.ok(
      decision.requiredActions.includes(
        "Request an explicit audit.read_redacted support scope before audit projection.",
      ),
    );
  });

  test("blocks support audit reads when the support grant is not time scoped", () => {
    const decision = evaluateAuditReadPolicy(
      readInput({
        actor: {
          userId: USER_A,
          kind: "internal_support",
          permissions: ["audit.support_read"],
          supportGrant: {
            organizationId: ORG_A,
            status: "open",
            scopes: ["audit.read_redacted"],
            approved: true,
          },
        },
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_support_time_scope_missing");
    assert.equal(decision.organizationId, ORG_A);
    assert.equal(decision.query, undefined);
    assert.equal(decision.projectionEvaluated, false);
    assert.ok(
      decision.requiredActions.includes(
        "Attach a valid support grant expiration before reading tenant audit events.",
      ),
    );
  });

  test("blocks export-like page walking before projection", () => {
    const decision = evaluateAuditReadPolicy(
      readInput({
        pagination: {
          limit: AUDIT_READ_MAX_PAGE_LIMIT,
          pageWalkDepth: 50,
        },
      }),
    );

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_export_like_read");
    assert.equal(decision.organizationId, ORG_A);
    assert.equal(decision.query, undefined);
    assert.equal(decision.projectionEvaluated, false);
    assert.equal(decision.auditEventCandidate?.allowed, true);
    assert.equal(decision.auditEventCandidate?.event?.reasonCode, "audit_read_export_like_denied");
    assert.equal(decision.metadataRedacted.pageWalkDepth, undefined);
  });
});

function readInput(
  overrides: Partial<AuditReadPolicyInput> = {},
): AuditReadPolicyInput {
  return {
    actor: actorFixture(),
    requestedOrganizationId: ORG_A,
    occurredAt: NOW,
    correlationId: CORRELATION_ID,
    ...overrides,
  };
}

function actorFixture(
  overrides: Partial<AuditReadActorContext> = {},
): AuditReadActorContext {
  return {
    userId: USER_A,
    organizationId: ORG_A,
    permissions: ["audit.read"],
    ...overrides,
  };
}

function auditRecordFixture(
  overrides: Partial<AuditEventRecord> = {},
): AuditEventRecord {
  return {
    id: "audit-read-record-fixture-001" as AuditEventId,
    action: "admin.tenant_data_viewed",
    category: "admin",
    severity: "high",
    scope: {
      kind: "tenant",
      organizationId: ORG_A,
      source: "session",
    },
    organizationId: ORG_A,
    actorUserId: USER_A,
    target: {
      type: "admin_view",
      id: "audit-target-fixture",
      organizationId: ORG_A,
    },
    outcome: "success",
    reasonCode: "audit_read_allowed",
    occurredAt: NOW,
    persistedAt: NOW,
    correlationId: CORRELATION_ID,
    metadataRedacted: {
      reasonCode: "audit_read_allowed",
      targetFamily: "audit",
      appendOnly: true,
    },
    appendOnly: true,
    ...overrides,
  };
}

function assertSafeGovernanceMetadata(metadata: Readonly<Record<string, unknown>>): void {
  const serialized = JSON.stringify(metadata);

  for (const unsafeField of UNSAFE_FIELD_NAMES) {
    assert.equal(unsafeField in metadata, false);
  }

  assert.equal(serialized.includes("https://"), false);
  assert.equal(serialized.includes("synthetic clinical fixture"), false);
  assert.equal(serialized.includes("synthetic payment fixture"), false);
}
