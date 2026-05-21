import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { SafeSurfaceAdapterOperation } from "./safe-surface-adapters.js";
import type { SafeSurfaceName } from "./safe-surface-contract.js";
import type {
  SafeSurfaceLocalFakeAdapterKind,
  SafeSurfaceLocalFakeAdapterPlan,
} from "./safe-surface-local-fake-adapter.js";

export const PROVIDER_FREE_SAFE_SURFACE_LOCAL_FAKE_RUNTIME_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  routeHandlerRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  storageRequired: false,
  queueRequired: false,
  networkRequired: false,
  realDataRequired: false,
  localFakeRuntimeAvailable: true,
  inMemoryStorageCreated: false,
  payloadAccepted: false,
  payloadReturned: false,
  payloadPersisted: false,
  repositoryWriteExecuted: false,
  routeHandlerExecuted: false,
  responseBodyCreated: false,
  deterministicOnly: true,
} as const;

export type SafeSurfaceLocalFakeRuntimeKind =
  | "local_fake_repository_runtime"
  | "local_fake_endpoint_runtime";

export type SafeSurfaceLocalFakeRuntimeOutcome =
  | "allow_local_fake_runtime_dry_run"
  | "deny_missing_local_fake_adapter_plan"
  | "deny_local_fake_adapter_plan"
  | "deny_invalid_local_fake_adapter_plan"
  | "deny_wrong_runtime"
  | "deny_wrong_surface"
  | "deny_wrong_operation";

export interface SafeSurfaceLocalFakeRuntimeInput {
  readonly runtime: SafeSurfaceLocalFakeRuntimeKind;
  readonly adapterPlan?: SafeSurfaceLocalFakeAdapterPlan;
  readonly expectedSurface?: SafeSurfaceName;
  readonly expectedOperation?: SafeSurfaceAdapterOperation;
}

