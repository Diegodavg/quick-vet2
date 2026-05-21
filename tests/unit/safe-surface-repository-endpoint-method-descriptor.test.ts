import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildAdminAuditExportContract,
  buildAdminDashboardSnapshot,
} from "../../src/modules/admin/index.js";
import { createAuditCorrelationId } from "../../src/modules/audit/index.js";
import {
  planProviderFreeSafeSurfaceAdapter,
} from "../../src/modules/core/safe-surface-adapters.js";
import type { SafeSurfaceAdapterOperation } from "../../src/modules/core/safe-surface-adapters.js";
import {
  evaluateSafeSurfaceComposedGate,
} from "../../src/modules/core/safe-surface-composed-gate.js";
import type { SafeSurfaceComposedGateDecision } from "../../src/modules/core/safe-surface-composed-gate.js";
import {
  evaluateSafeSurfaceContract,
} from "../../src/modules/core/safe-surface-contract.js";
import {
  evaluateSafeSurfaceDto,
} from "../../src/modules/core/safe-surface-dtos.js";
import {
  planProviderFreeInMemorySafeSurfacePort,
} from "../../src/modules/core/safe-surface-in-memory-port.js";
import {
  planProviderFreeLocalSafeSurfaceFakeAdapter,
} from "../../src/modules/core/safe-surface-local-fake-adapter.js";
import {
  runProviderFreeLocalSafeSurfaceFakeRuntime,
} from "../../src/modules/core/safe-surface-local-fake-runtime.js";
import {
  describeProviderFreeSafeSurfaceRepositoryEndpointMethod,
  PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_METHOD_DESCRIPTOR_BOUNDARY,
} from "../../src/modules/core/safe-surface-repository-endpoint-method-descriptor.js";
import type {
  SafeSurfaceRepositoryEndpointMethodDescriptorName,
} from "../../src/modules/core/safe-surface-repository-endpoint-method-descriptor.js";
import {
  bindProviderFreeSafeSurfaceRepositoryEndpointInterface,
} from "../../src/modules/core/safe-surface-repository-endpoint-interface.js";
import {
  bindProviderFreeSafeSurfaceRepositoryEndpointShell,
} from "../../src/modules/core/safe-surface-repository-endpoint-shell.js";
import type { SafeSurfaceRepositoryEndpointShellContract } from "../../src/modules/core/safe-surface-repository-endpoint-shell.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_method_descriptor_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_method_descriptor_fixture_a" as UserId;
const NOW = "2026-05-21T02:28:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-method-descriptor-correlation-001");

