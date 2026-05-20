import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUDIT_READ_MAX_PAGE_LIMIT,
  PROVIDER_FREE_AUDIT_READ_BOUNDARY,
  createAuditCorrelationId,
  evaluateAuditReadPolicy,
} from "../../src/modules/audit/index.js";
import type {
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
          cursor: " audit-read-cursor-fixture ",
          pageWalkDepth: 2,
        },
      }),
    );

    assert.equal(decision.allowed, true);
    assert.equal(decision.query?.pagination.limit, AUDIT_READ_MAX_PAGE_LIMIT);
    assert.equal(decision.query?.pagination.requestedLimit, AUDIT_READ_MAX_PAGE_LIMIT + 500);
    assert.equal(decision.query?.pagination.limitCapped, true);
    assert.equal(decision.query?.pagination.cursor, "audit-read-cursor-fixture");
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

    for (const unsafeField of UNSAFE_FIELD_NAMES) {
      assert.equal(fields.includes(unsafeField as AuditReadProjectionField), false);
      assert.ok(projection?.forbiddenFields.includes(unsafeField));
    }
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
