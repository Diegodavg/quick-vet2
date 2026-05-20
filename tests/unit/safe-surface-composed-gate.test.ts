import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildAdminDashboardSnapshot,
} from "../../src/modules/admin/index.js";
import { createAuditCorrelationId } from "../../src/modules/audit/index.js";
import {
  planProviderFreeSafeSurfaceAdapter,
} from "../../src/modules/core/safe-surface-adapters.js";
import type { SafeSurfaceAdapterPlan } from "../../src/modules/core/safe-surface-adapters.js";
import {
  PROVIDER_FREE_SAFE_SURFACE_COMPOSED_GATE_BOUNDARY,
  evaluateSafeSurfaceComposedGate,
} from "../../src/modules/core/safe-surface-composed-gate.js";
import {
  evaluateSafeSurfaceContract,
} from "../../src/modules/core/safe-surface-contract.js";
import type { SafeSurfaceContractDecision } from "../../src/modules/core/safe-surface-contract.js";
import {
  evaluateSafeSurfaceDto,
} from "../../src/modules/core/safe-surface-dtos.js";
import type { SafeSurfaceDtoDecision } from "../../src/modules/core/safe-surface-dtos.js";
import type {
  ISODateTimeString,
  OrganizationId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_composed_fixture_a" as OrganizationId;
const ORG_B = "org_safe_surface_composed_fixture_b" as OrganizationId;
const NOW = "2026-05-20T20:45:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-composed-correlation-fixture-001");
const OTHER_CORRELATION_ID = createAuditCorrelationId("safe-surface-composed-correlation-fixture-002");