describe("safe surface repository endpoint method descriptors", () => {
  test("keeps method descriptors provider-free non-callable and payload-free", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_METHOD_DESCRIPTOR_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      providerFreeMethodDescriptorAvailable: true,
      futureMethodsExposed: false,
      repositoryMethodExposed: false,
      endpointMethodExposed: false,
      methodCallable: false,
      handlerBound: false,
      inMemoryStorageCreated: false,
      payloadAccepted: false,
      payloadReturned: false,
      payloadPersisted: false,
      repositoryWriteExecuted: false,
      routeHandlerExecuted: false,
      responseBodyCreated: false,
      deterministicOnly: true,
    });
  });

  test("allows repository method descriptor only from an approved repository shell", () => {
    const contract = describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
      descriptor: "provider_free_repository_method_descriptor",
      methodDescriptor: "store_admin_snapshot_descriptor",
      shellContract: buildRepositoryShellContract(),
      expectedSurface: "admin_dashboard_snapshot",
      expectedOperation: "store_admin_snapshot",
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_method_descriptor");
    assert.equal(contract.expectedShell, "provider_free_repository_shell");
    assert.equal(contract.methodOperation, "store_admin_snapshot");
    assert.equal(contract.surface, "admin_dashboard_snapshot");
    assert.equal(contract.operation, "store_admin_snapshot");
    assert.equal(contract.shellVerified, true);
    assert.equal(contract.methodDescriptorReady, true);
    assert.equal(contract.futureMethodsExposed, false);
    assert.equal(contract.repositoryMethodExposed, false);
    assert.equal(contract.methodCallable, false);
    assert.equal(contract.payloadAccepted, false);
    assert.equal(contract.repositoryWriteExecuted, false);
  });

  test("allows endpoint method descriptor only from an approved endpoint shell", () => {
    const contract = describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
      descriptor: "provider_free_endpoint_method_descriptor",
      methodDescriptor: "plan_export_manifest_descriptor",
      shellContract: buildEndpointShellContract(),
      expectedSurface: "future_export_manifest",
      expectedOperation: "plan_export_manifest",
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_method_descriptor");
    assert.equal(contract.expectedShell, "provider_free_endpoint_shell");
    assert.equal(contract.methodOperation, "plan_export_manifest");
    assert.equal(contract.surface, "future_export_manifest");
    assert.equal(contract.operation, "plan_export_manifest");
    assert.equal(contract.endpointMethodExposed, false);
    assert.equal(contract.methodCallable, false);
    assert.equal(contract.handlerBound, false);
    assert.equal(contract.routeHandlerExecuted, false);
    assert.equal(contract.responseBodyCreated, false);
  });

  test("allows every provider-free operation family through matching method descriptors", () => {
    const repositoryDescriptors: ReadonlyArray<readonly [
      SafeSurfaceRepositoryEndpointMethodDescriptorName,
      SafeSurfaceAdapterOperation,
    ]> = [
      ["append_audit_event_descriptor", "append_audit_event"],
      ["store_admin_snapshot_descriptor", "store_admin_snapshot"],
      ["store_safe_projection_descriptor", "store_safe_projection"],
    ];
    const endpointDescriptors: ReadonlyArray<readonly [
      SafeSurfaceRepositoryEndpointMethodDescriptorName,
      SafeSurfaceAdapterOperation,
    ]> = [
      ["plan_export_manifest_descriptor", "plan_export_manifest"],
      ["return_safe_projection_descriptor", "return_safe_projection"],
      ["return_safe_status_descriptor", "return_safe_status"],
    ];

    for (const [methodDescriptor, operation] of repositoryDescriptors) {
      assert.equal(
        describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
          descriptor: "provider_free_repository_method_descriptor",
          methodDescriptor,
          shellContract: buildRepositoryShellContract(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_provider_free_method_descriptor",
      );
    }

    for (const [methodDescriptor, operation] of endpointDescriptors) {
      assert.equal(
        describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
          descriptor: "provider_free_endpoint_method_descriptor",
          methodDescriptor,
          shellContract: buildEndpointShellContract(operation),
          expectedOperation: operation,
        }).outcome,
        "allow_provider_free_method_descriptor",
      );
    }
  });

  test("denies missing or denied shell contracts before method description", () => {
    const deniedShell = bindProviderFreeSafeSurfaceRepositoryEndpointShell({
      shell: "provider_free_repository_shell",
      interfaceContract: undefined,
    });

    assert.equal(
      describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
        descriptor: "provider_free_repository_method_descriptor",
        methodDescriptor: "store_admin_snapshot_descriptor",
      }).outcome,
      "deny_missing_shell_contract",
    );

    const contract = describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
      descriptor: "provider_free_repository_method_descriptor",
      methodDescriptor: "store_admin_snapshot_descriptor",
      shellContract: deniedShell,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_shell_contract");
    assert.equal(contract.shellVerified, false);
    assert.equal(contract.methodDescriptorReady, false);
  });

  test("denies wrong descriptor surface operation and method descriptor operation", () => {
    const repositoryShell = buildRepositoryShellContract();
    const endpointShell = buildEndpointShellContract();

    assert.equal(
      describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
        descriptor: "provider_free_endpoint_method_descriptor",
        methodDescriptor: "plan_export_manifest_descriptor",
        shellContract: repositoryShell,
      }).outcome,
      "deny_wrong_descriptor",
    );

    assert.equal(
      describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
        descriptor: "provider_free_repository_method_descriptor",
        methodDescriptor: "store_admin_snapshot_descriptor",
        shellContract: endpointShell,
      }).outcome,
      "deny_wrong_descriptor",
    );

    assert.equal(
      describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
        descriptor: "provider_free_repository_method_descriptor",
        methodDescriptor: "store_admin_snapshot_descriptor",
        shellContract: repositoryShell,
        expectedSurface: "billing_safe_metadata",
      }).outcome,
      "deny_wrong_surface",
    );

    assert.equal(
      describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
        descriptor: "provider_free_repository_method_descriptor",
        methodDescriptor: "store_admin_snapshot_descriptor",
        shellContract: repositoryShell,
        expectedOperation: "append_audit_event",
      }).outcome,
      "deny_wrong_operation",
    );

    assert.equal(
      describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
        descriptor: "provider_free_repository_method_descriptor",
        methodDescriptor: "append_audit_event_descriptor",
        shellContract: repositoryShell,
      }).outcome,
      "deny_wrong_operation",
    );
  });

  test("denies forged shell contracts even when allowed is true", () => {
    const forgedShell = {
      ...buildRepositoryShellContract(),
      futureMethodsExposed: true,
      repositoryMethodExposed: true,
      payloadAccepted: true,
      providerBacked: true,
    } as unknown as SafeSurfaceRepositoryEndpointShellContract;
    const contract = describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
      descriptor: "provider_free_repository_method_descriptor",
      methodDescriptor: "store_admin_snapshot_descriptor",
      shellContract: forgedShell,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_invalid_shell_contract");
    assert.equal(contract.methodDescriptorReady, false);
    assert.ok(
      contract.requiredActions.includes(
        "Repository/endpoint shells must not expose methods, accept, return, persist, store, write, route or create responses.",
      ),
    );
    assert.ok(
      contract.requiredActions.includes(
        "Repository/endpoint shells must remain provider-free and real-data-free.",
      ),
    );
  });

  test("denies stale wrong-outcome not-ready and missing-scope shell contracts", () => {
    const staleVersionShell = {
      ...buildRepositoryShellContract(),
      version: "safe_surface_repository_endpoint_shell_v0",
    } as unknown as SafeSurfaceRepositoryEndpointShellContract;
    const wrongOutcomeShell = {
      ...buildRepositoryShellContract(),
      outcome: "deny_wrong_shell",
    } as unknown as SafeSurfaceRepositoryEndpointShellContract;
    const notReadyShell = {
      ...buildRepositoryShellContract(),
      interfaceVerified: false,
      shellContractReady: false,
    } as unknown as SafeSurfaceRepositoryEndpointShellContract;
    const missingTenantShell = {
      ...buildRepositoryShellContract(),
      metadataRedacted: {
        correlationId: CORRELATION_ID,
      },
    } as unknown as SafeSurfaceRepositoryEndpointShellContract;

    for (const shellContract of [
      staleVersionShell,
      wrongOutcomeShell,
      notReadyShell,
      missingTenantShell,
    ]) {
      const contract = describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
        descriptor: "provider_free_repository_method_descriptor",
        methodDescriptor: "store_admin_snapshot_descriptor",
        shellContract,
      });

      assert.equal(contract.allowed, false);
      assert.equal(contract.outcome, "deny_invalid_shell_contract");
      assert.equal(contract.methodDescriptorReady, false);
    }
  });

  test("does not echo unsafe values from denied or forged shell contracts", () => {
    const unsafeValue = "https://unsafe.example.test/repository-endpoint-method-descriptor";
    const deniedShell = {
      ...buildRepositoryShellContract(),
      allowed: false,
      outcome: "deny_wrong_shell",
      reasons: [unsafeValue],
      requiredActions: [unsafeValue],
    } as unknown as SafeSurfaceRepositoryEndpointShellContract;
    const contract = describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
      descriptor: "provider_free_repository_method_descriptor",
      methodDescriptor: "store_admin_snapshot_descriptor",
      shellContract: deniedShell,
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_shell_contract");
    assert.equal(JSON.stringify(contract).includes(unsafeValue), false);
    assert.equal(contract.payloadReturned, false);
    assert.equal(contract.payloadPersisted, false);
    assert.equal(contract.methodCallable, false);
  });
});

