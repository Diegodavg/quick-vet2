import type { ISODateTimeString } from "./types.js";

export const PROVIDER_FREE_TENANT_HASH_SALT_READINESS_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  secretManagerRequired: false,
  secretReadPerformed: false,
  networkRequired: false,
  realDataRequired: false,
  deterministicOnly: true,
} as const;

export const TENANT_SCOPED_HASH_PRODUCTION_SALT_MIN_LENGTH = 32;

export type TenantScopedHashSaltPurpose =
  | "audit_read_cursor"
  | "whatsapp_reference"
  | "file_reference"
  | "rag_clinical_reference"
  | "billing_reference"
  | "support_ticket_reference";

export type TenantScopedHashRuntimeEnvironment =
  | "development"
  | "test"
  | "staging"
  | "production";

export type TenantScopedHashSaltManagedBy =
  | "provider_free_placeholder"
  | "environment_secret"
  | "secret_manager"
  | "unknown";

export type TenantScopedHashSaltRotationPolicy =
  | "none"
  | "manual_planned"
  | "automated"
  | "unknown";

export type TenantScopedHashSaltReadinessOutcome =
  | "allow_non_production_placeholder"
  | "allow_non_production_production_ready"
  | "allow_production_ready"
  | "deny_missing_purpose"
  | "deny_missing_salt_version"
  | "deny_missing_salt_material"
  | "deny_placeholder_salt"
  | "deny_short_salt_material"
  | "deny_untrusted_secret_manager"
  | "deny_missing_rotation_policy"
  | "deny_rotation_due";

export interface TenantScopedHashSaltReadinessInput {
  readonly purpose?: TenantScopedHashSaltPurpose;
  readonly runtimeEnvironment: TenantScopedHashRuntimeEnvironment;
  readonly saltVersion?: string;
  readonly saltMaterial?: string;
  readonly managedBy?: TenantScopedHashSaltManagedBy;
  readonly rotationPolicy?: TenantScopedHashSaltRotationPolicy;
  readonly lastRotatedAt?: ISODateTimeString;
  readonly nextRotationDueAt?: ISODateTimeString;
  readonly evaluatedAt?: ISODateTimeString;
}

export interface TenantScopedHashSaltReadinessDecision {
  readonly version: "tenant_scoped_hash_salt_readiness_v1";
  readonly allowed: boolean;
  readonly productionReady: boolean;
  readonly outcome: TenantScopedHashSaltReadinessOutcome;
  readonly purpose?: TenantScopedHashSaltPurpose;
  readonly runtimeEnvironment: TenantScopedHashRuntimeEnvironment;
  readonly saltVersion?: string;
  readonly managedBy: TenantScopedHashSaltManagedBy;
  readonly rotationPolicy: TenantScopedHashSaltRotationPolicy;
  readonly placeholderDetected: boolean;
  readonly rotationDue: boolean;
  readonly saltMaterialIncluded: false;
  readonly lastRotatedAt?: ISODateTimeString;
  readonly nextRotationDueAt?: ISODateTimeString;
  readonly reasons: readonly string[];
  readonly requiredActions: readonly string[];
  readonly providerBacked: false;
  readonly databaseQueryPerformed: false;
  readonly externalApiCalled: false;
  readonly secretReadPerformed: false;
  readonly realDataRequired: false;
}

const PLACEHOLDER_MARKERS = [
  "provider_free",
  "provider-free",
  "placeholder",
  "contract",
  "test-only",
  "test_",
  "dummy",
  "fake",
  "not-real",
  "example",
  "change_me",
  "replace_me",
] as const;

const PRODUCTION_SECRET_MANAGERS: readonly TenantScopedHashSaltManagedBy[] = [
  "environment_secret",
  "secret_manager",
] as const;
const PRODUCTION_ROTATION_POLICIES: readonly TenantScopedHashSaltRotationPolicy[] = [
  "manual_planned",
  "automated",
] as const;

