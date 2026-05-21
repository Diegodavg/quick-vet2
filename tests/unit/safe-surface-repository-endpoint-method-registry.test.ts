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
} from "../../src/modules/core/safe-surface-repository-endpoint-method-descriptor.js";
import type {
  SafeSurfaceRepositoryEndpointMethodDescriptorContract,
  SafeSurfaceRepositoryEndpointMethodDescriptorName,
} from "../../src/modules/core/safe-surface-repository-endpoint-method-descriptor.js";
import {
  registerProviderFreeSafeSurfaceRepositoryEndpointMethods,
  PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_METHOD_REGISTRY_BOUNDARY,
} from "../../src/modules/core/safe-surface-repository-endpoint-method-registry.js";
import {
  bindProviderFreeSafeSurfaceRepositoryEndpointInterface,
} from "../../src/modules/core/safe-surface-repository-endpoint-interface.js";
import {
  bindProviderFreeSafeSurfaceRepositoryEndpointShell,
} from "../../src/modules/core/safe-surface-repository-endpoint-shell.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_safe_surface_method_registry_fixture_a" as OrganizationId;
const USER_A = "user_safe_surface_method_registry_fixture_a" as UserId;
const NOW = "2026-05-21T03:06:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("safe-surface-method-registry-correlation-001");