function buildRepositoryShellContract(
  operation: SafeSurfaceAdapterOperation = "store_admin_snapshot",
): SafeSurfaceRepositoryEndpointShellContract {
  return bindProviderFreeSafeSurfaceRepositoryEndpointShell({
    shell: "provider_free_repository_shell",
    interfaceContract: bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
      interfaceKind: "provider_free_repository_interface",
      dryRun: runProviderFreeLocalSafeSurfaceFakeRuntime({
        runtime: "local_fake_repository_runtime",
        adapterPlan: planProviderFreeLocalSafeSurfaceFakeAdapter({
          adapter: "local_fake_repository",
          portPlan: planProviderFreeInMemorySafeSurfacePort({
            port: "in_memory_repository_port",
            gateDecision: buildRepositoryComposedGate(operation),
            expectedSurface: "admin_dashboard_snapshot",
            expectedOperation: operation,
          }),
          expectedSurface: "admin_dashboard_snapshot",
          expectedOperation: operation,
        }),
        expectedSurface: "admin_dashboard_snapshot",
        expectedOperation: operation,
      }),
      expectedSurface: "admin_dashboard_snapshot",
      expectedOperation: operation,
    }),
    expectedSurface: "admin_dashboard_snapshot",
    expectedOperation: operation,
  });
}

