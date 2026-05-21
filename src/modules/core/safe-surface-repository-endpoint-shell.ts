import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { SafeSurfaceAdapterOperation } from "./safe-surface-adapters.js";
import type { SafeSurfaceName } from "./safe-surface-contract.js";
import type {
  SafeSurfaceRepositoryEndpointInterfaceContract,
  SafeSurfaceRepositoryEndpointInterfaceKind,
} from "./safe-surface-repository-endpoint-interface.js";

export const PROVIDER_FREE_SAFE_SURFACE_REPOSITORY_ENDPOINT_SHELL_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  routeHandlerRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  storageRequired: false,
  queueRequired: false,
  networkRequired: false,
  realDataRequired: false,
  providerFreeShellAvailable: true,
  futureMethodsExposed: false,
  repositoryMethodExposed: false,
  endpointMethodExposed: false,
  inMemoryStorageCreated: false,
  payloadAccepted: false,
  payloadReturned: false,
  payloadPersisted: false,
  repositoryWriteExecuted: false,
  routeHandlerExecuted: false,
  responseBodyCreated: false,
  deterministicOnly: true,
} as const;

export type SafeSurfaceRepositoryEndpointShellKind =
  | "provider_free_repository_shell"
  | "provider_free_endpoint_shell";

export type SafeSurfaceRepositoryEndpointShellOutcome =
  | "allow_provider_free_shell_contract"
  | "deny_missing_interface_contract"
  | "deny_interface_contract"
  | "deny_invalid_interface_contract"
  | "deny_wrong_shell"
  | "deny_wrong_surface"
  | "deny_wrong_operation";

export interface SafeSurfaceRepositoryEndpointShellInput {
  readonly shell: SafeSurfaceRepositoryEndpointShellKind;
  readonly interfaceContract?: SafeSurfaceRepositoryEndpointInterfaceContract;
  readonly expectedSurface?: SafeSurfaceName;
  readonly expectedOperation?: SafeSurfaceAdapterOperation;
}

