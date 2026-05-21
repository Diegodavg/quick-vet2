import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { SafeSurfaceAdapterOperation } from "./safe-surface-adapters.js";
import type { SafeSurfaceName } from "./safe-surface-contract.js";
import type {
  SafeSurfaceLocalFakeRuntimeDryRun,
  SafeSurfaceLocalFakeRuntimeKind,
} from "./safe-surface-local-fake-runtime.js";

export const PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_INTERFACE_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  routeHandlerRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  storageRequired: false,
  queueRequired: false,
  networkRequired: false,
  realDataRequired: false,
  providerFreeInterfaceAvailable: true,
  inMemoryStorageCreated: false,
  payloadAccepted: false,
  payloadReturned: false,
  payloadPersisted: false,
  repositoryWriteExecuted: false,
  routeHandlerExecuted: false,
  responseBodyCreated: false,
  deterministicOnly: true,
} as const;

export type SafeSurfaceRepositoryEndpointInterfaceKind =
  | "provider_free_repository_interface"
  | "provider_free_endpoint_interface";

export type SafeSurfaceRepositoryEndpointInterfaceOutcome =
  | "allow_provider_free_interface_contract"
  | "deny_missing_local_fake_runtime_dry_run"
  | "deny_local_fake_runtime_dry_run"
  | "deny_invalid_local_fake_runtime_dry_run"
  | "deny_wrong_interface"
  | "deny_wrong_surface"
  | "deny_wrong_operation";

export interface SafeSurfaceRepositoryEndpointInterfaceInput {
  readonly interfaceKind: SafeSurfaceRepositoryEndpointInterfaceKind;
  readonly dryRun?: SafeSurfaceLocalFakeRuntimeDryRun;
  readonly expectedSurface?: SafeSurfaceName;
  readonly expectedOperation?: SafeSurfaceAdapterOperation;
}

export interface SafeSurfaceRepositoryEndpointInterfaceContract {
  readonly version: "safe_surface_repository_endpoint_interface_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceRepositoryEndpointInterfaceOutcome;
  readonly interfaceKind: SafeSurfaceRepositoryEndpointInterfaceKind;
  readonly expectedRuntime: SafeSurfaceLocalFakeRuntimeKind;
  readonly surface?: SafeSurfaceName;
  readonly operation?: SafeSurfaceAdapterOperation;
  readonly dryRunVerified: boolean;
  readonly interfaceContractReady: boolean;
  readonly payloadAccepted: false;
  readonly payloadReturned: false;
  readonly payloadPersisted: false;
  readonly inMemoryStorageCreated: false;
  readonly repositoryWriteExecuted: false;
  readonly routeHandlerExecuted: false;
  readonly responseBodyCreated: false;
  readonly providerBacked: false;
  readonly databaseQueryPerformed: false;
  readonly externalApiCalled: false;
  readonly storageProviderCalled: false;
  readonly queueJobCreated: false;
  readonly realDataRequired: false;
  readonly reasons: readonly string[];
  readonly requiredActions: readonly string[];
  readonly metadataRedacted: GovernanceSafeMetadata;
}

export function bindProviderFreeSafeSurfaceRepositoryEndpointInterface(
  input: SafeSurfaceRepositoryEndpointInterfaceInput,
): SafeSurfaceRepositoryEndpointInterfaceContract {
  const expectedRuntime = resolveExpectedRuntime(input.interfaceKind);

  if (!input.dryRun) {
    return buildRepositoryEndpointInterfaceContract(input, {
      expectedRuntime,
      allowed: false,
      outcome: "deny_missing_local_fake_runtime_dry_run",
      reasons: ["Repository/endpoint interface binding requires an approved local fake runtime dry run."],
      requiredActions: ["Run the provider-free local fake runtime dry run before interface binding."],
    });
  }

  const invariantActions = findLocalFakeRuntimeInvariantActions(input.dryRun);
  if (invariantActions.length > 0) {
    return buildRepositoryEndpointInterfaceContract(input, {
      expectedRuntime,
      allowed: false,
      outcome: "deny_invalid_local_fake_runtime_dry_run",
      reasons: ["Repository/endpoint interface binding requires an untampered local fake runtime dry run."],
      requiredActions: invariantActions,
    });
  }

  if (!input.dryRun.allowed || input.dryRun.outcome !== "allow_local_fake_runtime_dry_run") {
    return buildRepositoryEndpointInterfaceContract(input, {
      expectedRuntime,
      allowed: false,
      outcome: "deny_local_fake_runtime_dry_run",
      reasons: ["The local fake runtime dry run denied this surface before interface binding."],
      requiredActions: ["Rebuild the local fake runtime dry run from an approved local fake adapter plan."],
    });
  }

  if (input.dryRun.runtime !== expectedRuntime) {
    return buildRepositoryEndpointInterfaceContract(input, {
      expectedRuntime,
      allowed: false,
      outcome: "deny_wrong_interface",
      reasons: ["Repository/endpoint interface kind does not match the approved local fake runtime."],
      requiredActions: ["Use repository interface for repository dry runs or endpoint interface for endpoint dry runs."],
    });
  }

  if (
    input.expectedSurface !== undefined &&
    input.dryRun.surface !== input.expectedSurface
  ) {
    return buildRepositoryEndpointInterfaceContract(input, {
      expectedRuntime,
      allowed: false,
      outcome: "deny_wrong_surface",
      reasons: ["Repository/endpoint interface surface does not match the approved dry run surface."],
      requiredActions: ["Use the surface approved by the local fake runtime dry run."],
    });
  }

  if (
    input.expectedOperation !== undefined &&
    input.dryRun.operation !== input.expectedOperation
  ) {
    return buildRepositoryEndpointInterfaceContract(input, {
      expectedRuntime,
      allowed: false,
      outcome: "deny_wrong_operation",
      reasons: ["Repository/endpoint interface operation does not match the approved dry run operation."],
      requiredActions: ["Use the operation approved by the local fake runtime dry run."],
    });
  }

  return buildRepositoryEndpointInterfaceContract(input, {
    expectedRuntime,
    allowed: true,
    outcome: "allow_provider_free_interface_contract",
    reasons: [],
    requiredActions: [
      "Keep this interface payload-free until repository or endpoint adapters are approved.",
    ],
  });
}