describe("safe surface composed gate", () => {
  test("keeps composed gate provider-free and non-executing", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_COMPOSED_GATE_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      payloadAccepted: false,
      payloadReturned: false,
      payloadPersisted: false,
      deterministicOnly: true,
    });
  });

  test("allows composed repository gate only when DTO contract and adapter all agree", () => {
    const decisions = buildRepositoryDecisions();
    const gate = evaluateSafeSurfaceComposedGate({
      ...decisions,
      expectedSurface: "admin_dashboard_snapshot",
      expectedConsumer: "repository",
      expectedAdapter: "fake_repository",
      expectedOperation: "store_admin_snapshot",
    });

    assert.equal(gate.allowed, true);
    assert.equal(gate.outcome, "allow_composed_gate");
    assert.equal(gate.surface, "admin_dashboard_snapshot");
    assert.equal(gate.consumer, "repository");
    assert.equal(gate.adapter, "fake_repository");
    assert.equal(gate.dtoAllowed, true);
    assert.equal(gate.surfaceAllowed, true);
    assert.equal(gate.adapterAllowed, true);
    assert.equal(gate.payloadAccepted, false);
    assert.equal(gate.payloadReturned, false);
    assert.equal(gate.payloadPersisted, false);
    assert.equal(gate.repositoryWriteExecuted, false);
    assert.equal(gate.routeHandlerExecuted, false);
    assert.equal(gate.responseBodyCreated, false);
    assert.equal(gate.providerBacked, false);
  });

  test("denies composed gate when any required decision is missing", () => {
    const decisions = buildRepositoryDecisions();

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        surfaceDecision: decisions.surfaceDecision,
        adapterPlan: decisions.adapterPlan,
      }).outcome,
      "deny_missing_dto_decision",
    );

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        dtoDecision: decisions.dtoDecision,
        adapterPlan: decisions.adapterPlan,
      }).outcome,
      "deny_missing_safe_surface_decision",
    );

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        dtoDecision: decisions.dtoDecision,
        surfaceDecision: decisions.surfaceDecision,
      }).outcome,
      "deny_missing_adapter_plan",
    );
  });

  test("denies DTO safe surface and adapter denials before composed allow", () => {
    const decisions = buildRepositoryDecisions();
    const unsafeValue = "synthetic raw clinical narrative fixture";
    const deniedDto = evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload: {
        ...buildAdminDashboardSnapshotFixture(),
        note: unsafeValue,
      },
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });
    const deniedSurface = evaluateSafeSurfaceContract({
      surface: "admin_dashboard_snapshot",
      consumer: "repository",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      evaluatedAt: NOW,
      payload: {
        ...buildAdminDashboardSnapshotFixture(),
        rawClinicalContentIncluded: true,
      },
    });
    const endpointSurface = evaluateSafeSurfaceContract({
      surface: "admin_dashboard_snapshot",
      consumer: "endpoint",
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
      evaluatedAt: NOW,
      payload: buildAdminDashboardSnapshotFixture(),
    });
    const deniedAdapter = planProviderFreeSafeSurfaceAdapter({
      adapter: "fake_repository",
      operation: "store_admin_snapshot",
      decision: endpointSurface,
    });

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        dtoDecision: deniedDto,
        surfaceDecision: decisions.surfaceDecision,
        adapterPlan: decisions.adapterPlan,
      }).outcome,
      "deny_dto_decision",
    );

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        dtoDecision: decisions.dtoDecision,
        surfaceDecision: deniedSurface,
        adapterPlan: decisions.adapterPlan,
      }).outcome,
      "deny_safe_surface_decision",
    );

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        dtoDecision: decisions.dtoDecision,
        surfaceDecision: decisions.surfaceDecision,
        adapterPlan: deniedAdapter,
      }).outcome,
      "deny_adapter_plan",
    );

    assert.equal(JSON.stringify(deniedDto).includes(unsafeValue), false);
  });

  test("denies surface consumer tenant correlation and adapter mismatches", () => {
    const decisions = buildRepositoryDecisions();
    const billingDto = evaluateSafeSurfaceDto({
      surface: "billing_safe_metadata",
      payload: buildBillingSafeMetadataFixture(ORG_A),
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });
    const tenantBDto = evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload: buildAdminDashboardSnapshotFixture(ORG_B),
      organizationId: ORG_B,
      correlationId: CORRELATION_ID,
    });
    const correlationBDto = evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload: buildAdminDashboardSnapshotFixture(ORG_A),
      organizationId: ORG_A,
      correlationId: OTHER_CORRELATION_ID,
    });
    const forgedRepositoryPlan = {
      ...decisions.adapterPlan,
      adapter: "fake_repository",
      operation: "store_admin_snapshot",
      expectedConsumer: "repository",
    } satisfies SafeSurfaceAdapterPlan;

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        dtoDecision: billingDto,
        surfaceDecision: decisions.surfaceDecision,
        adapterPlan: decisions.adapterPlan,
      }).outcome,
      "deny_surface_mismatch",
    );

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        dtoDecision: decisions.dtoDecision,
        surfaceDecision: decisions.surfaceDecision,
        adapterPlan: forgedRepositoryPlan,
        expectedConsumer: "endpoint",
      }).outcome,
      "deny_consumer_mismatch",
    );

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        dtoDecision: tenantBDto,
        surfaceDecision: decisions.surfaceDecision,
        adapterPlan: decisions.adapterPlan,
      }).outcome,
      "deny_tenant_mismatch",
    );

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        dtoDecision: correlationBDto,
        surfaceDecision: decisions.surfaceDecision,
        adapterPlan: decisions.adapterPlan,
      }).outcome,
      "deny_correlation_mismatch",
    );

    assert.equal(
      evaluateSafeSurfaceComposedGate({
        ...decisions,
        expectedAdapter: "fake_endpoint",
      }).outcome,
      "deny_adapter_mismatch",
    );
  });

  test("denies forged decisions even when allowed fields are set to true", () => {
    const decisions = buildRepositoryDecisions();
    const forgedSurface = {
      ...decisions.surfaceDecision,
      consumer: "endpoint",
      safeForRepository: true,
      safeForEndpoint: false,
      payloadInspected: false,
      providerBacked: true,
    } as unknown as SafeSurfaceContractDecision;
    const forgedAdapter = {
      ...decisions.adapterPlan,
      routeHandlerExecuted: true,
    } as unknown as SafeSurfaceAdapterPlan;

    const surfaceGate = evaluateSafeSurfaceComposedGate({
      dtoDecision: decisions.dtoDecision,
      surfaceDecision: forgedSurface,
      adapterPlan: decisions.adapterPlan,
    });
    const adapterGate = evaluateSafeSurfaceComposedGate({
      dtoDecision: decisions.dtoDecision,
      surfaceDecision: decisions.surfaceDecision,
      adapterPlan: forgedAdapter,
    });

    assert.equal(surfaceGate.allowed, false);
    assert.equal(surfaceGate.outcome, "deny_invalid_decision");
    assert.ok(
      surfaceGate.requiredActions.includes(
        "Safe surface consumer and repository/endpoint flags must be internally consistent.",
      ),
    );
    assert.ok(
      surfaceGate.requiredActions.includes(
        "Safe surface decisions must remain provider-free and real-data-free.",
      ),
    );
    assert.equal(adapterGate.allowed, false);
    assert.equal(adapterGate.outcome, "deny_invalid_decision");
    assert.ok(
      adapterGate.requiredActions.includes(
        "Adapter plans must not accept, return, persist, write, route or create responses.",
      ),
    );
  });

  test("does not echo unsafe payload values in composed denial output", () => {
    const decisions = buildRepositoryDecisions();
    const unsafeValue = "https://unsafe.example.test/private-clinical-file.pdf";
    const deniedDto = evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload: {
        ...buildAdminDashboardSnapshotFixture(),
        metadataRedacted: {
          providerPayload: unsafeValue,
        },
      },
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    });
    const gate = evaluateSafeSurfaceComposedGate({
      dtoDecision: deniedDto,
      surfaceDecision: decisions.surfaceDecision,
      adapterPlan: decisions.adapterPlan,
    });

    assert.equal(gate.allowed, false);
    assert.equal(gate.outcome, "deny_dto_decision");
    assert.equal(JSON.stringify(gate).includes(unsafeValue), false);
    assert.equal(gate.payloadReturned, false);
    assert.equal(gate.payloadPersisted, false);
  });
});