export interface SafeSurfaceRepositoryEndpointShellContract {
  readonly version: "safe_surface_repository_endpoint_shell_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceRepositoryEndpointShellOutcome;
  readonly shell: SafeSurfaceRepositoryEndpointShellKind;
  readonly expectedInterface: SafeSurfaceRepositoryEndpointInterfaceKind;
  readonly surface?: SafeSurfaceName;
  readonly operation?: SafeSurfaceAdapterOperation;
  readonly interfaceVerified: boolean;
  readonly shellContractReady: boolean;
  readonly futureMethodsExposed: false;
  readonly repositoryMethodExposed: false;
  readonly endpointMethodExposed: false;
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

export function bindProviderFreeSafeSurfaceRepositoryEndpointShell(
  input: SafeSurfaceRepositoryEndpointShellInput,
): SafeSurfaceRepositoryEndpointShellContract {
  const expectedInterface = resolveExpectedInterface(input.shell);

  if (!input.interfaceContract) {
    return buildRepositoryEndpointShellContract(input, {
      expectedInterface,
      allowed: false,
      outcome: "deny_missing_interface_contract",
      reasons: ["Repository/endpoint shell binding requires an approved provider-free interface contract."],
      requiredActions: ["Bind the provider-free repository/endpoint interface before shell binding."],
    });
  }

  const invariantActions = findInterfaceInvariantActions(input.interfaceContract);
  if (invariantActions.length > 0) {
    return buildRepositoryEndpointShellContract(input, {
      expectedInterface,
      allowed: false,
      outcome: "deny_invalid_interface_contract",
      reasons: ["Repository/endpoint shell binding requires an untampered interface contract."],
      requiredActions: invariantActions,
    });
  }

  if (
    !input.interfaceContract.allowed ||
    input.interfaceContract.outcome !== "allow_provider_free_interface_contract"
  ) {
    return buildRepositoryEndpointShellContract(input, {
      expectedInterface,
      allowed: false,
      outcome: "deny_interface_contract",
      reasons: ["The provider-free interface contract denied this surface before shell binding."],
      requiredActions: ["Rebuild the interface contract from an approved local fake runtime dry run."],
    });
  }

  if (input.interfaceContract.interfaceKind !== expectedInterface) {
    return buildRepositoryEndpointShellContract(input, {
      expectedInterface,
      allowed: false,
      outcome: "deny_wrong_shell",
      reasons: ["Repository/endpoint shell kind does not match the approved interface contract."],
      requiredActions: ["Use repository shell for repository interfaces or endpoint shell for endpoint interfaces."],
    });
  }

  if (
    input.expectedSurface !== undefined &&
    input.interfaceContract.surface !== input.expectedSurface
  ) {
    return buildRepositoryEndpointShellContract(input, {
      expectedInterface,
      allowed: false,
      outcome: "deny_wrong_surface",
      reasons: ["Repository/endpoint shell surface does not match the approved interface surface."],
      requiredActions: ["Use the surface approved by the provider-free interface contract."],
    });
  }

  if (
    input.expectedOperation !== undefined &&
    input.interfaceContract.operation !== input.expectedOperation
  ) {
    return buildRepositoryEndpointShellContract(input, {
      expectedInterface,
      allowed: false,
      outcome: "deny_wrong_operation",
      reasons: ["Repository/endpoint shell operation does not match the approved interface operation."],
      requiredActions: ["Use the operation approved by the provider-free interface contract."],
    });
  }

  return buildRepositoryEndpointShellContract(input, {
    expectedInterface,
    allowed: true,
    outcome: "allow_provider_free_shell_contract",
    reasons: [],
    requiredActions: [
      "Keep this shell method-free until repository or endpoint adapters are approved.",
    ],
  });
}

function findInterfaceInvariantActions(
  contract: SafeSurfaceRepositoryEndpointInterfaceContract,
): readonly string[] {
  const actions: string[] = [];

  if (contract.version !== "safe_surface_repository_endpoint_interface_v1") {
    actions.push("Rebind the repository/endpoint interface with the current contract version.");
  }

  if (contract.allowed && contract.outcome !== "allow_provider_free_interface_contract") {
    actions.push("Allowed repository/endpoint interfaces must use outcome=allow_provider_free_interface_contract.");
  }

  if (contract.allowed && (!contract.surface || !contract.operation)) {
    actions.push("Allowed repository/endpoint interfaces require surface and operation.");
  }

  if (contract.allowed && (!contract.dryRunVerified || !contract.interfaceContractReady)) {
    actions.push("Allowed repository/endpoint interfaces require verified dry run and ready interface contract.");
  }

  if (
    contract.allowed &&
    (!contract.metadataRedacted.organizationId || !contract.metadataRedacted.correlationId)
  ) {
    actions.push("Allowed repository/endpoint interfaces require redacted tenant and correlation metadata.");
  }

  if (
    contract.payloadAccepted !== false ||
    contract.payloadReturned !== false ||
    contract.payloadPersisted !== false ||
    contract.inMemoryStorageCreated !== false ||
    contract.repositoryWriteExecuted !== false ||
    contract.routeHandlerExecuted !== false ||
    contract.responseBodyCreated !== false
  ) {
    actions.push("Repository/endpoint interfaces must not accept, return, persist, store, write, route or create responses.");
  }

  if (
    contract.providerBacked !== false ||
    contract.databaseQueryPerformed !== false ||
    contract.externalApiCalled !== false ||
    contract.storageProviderCalled !== false ||
    contract.queueJobCreated !== false ||
    contract.realDataRequired !== false
  ) {
    actions.push("Repository/endpoint interfaces must remain provider-free and real-data-free.");
  }

  return actions;
}

function resolveExpectedInterface(
  shell: SafeSurfaceRepositoryEndpointShellKind,
): SafeSurfaceRepositoryEndpointInterfaceKind {
  return shell === "provider_free_repository_shell"
    ? "provider_free_repository_interface"
    : "provider_free_endpoint_interface";
}

function buildRepositoryEndpointShellContract(
  input: SafeSurfaceRepositoryEndpointShellInput,
  shellContract: Pick<
    SafeSurfaceRepositoryEndpointShellContract,
    | "expectedInterface"
    | "allowed"
    | "outcome"
    | "reasons"
    | "requiredActions"
  >,
): SafeSurfaceRepositoryEndpointShellContract {
  const surface = input.interfaceContract?.surface;
  const operation = input.interfaceContract?.operation;

  return {
    version: "safe_surface_repository_endpoint_shell_v1",
    allowed: shellContract.allowed,
    outcome: shellContract.outcome,
    shell: input.shell,
    expectedInterface: shellContract.expectedInterface,
    surface,
    operation,
    interfaceVerified: shellContract.allowed,
    shellContractReady: shellContract.allowed,
    futureMethodsExposed: false,
    repositoryMethodExposed: false,
    endpointMethodExposed: false,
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
    reasons: shellContract.reasons,
    requiredActions: shellContract.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: surface ?? "admin_projection",
      action: operation,
      outcome: shellContract.outcome,
      organizationId: input.interfaceContract?.metadataRedacted.organizationId,
      correlationId: input.interfaceContract?.metadataRedacted.correlationId,
      tenantScoped: Boolean(input.interfaceContract?.metadataRedacted.organizationId),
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