function findLocalFakeRuntimeInvariantActions(
  dryRun: SafeSurfaceLocalFakeRuntimeDryRun,
): readonly string[] {
  const actions: string[] = [];

  if (dryRun.version !== "safe_surface_local_fake_runtime_v1") {
    actions.push("Re-run the local fake runtime with the current contract version.");
  }

  if (dryRun.allowed && dryRun.outcome !== "allow_local_fake_runtime_dry_run") {
    actions.push("Allowed local fake runtime dry runs must use outcome=allow_local_fake_runtime_dry_run.");
  }

  if (dryRun.allowed && (!dryRun.surface || !dryRun.operation)) {
    actions.push("Allowed local fake runtime dry runs require surface and operation.");
  }

  if (dryRun.allowed && dryRun.dryRunExecuted !== true) {
    actions.push("Allowed local fake runtime dry runs must be executed before interface binding.");
  }

  if (
    dryRun.allowed &&
    (!dryRun.metadataRedacted.organizationId || !dryRun.metadataRedacted.correlationId)
  ) {
    actions.push("Allowed local fake runtime dry runs require redacted tenant and correlation metadata.");
  }

  if (
    dryRun.allowed &&
    (!dryRun.dryRunReceipt ||
      dryRun.dryRunReceipt !== buildExpectedDryRunReceipt(dryRun))
  ) {
    actions.push("Allowed local fake runtime dry runs require an enum-only dry-run receipt.");
  }

  if (
    dryRun.payloadAccepted !== false ||
    dryRun.payloadReturned !== false ||
    dryRun.payloadPersisted !== false ||
    dryRun.inMemoryStorageCreated !== false ||
    dryRun.repositoryWriteExecuted !== false ||
    dryRun.routeHandlerExecuted !== false ||
    dryRun.responseBodyCreated !== false
  ) {
    actions.push("Local fake runtime dry runs must not accept, return, persist, store, write, route or create responses.");
  }

  if (
    dryRun.providerBacked !== false ||
    dryRun.databaseQueryPerformed !== false ||
    dryRun.externalApiCalled !== false ||
    dryRun.storageProviderCalled !== false ||
    dryRun.queueJobCreated !== false ||
    dryRun.realDataRequired !== false
  ) {
    actions.push("Local fake runtime dry runs must remain provider-free and real-data-free.");
  }

  return actions;
}

function resolveExpectedRuntime(
  interfaceKind: SafeSurfaceRepositoryEndpointInterfaceKind,
): SafeSurfaceLocalFakeRuntimeKind {
  return interfaceKind === "provider_free_repository_interface"
    ? "local_fake_repository_runtime"
    : "local_fake_endpoint_runtime";
}

function buildRepositoryEndpointInterfaceContract(
  input: SafeSurfaceRepositoryEndpointInterfaceInput,
  contract: Pick<
    SafeSurfaceRepositoryEndpointInterfaceContract,
    | "expectedRuntime"
    | "allowed"
    | "outcome"
    | "reasons"
    | "requiredActions"
  >,
): SafeSurfaceRepositoryEndpointInterfaceContract {
  const surface = input.dryRun?.surface;
  const operation = input.dryRun?.operation;

  return {
    version: "safe_surface_repository_endpoint_interface_v1",
    allowed: contract.allowed,
    outcome: contract.outcome,
    interfaceKind: input.interfaceKind,
    expectedRuntime: contract.expectedRuntime,
    surface,
    operation,
    dryRunVerified: contract.allowed,
    interfaceContractReady: contract.allowed,
    payloadAccepted: false,
    payloadReturned: false,
    payloadPersisted: false,
    inMemoryStorageCreated: false,
    repositoryWriteExecuted: false,
    routeHandlerExecuted: false,
    responseBodyCreated: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    storageProviderCalled: false,
    queueJobCreated: false,
    realDataRequired: false,
    reasons: contract.reasons,
    requiredActions: contract.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: surface ?? "admin_projection",
      action: operation,
      outcome: contract.outcome,
      organizationId: input.dryRun?.metadataRedacted.organizationId,
      correlationId: input.dryRun?.metadataRedacted.correlationId,
      tenantScoped: Boolean(input.dryRun?.metadataRedacted.organizationId),
      redactedByDefault: true,
      rawClinicalContentIncluded: false,
      clinicalContentIncluded: false,
      rawPayloadIncluded: false,
      promptIncluded: false,
      paymentDataIncluded: false,
      secretIncluded: false,
      urlIncluded: false,
      crossTenantDataIncluded: false,
      providerBacked: false,
      databaseQueryPerformed: false,
      externalApiCalled: false,
      realDataRequired: false,
    }),
  };
}

function buildExpectedDryRunReceipt(
  dryRun: SafeSurfaceLocalFakeRuntimeDryRun,
): string | undefined {
  if (!dryRun.surface || !dryRun.operation) {
    return undefined;
  }

  return `safe_surface_local_fake_runtime_v1:${dryRun.runtime}:${dryRun.surface}:${dryRun.operation}:dry_run`;
}