export interface SafeSurfaceLocalFakeRuntimeDryRun {
  readonly version: "safe_surface_local_fake_runtime_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceLocalFakeRuntimeOutcome;
  readonly runtime: SafeSurfaceLocalFakeRuntimeKind;
  readonly expectedAdapter: SafeSurfaceLocalFakeAdapterKind;
  readonly surface?: SafeSurfaceName;
  readonly operation?: SafeSurfaceAdapterOperation;
  readonly dryRunExecuted: boolean;
  readonly dryRunReceipt?: string;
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

export function runProviderFreeLocalSafeSurfaceFakeRuntime(
  input: SafeSurfaceLocalFakeRuntimeInput,
): SafeSurfaceLocalFakeRuntimeDryRun {
  const expectedAdapter = resolveExpectedAdapter(input.runtime);

  if (!input.adapterPlan) {
    return buildLocalFakeRuntimeDryRun(input, {
      expectedAdapter,
      allowed: false,
      outcome: "deny_missing_local_fake_adapter_plan",
      reasons: ["Local fake runtime requires an approved local fake adapter plan."],
      requiredActions: ["Plan a local fake adapter before running a provider-free dry run."],
    });
  }

  const invariantActions = findLocalFakeAdapterInvariantActions(input.adapterPlan);
  if (invariantActions.length > 0) {
    return buildLocalFakeRuntimeDryRun(input, {
      expectedAdapter,
      allowed: false,
      outcome: "deny_invalid_local_fake_adapter_plan",
      reasons: ["Local fake runtime requires an untampered local fake adapter plan."],
      requiredActions: invariantActions,
    });
  }

  if (!input.adapterPlan.allowed || input.adapterPlan.outcome !== "allow_local_fake_adapter_plan") {
    return buildLocalFakeRuntimeDryRun(input, {
      expectedAdapter,
      allowed: false,
      outcome: "deny_local_fake_adapter_plan",
      reasons: ["The local fake adapter plan denied this surface before dry-run execution."],
      requiredActions: ["Rebuild the local fake adapter plan from an approved in-memory port plan."],
    });
  }

  if (input.adapterPlan.adapter !== expectedAdapter) {
    return buildLocalFakeRuntimeDryRun(input, {
      expectedAdapter,
      allowed: false,
      outcome: "deny_wrong_runtime",
      reasons: ["Local fake runtime kind does not match the approved adapter plan."],
      requiredActions: ["Use repository runtime for repository adapter plans or endpoint runtime for endpoint adapter plans."],
    });
  }

  if (
    input.expectedSurface !== undefined &&
    input.adapterPlan.surface !== input.expectedSurface
  ) {
    return buildLocalFakeRuntimeDryRun(input, {
      expectedAdapter,
      allowed: false,
      outcome: "deny_wrong_surface",
      reasons: ["Local fake runtime surface does not match the approved adapter plan surface."],
      requiredActions: ["Use the surface approved by the local fake adapter plan."],
    });
  }

  if (
    input.expectedOperation !== undefined &&
    input.adapterPlan.operation !== input.expectedOperation
  ) {
    return buildLocalFakeRuntimeDryRun(input, {
      expectedAdapter,
      allowed: false,
      outcome: "deny_wrong_operation",
      reasons: ["Local fake runtime operation does not match the approved adapter plan operation."],
      requiredActions: ["Use the operation approved by the local fake adapter plan."],
    });
  }

  return buildLocalFakeRuntimeDryRun(input, {
    expectedAdapter,
    allowed: true,
    outcome: "allow_local_fake_runtime_dry_run",
    reasons: [],
    requiredActions: [
      "Keep this dry run payload-free until repository or endpoint runtime contracts are approved.",
    ],
  });
}

function findLocalFakeAdapterInvariantActions(
  plan: SafeSurfaceLocalFakeAdapterPlan,
): readonly string[] {
  const actions: string[] = [];

  if (plan.version !== "safe_surface_local_fake_adapter_plan_v1") {
    actions.push("Re-plan the local fake adapter with the current contract version.");
  }

  if (plan.allowed && plan.outcome !== "allow_local_fake_adapter_plan") {
    actions.push("Allowed local fake adapter plans must use outcome=allow_local_fake_adapter_plan.");
  }

  if (plan.allowed && (!plan.surface || !plan.operation)) {
    actions.push("Allowed local fake adapter plans require surface and operation.");
  }

  if (
    plan.allowed &&
    (!plan.metadataRedacted.organizationId || !plan.metadataRedacted.correlationId)
  ) {
    actions.push("Allowed local fake adapter plans require redacted tenant and correlation metadata.");
  }

  if (
    plan.payloadAccepted !== false ||
    plan.payloadReturned !== false ||
    plan.payloadPersisted !== false ||
    plan.localFakeRuntimeCreated !== false ||
    plan.inMemoryStorageCreated !== false ||
    plan.repositoryWriteExecuted !== false ||
    plan.routeHandlerExecuted !== false ||
    plan.responseBodyCreated !== false
  ) {
    actions.push("Local fake adapter plans must not accept, return, persist, create runtime, store, write, route or create responses.");
  }

  if (
    plan.providerBacked !== false ||
    plan.databaseQueryPerformed !== false ||
    plan.externalApiCalled !== false ||
    plan.storageProviderCalled !== false ||
    plan.queueJobCreated !== false ||
    plan.realDataRequired !== false
  ) {
    actions.push("Local fake adapter plans must remain provider-free and real-data-free.");
  }

  return actions;
}

function resolveExpectedAdapter(
  runtime: SafeSurfaceLocalFakeRuntimeKind,
): SafeSurfaceLocalFakeAdapterKind {
  return runtime === "local_fake_repository_runtime"
    ? "local_fake_repository"
    : "local_fake_endpoint";
}

function buildLocalFakeRuntimeDryRun(
  input: SafeSurfaceLocalFakeRuntimeInput,
  dryRun: Pick<
    SafeSurfaceLocalFakeRuntimeDryRun,
    | "expectedAdapter"
    | "allowed"
    | "outcome"
    | "reasons"
    | "requiredActions"
  >,
): SafeSurfaceLocalFakeRuntimeDryRun {
  const surface = input.adapterPlan?.surface;
  const operation = input.adapterPlan?.operation;

  return {
    version: "safe_surface_local_fake_runtime_v1",
    allowed: dryRun.allowed,
    outcome: dryRun.outcome,
    runtime: input.runtime,
    expectedAdapter: dryRun.expectedAdapter,
    surface,
    operation,
    dryRunExecuted: dryRun.allowed,
    dryRunReceipt: dryRun.allowed && surface && operation
      ? buildDryRunReceipt(input.runtime, surface, operation)
      : undefined,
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
    reasons: dryRun.reasons,
    requiredActions: dryRun.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: surface ?? "admin_projection",
      action: operation,
      outcome: dryRun.outcome,
      organizationId: input.adapterPlan?.metadataRedacted.organizationId,
      correlationId: input.adapterPlan?.metadataRedacted.correlationId,
      tenantScoped: Boolean(input.adapterPlan?.metadataRedacted.organizationId),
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

function buildDryRunReceipt(
  runtime: SafeSurfaceLocalFakeRuntimeKind,
  surface: SafeSurfaceName,
  operation: SafeSurfaceAdapterOperation,
): string {
  return `safe_surface_local_fake_runtime_v1:${runtime}:${surface}:${operation}:dry_run`;
}