export function evaluateTenantScopedHashSaltReadiness(
  input: TenantScopedHashSaltReadinessInput,
): TenantScopedHashSaltReadinessDecision {
  const saltVersion = input.saltVersion?.trim();
  const saltMaterial = input.saltMaterial?.trim();
  const managedBy = input.managedBy ?? "unknown";
  const rotationPolicy = input.rotationPolicy ?? "unknown";
  const placeholderDetected = hasPlaceholderMarker(saltVersion) || hasPlaceholderMarker(saltMaterial);
  const rotationDue = isRotationDue(input.nextRotationDueAt, input.evaluatedAt);

  if (!input.purpose) {
    return buildSaltReadinessDecision(input, {
      allowed: false,
      productionReady: false,
      outcome: "deny_missing_purpose",
      managedBy,
      rotationPolicy,
      placeholderDetected,
      rotationDue,
      reasons: ["Salt readiness failed closed without an explicit tenant-scoped hash purpose."],
      requiredActions: ["Pass a reviewed purpose for the hash surface before resolving salt material."],
    });
  }

  if (!saltVersion) {
    return buildSaltReadinessDecision(input, {
      allowed: false,
      productionReady: false,
      outcome: "deny_missing_salt_version",
      managedBy,
      rotationPolicy,
      placeholderDetected,
      rotationDue,
      reasons: ["Salt readiness failed closed without a salt version."],
      requiredActions: ["Provide a non-secret salt version from trusted server configuration."],
    });
  }

  if (!saltMaterial) {
    return buildSaltReadinessDecision(input, {
      allowed: false,
      productionReady: false,
      outcome: "deny_missing_salt_material",
      managedBy,
      rotationPolicy,
      placeholderDetected,
      rotationDue,
      reasons: ["Salt readiness failed closed without salt material."],
      requiredActions: ["Resolve salt material from a server-side secret source before hashing."],
    });
  }

  const productionIssue = getProductionReadinessIssue({
    saltVersion,
    saltMaterial,
    managedBy,
    rotationPolicy,
    placeholderDetected,
    rotationDue,
  });
  const productionReady = productionIssue === undefined;

  if (input.runtimeEnvironment === "production" && productionIssue) {
    return buildSaltReadinessDecision(input, {
      allowed: false,
      productionReady: false,
      outcome: productionIssue.outcome,
      managedBy,
      rotationPolicy,
      placeholderDetected,
      rotationDue,
      reasons: productionIssue.reasons,
      requiredActions: productionIssue.requiredActions,
    });
  }

  return buildSaltReadinessDecision(input, {
    allowed: true,
    productionReady,
    outcome: productionReady
      ? input.runtimeEnvironment === "production"
        ? "allow_production_ready"
        : "allow_non_production_production_ready"
      : "allow_non_production_placeholder",
    managedBy,
    rotationPolicy,
    placeholderDetected,
    rotationDue,
    reasons: productionReady
      ? []
      : ["Provider-free or incomplete salt controls are allowed only outside production."],
    requiredActions: productionReady
      ? []
      : [
          "Before production, replace placeholder salt material with server-side secret material.",
          "Before production, define manager ownership and rotation policy for this hash purpose.",
        ],
  });
}

