import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { SafeSurfaceAdapterOperation } from "./safe-surface-adapters.js";
import type { SafeSurfaceName } from "./safe-surface-contract.js";
import type {
  SafeSurfaceRepositoryEndpointShellContract,
  SafeSurfaceRepositoryEndpointShellKind,
} from "./safe-surface-repository-endpoint-shell.js";

export const PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_METHOD_DESCRIPTOR_BOUNDARY = {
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
} as const;

export type SafeSurfaceRepositoryEndpointMethodDescriptorKind =
  | "provider_free_repository_method_descriptor"
  | "provider_free_endpoint_method_descriptor";

export type SafeSurfaceRepositoryEndpointMethodDescriptorName =
  | "append_audit_event_descriptor"
  | "store_admin_snapshot_descriptor"
  | "store_safe_projection_descriptor"
  | "plan_export_manifest_descriptor"
  | "return_safe_projection_descriptor"
  | "return_safe_status_descriptor";

export type SafeSurfaceRepositoryEndpointMethodDescriptorOutcome =
  | "allow_provider_free_method_descriptor"
  | "deny_missing_shell_contract"
  | "deny_shell_contract"
  | "deny_invalid_shell_contract"
  | "deny_wrong_descriptor"
  | "deny_wrong_surface"
  | "deny_wrong_operation";

export interface SafeSurfaceRepositoryEndpointMethodDescriptorInput {
  readonly descriptor: SafeSurfaceRepositoryEndpointMethodDescriptorKind;
  readonly methodDescriptor: SafeSurfaceRepositoryEndpointMethodDescriptorName;
  readonly shellContract?: SafeSurfaceRepositoryEndpointShellContract;
  readonly expectedSurface?: SafeSurfaceName;
  readonly expectedOperation?: SafeSurfaceAdapterOperation;
}