function buildEndpointShellContract(
  operation: SafeSurfaceAdapterOperation = "plan_export_manifest",
): SafeSurfaceRepositoryEndpointShellContract {
  return bindProviderFreeSafeSurfaceRepositoryEndpointShell({
    shell: "provider_free_endpoint_shell",
    interfaceContract: bindProviderFreeSafeSurfaceRepositoryEndpointInterface({
      interfaceKind: "provider_free_endpoint_interface",
      dryRun: runProviderFreeLocalSafeSurfaceFakeRuntime({
        runtime: "local_fake_endpoint_runtime",
        adapterPlan: planProviderFreeLocalSafeSurfaceFakeAdapter({
          adapter: "local_fake_endpoint",
          portPlan: planProviderFreeInMemorySafeSurfacePort({
            port: "in_memory_endpoint_port",
            gateDecision: buildEndpointComposedGate(operation),
            expectedSurface: "future_export_manifest",
            expectedOperation: operation,
          }),
          expectedSurface: "future_export_manifest",
          expectedOperation: operation,
        }),
        expectedSurface: "future_export_manifest",
        expectedOperation: operation,
      }),
      expectedSurface: "future_export_manifest",
      expectedOperation: operation,
    }),
    expectedSurface: "future_export_manifest",
    expectedOperation: operation,
  });
}

function buildRepositoryComposedGate(
  operation: SafeSurfaceAdapterOperation = "store_admin_snapshot",
): SafeSurfaceComposedGateDecision {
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
    operation,
    decision: surfaceDecision,
  });

  return evaluateSafeSurfaceComposedGate({
    dtoDecision: evaluateSafeSurfaceDto({
      surface: "admin_dashboard_snapshot",
      payload,
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    }),
    surfaceDecision,
    adapterPlan,
    expectedSurface: "admin_dashboard_snapshot",
    expectedConsumer: "repository",
    expectedAdapter: "fake_repository",
    expectedOperation: operation,
  });
}

function buildEndpointComposedGate(
  operation: SafeSurfaceAdapterOperation = "plan_export_manifest",
): SafeSurfaceComposedGateDecision {
  const payload = buildAdminAuditExportContract({
    organizationId: ORG_A,
    requestedByUserId: USER_A,
    requestedAt: NOW,
    action: "audit.events.export_request",
    format: "jsonl",
    correlationId: CORRELATION_ID,
  }) as unknown as Readonly<Record<string, unknown>>;
  const surfaceDecision = evaluateSafeSurfaceContract({
    surface: "future_export_manifest",
    consumer: "endpoint",
    organizationId: ORG_A,
    correlationId: CORRELATION_ID,
    evaluatedAt: NOW,
    payload,
  });
  const adapterPlan = planProviderFreeSafeSurfaceAdapter({
    adapter: "fake_endpoint",
    operation,
    decision: surfaceDecision,
  });

  return evaluateSafeSurfaceComposedGate({
    dtoDecision: evaluateSafeSurfaceDto({
      surface: "future_export_manifest",
      payload,
      organizationId: ORG_A,
      correlationId: CORRELATION_ID,
    }),
    surfaceDecision,
    adapterPlan,
    expectedSurface: "future_export_manifest",
    expectedConsumer: "endpoint",
    expectedAdapter: "fake_endpoint",
    expectedOperation: operation,
  });
}

function buildAdminDashboardSnapshotFixture(): Readonly<Record<string, unknown>> {
  return buildAdminDashboardSnapshot({
    organizationId: ORG_A,
    generatedAt: NOW,
    counts: {
      totalMembers: 2,
      auditEvents: 4,
    },
  }) as unknown as Readonly<Record<string, unknown>>;
}
