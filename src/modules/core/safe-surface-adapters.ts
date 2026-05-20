import { createGovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type { GovernanceSafeMetadata } from "./governance-safe-metadata.js";
import type {
  SafeSurfaceContractDecision,
  SafeSurfaceConsumer,
  SafeSurfaceName,
} from "./safe-surface-contract.js";

export const PROVIDER_FREE_SAFE_SURFACE_ADAPTER_BOUNDARY = {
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
  payloadPersisted: false,
  responseBodyCreated: false,
  deterministicOnly: true,
} as const;

export type SafeSurfaceAdapterKind = "fake_repository" | "fake_endpoint";
export type SafeSurfaceAdapterOperation =
  | "append_audit_event"
  | "store_admin_snapshot"
  | "store_safe_projection"
  | "plan_export_manifest"
  | "return_safe_projection"
  | "return_safe_status";

export type SafeSurfaceAdapterOutcome =
  | "allow_repository_contract"
  | "allow_endpoint_contract"
  | "deny_surface_contract"
  | "deny_wrong_consumer"
  | "deny_wrong_operation"
  | "deny_invalid_decision"
  | "deny_missing_safe_surface";

export interface SafeSurfaceAdapterPlanInput {
  readonly adapter: SafeSurfaceAdapterKind;
  readonly operation: SafeSurfaceAdapterOperation;
  readonly decision?: SafeSurfaceContractDecision;
}

export interface SafeSurfaceAdapterPlan {
  readonly version: "safe_surface_adapter_plan_v1";
  readonly allowed: boolean;
  readonly outcome: SafeSurfaceAdapterOutcome;
  readonly adapter: SafeSurfaceAdapterKind;
  readonly operation: SafeSurfaceAdapterOperation;
  readonly expectedConsumer: SafeSurfaceConsumer;
  readonly surface?: SafeSurfaceName;
  readonly surfaceDecisionOutcome?: SafeSurfaceContractDecision["outcome"];
  readonly payloadAccepted: false;
  readonly payloadReturned: false;
  readonly payloadPersisted: false;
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

export function planProviderFreeSafeSurfaceAdapter(
  input: SafeSurfaceAdapterPlanInput,
): SafeSurfaceAdapterPlan {
  const expectedConsumer = resolveExpectedConsumer(input.adapter);
  const operationConsumer = resolveOperationConsumer(input.operation);

  if (operationConsumer !== expectedConsumer) {
    return buildAdapterPlan(input, {
      expectedConsumer,
      allowed: false,
      outcome: "deny_wrong_operation",
      reasons: ["Adapter operation is not valid for the selected adapter boundary."],
      requiredActions: [
        `Use a ${operationConsumer} adapter for operation=${input.operation}.`,
      ],
    });
  }

  if (!input.decision) {
    return buildAdapterPlan(input, {
      expectedConsumer,
      allowed: false,
      outcome: "deny_missing_safe_surface",
      reasons: ["Adapter planning requires a safe surface contract decision."],
      requiredActions: ["Evaluate the payload with evaluateSafeSurfaceContract before adapter planning."],
    });
  }

  const invariantViolations = findDecisionInvariantViolations(input.decision);
  if (invariantViolations.length > 0) {
    return buildAdapterPlan(input, {
      expectedConsumer,
      allowed: false,
      outcome: "deny_invalid_decision",
      reasons: [
        "Adapter planning requires an untampered provider-free safe surface decision.",
      ],
      requiredActions: invariantViolations,
    });
  }

  if (!input.decision.allowed) {
    return buildAdapterPlan(input, {
      expectedConsumer,
      allowed: false,
      outcome: "deny_surface_contract",
      reasons: ["The safe surface contract denied the payload before adapter planning."],
      requiredActions: input.decision.requiredActions,
    });
  }

  if (input.adapter === "fake_repository" && !input.decision.safeForRepository) {
    return buildAdapterPlan(input, {
      expectedConsumer,
      allowed: false,
      outcome: "deny_wrong_consumer",
      reasons: ["Repository adapters require a decision created for the repository consumer."],
      requiredActions: ["Re-evaluate the safe surface with consumer=repository before repository planning."],
    });
  }

  if (input.adapter === "fake_endpoint" && !input.decision.safeForEndpoint) {
    return buildAdapterPlan(input, {
      expectedConsumer,
      allowed: false,
      outcome: "deny_wrong_consumer",
      reasons: ["Endpoint adapters require a decision created for the endpoint consumer."],
      requiredActions: ["Re-evaluate the safe surface with consumer=endpoint before endpoint planning."],
    });
  }

  return buildAdapterPlan(input, {
    expectedConsumer,
    allowed: true,
    outcome:
      input.adapter === "fake_repository"
        ? "allow_repository_contract"
        : "allow_endpoint_contract",
    reasons: [],
    requiredActions: [
      "Keep this as a provider-free plan until a future typed adapter is approved.",
    ],
  });
}

function resolveExpectedConsumer(adapter: SafeSurfaceAdapterKind): SafeSurfaceConsumer {
  return adapter === "fake_repository" ? "repository" : "endpoint";
}

function resolveOperationConsumer(
  operation: SafeSurfaceAdapterOperation,
): SafeSurfaceConsumer {
  if (
    operation === "append_audit_event" ||
    operation === "store_admin_snapshot" ||
    operation === "store_safe_projection"
  ) {
    return "repository";
  }

  return "endpoint";
}

function findDecisionInvariantViolations(
  decision: SafeSurfaceContractDecision,
): readonly string[] {
  const violations: string[] = [];

  if (decision.version !== "safe_surface_contract_v1") {
    violations.push("Re-evaluate the safe surface with the current contract version.");
  }

  if (decision.allowed && !decision.organizationId) {
    violations.push("Allowed adapter plans require server-resolved organization scope.");
  }

  if (decision.allowed && !decision.correlationId) {
    violations.push("Allowed adapter plans require server-generated correlation id.");
  }

  if (decision.payloadReturned !== false || decision.payloadPersisted !== false) {
    violations.push("Safe surface decisions must not return or persist inspected payloads.");
  }

  if (decision.payloadInspected !== true) {
    violations.push("Safe surface decisions must be produced by the evaluator before adapter planning.");
  }

  if (
    decision.providerBacked !== false ||
    decision.databaseQueryPerformed !== false ||
    decision.externalApiCalled !== false ||
    decision.storageProviderCalled !== false ||
    decision.queueJobCreated !== false ||
    decision.realDataRequired !== false
  ) {
    violations.push("Safe surface decisions must remain provider-free and real-data-free.");
  }

  if (decision.rawContentIncluded !== false) {
    violations.push("Safe surface decisions must not include raw clinical or provider content.");
  }

  return violations;
}

function buildAdapterPlan(
  input: SafeSurfaceAdapterPlanInput,
  plan: Pick<
    SafeSurfaceAdapterPlan,
    "allowed" | "outcome" | "expectedConsumer" | "reasons" | "requiredActions"
  >,
): SafeSurfaceAdapterPlan {
  return {
    version: "safe_surface_adapter_plan_v1",
    allowed: plan.allowed,
    outcome: plan.outcome,
    adapter: input.adapter,
    operation: input.operation,
    expectedConsumer: plan.expectedConsumer,
    surface: input.decision?.surface,
    surfaceDecisionOutcome: input.decision?.outcome,
    payloadAccepted: false,
    payloadReturned: false,
    payloadPersisted: false,
    repositoryWriteExecuted: false,
    routeHandlerExecuted: false,
    responseBodyCreated: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    storageProviderCalled: false,
    queueJobCreated: false,
    realDataRequired: false,
    reasons: plan.reasons,
    requiredActions: plan.requiredActions,
    metadataRedacted: createGovernanceSafeMetadata({
      surface: input.decision?.surface ?? "admin_projection",
      action: input.operation,
      outcome: plan.outcome,
      organizationId: input.decision?.organizationId,
      correlationId: input.decision?.correlationId,
      tenantScoped: Boolean(input.decision?.organizationId),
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