function getProductionReadinessIssue(input: {
  readonly saltVersion: string;
  readonly saltMaterial: string;
  readonly managedBy: TenantScopedHashSaltManagedBy;
  readonly rotationPolicy: TenantScopedHashSaltRotationPolicy;
  readonly placeholderDetected: boolean;
  readonly rotationDue: boolean;
}): {
  readonly outcome: Exclude<
    TenantScopedHashSaltReadinessOutcome,
    | "allow_non_production_placeholder"
    | "allow_non_production_production_ready"
    | "allow_production_ready"
    | "deny_missing_purpose"
    | "deny_missing_salt_version"
    | "deny_missing_salt_material"
  >;
  readonly reasons: readonly string[];
  readonly requiredActions: readonly string[];
} | undefined {
  if (input.placeholderDetected) {
    return {
      outcome: "deny_placeholder_salt",
      reasons: ["Production cannot use provider-free, test, placeholder or contract salt material."],
      requiredActions: [
        "Move salt material to an approved server-side secret source before production.",
        "Use a production salt version that does not identify a provider-free or test fixture.",
      ],
    };
  }

  if (input.saltMaterial.length < TENANT_SCOPED_HASH_PRODUCTION_SALT_MIN_LENGTH) {
    return {
      outcome: "deny_short_salt_material",
      reasons: ["Production salt material is below the minimum length for tenant-scoped hashes."],
      requiredActions: ["Use high-entropy salt material with at least 32 characters."],
    };
  }

  if (!PRODUCTION_SECRET_MANAGERS.includes(input.managedBy)) {
    return {
      outcome: "deny_untrusted_secret_manager",
      reasons: ["Production salt material must be owned by an approved server-side secret source."],
      requiredActions: ["Set managedBy to environment_secret or secret_manager after the source is reviewed."],
    };
  }

  if (!PRODUCTION_ROTATION_POLICIES.includes(input.rotationPolicy)) {
    return {
      outcome: "deny_missing_rotation_policy",
      reasons: ["Production salt material must have a planned or automated rotation policy."],
      requiredActions: ["Define rotation ownership, cadence, rollback and hash-version behavior before production."],
    };
  }

  if (input.rotationDue) {
    return {
      outcome: "deny_rotation_due",
      reasons: ["Salt rotation is due or overdue for this tenant-scoped hash purpose."],
      requiredActions: ["Rotate the salt or extend the approved rotation window before enabling production hashing."],
    };
  }

  return undefined;
}

function buildSaltReadinessDecision(
  input: TenantScopedHashSaltReadinessInput,
  decision: Pick<
    TenantScopedHashSaltReadinessDecision,
    | "allowed"
    | "productionReady"
    | "outcome"
    | "managedBy"
    | "rotationPolicy"
    | "placeholderDetected"
    | "rotationDue"
    | "reasons"
    | "requiredActions"
  >,
): TenantScopedHashSaltReadinessDecision {
  const saltVersion = input.saltVersion?.trim();

  return {
    version: "tenant_scoped_hash_salt_readiness_v1",
    allowed: decision.allowed,
    productionReady: decision.productionReady,
    outcome: decision.outcome,
    purpose: input.purpose,
    runtimeEnvironment: input.runtimeEnvironment,
    saltVersion: saltVersion || undefined,
    managedBy: decision.managedBy,
    rotationPolicy: decision.rotationPolicy,
    placeholderDetected: decision.placeholderDetected,
    rotationDue: decision.rotationDue,
    saltMaterialIncluded: false,
    lastRotatedAt: input.lastRotatedAt,
    nextRotationDueAt: input.nextRotationDueAt,
    reasons: decision.reasons,
    requiredActions: decision.requiredActions,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    secretReadPerformed: false,
    realDataRequired: false,
  };
}

function hasPlaceholderMarker(value: string | undefined): boolean {
  if (!value) {
    return false;
  }

  const normalized = value.trim().toLowerCase();

  return PLACEHOLDER_MARKERS.some((marker) => normalized.includes(marker));
}

function isRotationDue(
  nextRotationDueAt: ISODateTimeString | undefined,
  evaluatedAt: ISODateTimeString | undefined,
): boolean {
  if (!nextRotationDueAt) {
    return false;
  }

  const nextRotationTimestamp = Date.parse(nextRotationDueAt);
  const evaluatedTimestamp = evaluatedAt ? Date.parse(evaluatedAt) : Date.now();

  if (Number.isNaN(nextRotationTimestamp) || Number.isNaN(evaluatedTimestamp)) {
    return true;
  }

  return nextRotationTimestamp <= evaluatedTimestamp;
}