function buildRepositoryDecisions(): {
  readonly dtoDecision: SafeSurfaceDtoDecision;
  readonly surfaceDecision: SafeSurfaceContractDecision;
  readonly adapterPlan: SafeSurfaceAdapterPlan;
} {
  const payload = buildAdminDashboardSnapshotFixture();
  const surfaceDecision = evaluateSafeSurfaceContract({
    surface: "admin_dashboard_snapshot",
    consumer: "repository",
    organizationId: ORG_A,
    correlationId: CORRELATION_ID,
    evaluatedAt: NOW,
    payload,
  });
  const adapterPlan = planProviderFreeSafeSurfaceAdapter({
    adapter: "fake_repository",
    operation: "store_admin_snapshot",
    decision: surfaceDecision,
  });

  return {
    dtoDecision: evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload,
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    }),
    surfaceDecision,
    adapterPlan,
  };
}

function buildAdminDashboardSnapshotFixture(
  organizationId: OrganizationId = ORG_A,
): Readonly<Record<string, unknown>> {
  return buildAdminDashboardSnapshot({
    organizationId,
    generatedAt: NOW,
    counts: {
      totalMembers: 2,
      clinicalSafetyBlocks: 1,
    },
  }) as unknown as Readonly<Record<string, unknown>>;
}

function buildBillingSafeMetadataFixture(
  organizationId: OrganizationId,
): Readonly<Record<string, unknown>> {
  return {
    organizationId,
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
    paymentDataIncluded: false,
    rawPayloadIncluded: false,
    rawClinicalContentIncluded: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
    metadataRedacted: {
      outcome: "billing_projection_ready",
      status: "trial_active",
    },
  };
}