describe("safe surface repository endpoint method registry", () => {
  test("keeps method registry provider-free non-callable and payload-free", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_METHOD_REGISTRY_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      routeHandlerRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      storageRequired: false,
      queueRequired: false,
      networkRequired: false,
      realDataRequired: false,
      providerFreeMethodRegistryAvailable: true,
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

  test("allows repository registry only from approved repository method descriptors", () => {
    const contract = registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
      registry: "provider_free_repository_method_registry",
      methodDescriptors: [
        buildRepositoryMethodDescriptor("store_admin_snapshot_descriptor", "store_admin_snapshot"),
        buildRepositoryMethodDescriptor("append_audit_event_descriptor", "append_audit_event"),
      ],
      expectedSurface: "admin_dashboard_snapshot",
      requiredOperations: ["store_admin_snapshot", "append_audit_event"],
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_method_registry");
    assert.equal(contract.expectedDescriptor, "provider_free_repository_method_descriptor");
    assert.equal(contract.surface, "admin_dashboard_snapshot");
    assert.equal(contract.registeredMethodCount, 2);
    assert.deepEqual(contract.registeredOperations, ["store_admin_snapshot", "append_audit_event"]);
    assert.equal(contract.descriptorsVerified, true);
    assert.equal(contract.methodRegistryReady, true);
    assert.equal(contract.methodCallable, false);
    assert.equal(contract.repositoryMethodExposed, false);
    assert.equal(contract.payloadAccepted, false);
    assert.equal(contract.repositoryWriteExecuted, false);
  });

  test("allows endpoint registry only from approved endpoint method descriptors", () => {
    const contract = registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
      registry: "provider_free_endpoint_method_registry",
      methodDescriptors: [
        buildEndpointMethodDescriptor("plan_export_manifest_descriptor", "plan_export_manifest"),
        buildEndpointMethodDescriptor("return_safe_status_descriptor", "return_safe_status"),
      ],
      expectedSurface: "future_export_manifest",
      requiredOperations: ["plan_export_manifest", "return_safe_status"],
    });

    assert.equal(contract.allowed, true);
    assert.equal(contract.outcome, "allow_provider_free_method_registry");
    assert.equal(contract.expectedDescriptor, "provider_free_endpoint_method_descriptor");
    assert.equal(contract.surface, "future_export_manifest");
    assert.equal(contract.registeredMethodCount, 2);
    assert.deepEqual(contract.registeredMethodDescriptors, [
      "plan_export_manifest_descriptor",
      "return_safe_status_descriptor",
    ]);
    assert.equal(contract.endpointMethodExposed, false);
    assert.equal(contract.methodCallable, false);
    assert.equal(contract.handlerBound, false);
    assert.equal(contract.routeHandlerExecuted, false);
    assert.equal(contract.responseBodyCreated, false);
  });

  test("allows every provider-free operation family through matching registries", () => {
    const repositoryRegistry = registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
      registry: "provider_free_repository_method_registry",
      methodDescriptors: [
        buildRepositoryMethodDescriptor("append_audit_event_descriptor", "append_audit_event"),
        buildRepositoryMethodDescriptor("store_admin_snapshot_descriptor", "store_admin_snapshot"),
        buildRepositoryMethodDescriptor("store_safe_projection_descriptor", "store_safe_projection"),
      ],
      requiredOperations: ["append_audit_event", "store_admin_snapshot", "store_safe_projection"],
    });
    const endpointRegistry = registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
      registry: "provider_free_endpoint_method_registry",
      methodDescriptors: [
        buildEndpointMethodDescriptor("plan_export_manifest_descriptor", "plan_export_manifest"),
        buildEndpointMethodDescriptor("return_safe_projection_descriptor", "return_safe_projection"),
        buildEndpointMethodDescriptor("return_safe_status_descriptor", "return_safe_status"),
      ],
      requiredOperations: ["plan_export_manifest", "return_safe_projection", "return_safe_status"],
    });

    assert.equal(repositoryRegistry.outcome, "allow_provider_free_method_registry");
    assert.equal(endpointRegistry.outcome, "allow_provider_free_method_registry");
  });

  test("denies empty and denied method descriptors before registry aggregation", () => {
    const deniedDescriptor = describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
      descriptor: "provider_free_repository_method_descriptor",
      methodDescriptor: "store_admin_snapshot_descriptor",
      shellContract: undefined,
    });

    assert.equal(
      registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
        registry: "provider_free_repository_method_registry",
        methodDescriptors: [],
      }).outcome,
      "deny_empty_method_descriptors",
    );

    const contract = registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
      registry: "provider_free_repository_method_registry",
      methodDescriptors: [deniedDescriptor],
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_method_descriptor");
    assert.equal(contract.descriptorsVerified, false);
    assert.equal(contract.methodRegistryReady, false);
  });

  test("denies wrong registry duplicate surface and missing required operation", () => {
    const repositoryDescriptor = buildRepositoryMethodDescriptor(
      "store_admin_snapshot_descriptor",
      "store_admin_snapshot",
    );

    assert.equal(
      registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
        registry: "provider_free_endpoint_method_registry",
        methodDescriptors: [repositoryDescriptor],
      }).outcome,
      "deny_wrong_registry",
    );

    assert.equal(
      registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
        registry: "provider_free_repository_method_registry",
        methodDescriptors: [repositoryDescriptor, repositoryDescriptor],
      }).outcome,
      "deny_duplicate_method_descriptor",
    );

    assert.equal(
      registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
        registry: "provider_free_repository_method_registry",
        methodDescriptors: [repositoryDescriptor],
        expectedSurface: "billing_safe_metadata",
      }).outcome,
      "deny_wrong_surface",
    );

    assert.equal(
      registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
        registry: "provider_free_repository_method_registry",
        methodDescriptors: [repositoryDescriptor],
        requiredOperations: ["append_audit_event"],
      }).outcome,
      "deny_wrong_operation",
    );
  });

  test("denies forged method descriptors even when allowed is true", () => {
    const forgedDescriptor = {
      ...buildRepositoryMethodDescriptor("store_admin_snapshot_descriptor", "store_admin_snapshot"),
      methodCallable: true,
      handlerBound: true,
      payloadAccepted: true,
      providerBacked: true,
    } as unknown as SafeSurfaceRepositoryEndpointMethodDescriptorContract;
    const contract = registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
      registry: "provider_free_repository_method_registry",
      methodDescriptors: [forgedDescriptor],
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_invalid_method_descriptor");
    assert.equal(contract.methodRegistryReady, false);
    assert.ok(
      contract.requiredActions.includes(
        "Repository/endpoint method descriptors must not expose methods, become callable, bind handlers, accept, return, persist, store, write, route or create responses.",
      ),
    );
    assert.ok(
      contract.requiredActions.includes(
        "Repository/endpoint method descriptors must remain provider-free and real-data-free.",
      ),
    );
  });

  test("denies stale wrong-outcome not-ready and missing-scope method descriptors", () => {
    const staleVersionDescriptor = {
      ...buildRepositoryMethodDescriptor("store_admin_snapshot_descriptor", "store_admin_snapshot"),
      version: "safe_surface_repository_endpoint_method_descriptor_v0",
    } as unknown as SafeSurfaceRepositoryEndpointMethodDescriptorContract;
    const wrongOutcomeDescriptor = {
      ...buildRepositoryMethodDescriptor("store_admin_snapshot_descriptor", "store_admin_snapshot"),
      outcome: "deny_wrong_descriptor",
    } as unknown as SafeSurfaceRepositoryEndpointMethodDescriptorContract;
    const notReadyDescriptor = {
      ...buildRepositoryMethodDescriptor("store_admin_snapshot_descriptor", "store_admin_snapshot"),
      shellVerified: false,
      methodDescriptorReady: false,
    } as unknown as SafeSurfaceRepositoryEndpointMethodDescriptorContract;
    const missingTenantDescriptor = {
      ...buildRepositoryMethodDescriptor("store_admin_snapshot_descriptor", "store_admin_snapshot"),
      metadataRedacted: {
        correlationId: CORRELATION_ID,
      },
    } as unknown as SafeSurfaceRepositoryEndpointMethodDescriptorContract;

    for (const methodDescriptor of [
      staleVersionDescriptor,
      wrongOutcomeDescriptor,
      notReadyDescriptor,
      missingTenantDescriptor,
    ]) {
      const contract = registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
        registry: "provider_free_repository_method_registry",
        methodDescriptors: [methodDescriptor],
      });

      assert.equal(contract.allowed, false);
      assert.equal(contract.outcome, "deny_invalid_method_descriptor");
      assert.equal(contract.methodRegistryReady, false);
    }
  });

  test("does not echo unsafe values from denied or forged method descriptors", () => {
    const unsafeValue = "https://unsafe.example.test/repository-endpoint-method-registry";
    const deniedDescriptor = {
      ...buildRepositoryMethodDescriptor("store_admin_snapshot_descriptor", "store_admin_snapshot"),
      allowed: false,
      outcome: "deny_wrong_descriptor",
      reasons: [unsafeValue],
      requiredActions: [unsafeValue],
    } as unknown as SafeSurfaceRepositoryEndpointMethodDescriptorContract;
    const contract = registerProviderFreeSafeSurfaceRepositoryEndpointMethods({
      registry: "provider_free_repository_method_registry",
      methodDescriptors: [deniedDescriptor],
    });

    assert.equal(contract.allowed, false);
    assert.equal(contract.outcome, "deny_method_descriptor");
    assert.equal(JSON.stringify(contract).includes(unsafeValue), false);
    assert.equal(contract.payloadReturned, false);
    assert.equal(contract.payloadPersisted, false);
    assert.equal(contract.methodCallable, false);
  });
});

function buildRepositoryMethodDescriptor(
  methodDescriptor: SafeSurfaceRepositoryEndpointMethodDescriptorName,
  operation: SafeSurfaceAdapterOperation,
): SafeSurfaceRepositoryEndpointMethodDescriptorContract {
  return describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
    descriptor: "provider_free_repository_method_descriptor",
    methodDescriptor,
    shellContract: bindProviderFreeSafeSurfaceRepositoryEndpointShell({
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
    }),
    expectedSurface: "admin_dashboard_snapshot",
    expectedOperation: operation,
  });
}

function buildEndpointMethodDescriptor(
  methodDescriptor: SafeSurfaceRepositoryEndpointMethodDescriptorName,
  operation: SafeSurfaceAdapterOperation,
): SafeSurfaceRepositoryEndpointMethodDescriptorContract {
  return describeProviderFreeSafeSurfaceRepositoryEndpointMethod({
    descriptor: "provider_free_endpoint_method_descriptor",
    methodDescriptor,
    shellContract: bindProviderFreeSafeSurfaceRepositoryEndpointShell({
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