export interface SafeSurfaceRepositoryEndpointMethodDescriptorContract {
  readonly version: "safe_surface_repository_endpoint_method_descriptor_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceRepositoryEndpointMethodDescriptorOutcome;
  readonly descriptor: SafeSurfaceRepositoryEndpointMethodDescriptorKind;
  readonly methodDescriptor: SafeSurfaceRepositoryEndpointMethodDescriptorName;
  readonly expectedShell: SafeSurfaceRepositoryEndpointShellKind;
  readonly methodOperation: SafeSurfaceAdapterOperation;
  readonly surface?: SafeSurfaceName;
  readonly operation?: SafeSurfaceAdapterOperation;
  readonly shellVerified: boolean;
  readonly methodDescriptorReady: boolean;
  readonly futureMethodsExposed: false;
  readonly repositoryMethodExposed: false;
  readonly endpointMethodExposed: false;
  readonly methodCallable: false;
  readonly handlerBound: false;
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

export function describeProviderFreeSafeSurfaceRepositoryEndpointMethod(
  input: SafeSurfaceRepositoryEndpointMethodDescriptorInput,
): SafeSurfaceRepositoryEndpointMethodDescriptorContract {
  const expectedShell = resolveExpectedShell(input.descriptor);
  const methodOperation = resolveMethodOperation(input.methodDescriptor);
  const methodExpectedShell = resolveExpectedShellForMethod(input.methodDescriptor);

  if (methodExpectedShell !== expectedShell) {
    return buildRepositoryEndpointMethodDescriptor(input, {
      expectedShell,
      methodOperation,
      allowed: false,
      outcome: "deny_wrong_descriptor",
      reasons: ["Method descriptor does not match the selected repository/endpoint descriptor boundary."],
      requiredActions: ["Use repository method descriptors for repository shells or endpoint method descriptors for endpoint shells."],
    });
  }

  if (!input.shellContract) {
    return buildRepositoryEndpointMethodDescriptor(input, {
      expectedShell,
      methodOperation,
      allowed: false,
      outcome: "deny_missing_shell_contract",
      reasons: ["Repository/endpoint method descriptors require an approved provider-free shell contract."],
      requiredActions: ["Bind the provider-free repository/endpoint shell before describing future methods."],
    });
  }

  const invariantActions = findShellInvariantActions(input.shellContract);
  if (invariantActions.length > 0) {
    return buildRepositoryEndpointMethodDescriptor(input, {
      expectedShell,
      methodOperation,
      allowed: false,
      outcome: "deny_invalid_shell_contract",
      reasons: ["Repository/endpoint method descriptors require an untampered shell contract."],
      requiredActions: invariantActions,
    });
  }

  if (!input.shellContract.allowed || input.shellContract.outcome !== "allow_provider_free_shell_contract") {
    return buildRepositoryEndpointMethodDescriptor(input, {
      expectedShell,
      methodOperation,
      allowed: false,
      outcome: "deny_shell_contract",
      reasons: ["The provider-free shell contract denied this surface before method description."],
      requiredActions: ["Rebuild the shell contract from an approved repository/endpoint interface contract."],
    });
  }

  if (input.shellContract.shell !== expectedShell) {
    return buildRepositoryEndpointMethodDescriptor(input, {
      expectedShell,
      methodOperation,
      allowed: false,
      outcome: "deny_wrong_descriptor",
      reasons: ["Repository/endpoint method descriptor kind does not match the approved shell contract."],
      requiredActions: ["Use repository method descriptors for repository shells or endpoint method descriptors for endpoint shells."],
    });
  }

  if (
    input.expectedSurface !== undefined &&
    input.shellContract.surface !== input.expectedSurface
  ) {
    return buildRepositoryEndpointMethodDescriptor(input, {
      expectedShell,
      methodOperation,
      allowed: false,
      outcome: "deny_wrong_surface",
      reasons: ["Repository/endpoint method descriptor surface does not match the approved shell surface."],
      requiredActions: ["Use the surface approved by the provider-free shell contract."],
    });
  }

  if (
    input.expectedOperation !== undefined &&
    input.shellContract.operation !== input.expectedOperation
  ) {
    return buildRepositoryEndpointMethodDescriptor(input, {
      expectedShell,
      methodOperation,
      allowed: false,
      outcome: "deny_wrong_operation",
      reasons: ["Repository/endpoint method descriptor operation does not match the approved shell operation."],
      requiredActions: ["Use the operation approved by the provider-free shell contract."],
    });
  }

  if (input.shellContract.operation !== methodOperation) {
    return buildRepositoryEndpointMethodDescriptor(input, {
      expectedShell,
      methodOperation,
      allowed: false,
      outcome: "deny_wrong_operation",
      reasons: ["Repository/endpoint method descriptor operation does not match the selected method descriptor."],
      requiredActions: ["Select the method descriptor that matches the approved shell operation."],
    });
  }

  return buildRepositoryEndpointMethodDescriptor(input, {
    expectedShell,
    methodOperation,
    allowed: true,
    outcome: "allow_provider_free_method_descriptor",
    reasons: [],
    requiredActions: [
      "Keep this descriptor non-callable until repository or endpoint methods are separately approved.",
    ],
  });
}

function findShellInvariantActions(
  contract: SafeSurfaceRepositoryEndpointShellContract,
): readonly string[] {
  const actions: string[] = [];

  if (contract.version !== "safe_surface_repository_endpoint_shell_v1") {
    actions.push("Rebind the repository/endpoint shell with the current contract version.");
  }

  if (contract.allowed && contract.outcome !== "allow_provider_free_shell_contract") {
    actions.push("Allowed repository/endpoint shells must use outcome=allow_provider_free_shell_contract.");
  }

  if (contract.allowed && (!contract.surface || !contract.operation)) {
    actions.push("Allowed repository/endpoint shells require surface and operation.");
  }

  if (contract.allowed && (!contract.interfaceVerified || !contract.shellContractReady)) {
    actions.push("Allowed repository/endpoint shells require verified interface and ready shell contract.");
  }

  if (
    contract.allowed &&
    (!contract.metadataRedacted.organizationId || !contract.metadataRedacted.correlationId)
  ) {
    actions.push("Allowed repository/endpoint shells require redacted tenant and correlation metadata.");
  }

  if (
    contract.futureMethodsExposed !== false ||
    contract.repositoryMethodExposed !== false ||
    contract.endpointMethodExposed !== false ||
    contract.payloadAccepted !== false ||
    contract.payloadReturned !== false ||
    contract.payloadPersisted !== false ||
    contract.inMemoryStorageCreated !== false ||
    contract.repositoryWriteExecuted !== false ||
    contract.routeHandlerExecuted !== false ||
    contract.responseBodyCreated !== false
  ) {
    actions.push("Repository/endpoint shells must not expose methods, accept, return, persist, store, write, route or create responses.");
  }

  if (
    contract.providerBacked !== false ||
    contract.databaseQueryPerformed !== false ||
    contract.externalApiCalled !== false ||
    contract.storageProviderCalled !== false ||
    contract.queueJobCreated !== false ||
    contract.realDataRequired !== false
  ) {
    actions.push("Repository/endpoint shells must remain provider-free and real-data-free.");
  }

  return actions;
}

function resolveExpectedShell(
  descriptor: SafeSurfaceRepositoryEndpointMethodDescriptorKind,
): SafeSurfaceRepositoryEndpointShellKind {
  return descriptor === "provider_free_repository_method_descriptor"
    ? "provider_free_repository_shell"
    : "provider_free_endpoint_shell";
}

function resolveExpectedShellForMethod(
  methodDescriptor: SafeSurfaceRepositoryEndpointMethodDescriptorName,
): SafeSurfaceRepositoryEndpointShellKind {
  if (
    methodDescriptor === "append_audit_event_descriptor" ||
    methodDescriptor === "store_admin_snapshot_descriptor" ||
    methodDescriptor === "store_safe_projection_descriptor"
  ) {
    return "provider_free_repository_shell";
  }

  return "provider_free_endpoint_shell";
}

function resolveMethodOperation(
  methodDescriptor: SafeSurfaceRepositoryEndpointMethodDescriptorName,
): SafeSurfaceAdapterOperation {
  switch (methodDescriptor) {
    case "append_audit_event_descriptor":
      return "append_audit_event";
    case "store_admin_snapshot_descriptor":
      return "store_admin_snapshot";
    case "store_safe_projection_descriptor":
      return "store_safe_projection";
    case "plan_export_manifest_descriptor":
      return "plan_export_manifest";
    case "return_safe_projection_descriptor":
      return "return_safe_projection";
    case "return_safe_status_descriptor":
      return "return_safe_status";
  }
}

function buildRepositoryEndpointMethodDescriptor(
  input: SafeSurfaceRepositoryEndpointMethodDescriptorInput,
  descriptorContract: Pick<
    SafeSurfaceRepositoryEndpointMethodDescriptorContract,
    | "expectedShell"
    | "methodOperation"
    | "allowed"
    | "outcome"
    | "reasons"
    | "requiredActions"
  >,
): SafeSurfaceRepositoryEndpointMethodDescriptorContract {
  const surface = input.shellContract?.surface;
  const operation = input.shellContract?.operation;

  return {
    version: "safe_surface_repository_endpoint_method_descriptor_v1",
    allowed: descriptorContract.allowed,
    outcome: descriptorContract.outcome,
    descriptor: input.descriptor,
    methodDescriptor: input.methodDescriptor,
    expectedShell: descriptorContract.expectedShell,
    methodOperation: descriptorContract.methodOperation,
    surface,
    operation,
    shellVerified: descriptorContract.allowed,
    methodDescriptorReady: descriptorContract.allowed,
    futureMethodsExposed: false,
    repositoryMethodExposed: false,
    endpointMethodExposed: false,
    methodCallable: false,
    handlerBound: false,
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
    reasons: descriptorContract.reasons,
    requiredActions: descriptorContract.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: surface ?? "admin_projection",
      action: operation,
      outcome: descriptorContract.outcome,
      organizationId: input.shellContract?.metadataRedacted.organizationId,
      correlationId: input.shellContract?.metadataRedacted.correlationId,
      tenantScoped: Boolean(input.shellContract?.metadataRedacted.organizationId),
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
