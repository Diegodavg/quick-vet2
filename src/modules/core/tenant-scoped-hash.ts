import { createHmac } from "node:crypto";

import type { OrganizationId } from "./types.js";

export const PROVIDER_FREE_TENANT_SCOPED_HASH_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  networkRequired: false,
  realDataRequired: false,
  deterministicOnly: true,
} as const;

export type TenantScopedReferenceKind =
  | "actor"
  | "audit_cursor"
  | "audit_read_context"
  | "audit_read_filter"
  | "audit_read_order"
  | "audit_read_projection"
  | "document"
  | "evidence"
  | "file"
  | "idempotency"
  | "manifest"
  | "provider_event"
  | "provider_message"
  | "request"
  | "source"
  | "storage_object"
  | "support_ticket";

export interface TenantScopedReferenceHashInput {
  readonly organizationId: OrganizationId;
  readonly referenceKind?: TenantScopedReferenceKind;
  readonly rawReference?: string;
  readonly saltVersion?: string;
  readonly saltMaterial?: string;
}

export interface TenantScopedReferenceHash {
  readonly version: "tenant_scoped_hash_v1";
  readonly referenceKind: TenantScopedReferenceKind;
  readonly organizationId: OrganizationId;
  readonly saltVersion: string;
  readonly value: string;
  readonly rawReferenceIncluded: false;
  readonly saltMaterialIncluded: false;
  readonly providerBacked: false;
  readonly databaseQueryPerformed: false;
  readonly externalApiCalled: false;
  readonly realDataRequired: false;
}

export type TenantScopedReferenceHashOutcome =
  | "allow"
  | "deny_missing_tenant"
  | "deny_missing_reference_kind"
  | "deny_missing_salt"
  | "deny_empty_reference"
  | "deny_unsafe_reference";

export type TenantScopedReferenceHashDecision =
  | {
      readonly allowed: true;
      readonly outcome: "allow";
      readonly hash: TenantScopedReferenceHash;
      readonly reasons: readonly string[];
      readonly requiredActions: readonly string[];
    }
  | {
      readonly allowed: false;
      readonly outcome: Exclude<TenantScopedReferenceHashOutcome, "allow">;
      readonly reasons: readonly string[];
      readonly requiredActions: readonly string[];
    };

export function createTenantScopedReferenceHash(
  input: TenantScopedReferenceHashInput,
): TenantScopedReferenceHash {
  const decision = evaluateTenantScopedReferenceHash(input);

  if (!decision.allowed) {
    throw new Error(`Cannot create tenant-scoped reference hash: ${decision.outcome}`);
  }

  return decision.hash;
}

export function evaluateTenantScopedReferenceHash(
  input: TenantScopedReferenceHashInput,
): TenantScopedReferenceHashDecision {
  const rawReference = input.rawReference?.trim();
  const saltVersion = input.saltVersion?.trim();
  const saltMaterial = input.saltMaterial?.trim();

  if (!input.organizationId) {
    return denyTenantScopedHash("deny_missing_tenant", [
      "Resolve a trusted tenant before creating a tenant-scoped reference hash.",
    ]);
  }

  if (!input.referenceKind) {
    return denyTenantScopedHash("deny_missing_reference_kind", [
      "Provide an explicit reference kind before hashing a reference.",
    ]);
  }

  if (!saltVersion || !saltMaterial) {
    return denyTenantScopedHash("deny_missing_salt", [
      "Provide salt version and salt material from trusted server configuration.",
    ]);
  }

  if (!rawReference) {
    return denyTenantScopedHash("deny_empty_reference", [
      "Provide a non-empty technical reference id.",
    ]);
  }

  if (isUnsafeRawReference(rawReference)) {
    return denyTenantScopedHash("deny_unsafe_reference", [
      "Hash only technical references; never hash raw clinical text, provider payloads, URLs, tokens or file contents.",
    ]);
  }

  return {
    allowed: true,
    outcome: "allow",
    hash: buildTenantScopedReferenceHash({
      organizationId: input.organizationId,
      referenceKind: input.referenceKind,
      rawReference,
      saltVersion,
      saltMaterial,
    }),
    reasons: [],
    requiredActions: [],
  };
}

export function createTenantScopedFingerprint(input: {
  readonly organizationId: OrganizationId;
  readonly referenceKind: TenantScopedReferenceKind;
  readonly value: unknown;
  readonly saltVersion: string;
  readonly saltMaterial: string;
}): TenantScopedReferenceHash {
  return buildTenantScopedReferenceHash({
    organizationId: input.organizationId,
    referenceKind: input.referenceKind,
    rawReference: stableStringify(input.value),
    saltVersion: input.saltVersion,
    saltMaterial: input.saltMaterial,
  });
}

function denyTenantScopedHash(
  outcome: Exclude<TenantScopedReferenceHashOutcome, "allow">,
  requiredActions: readonly string[],
): TenantScopedReferenceHashDecision {
  return {
    allowed: false,
    outcome,
    reasons: ["Tenant-scoped reference hash failed closed before digest creation."],
    requiredActions,
  };
}

function buildTenantScopedReferenceHash(input: {
  readonly organizationId: OrganizationId;
  readonly referenceKind: TenantScopedReferenceKind;
  readonly rawReference: string;
  readonly saltVersion: string;
  readonly saltMaterial: string;
}): TenantScopedReferenceHash {
  const canonical = stableStringify({
    organizationId: input.organizationId,
    referenceKind: input.referenceKind,
    rawReference: input.rawReference,
    saltVersion: input.saltVersion,
  });
  const digest = createHmac("sha256", input.saltMaterial)
    .update(canonical)
    .digest("base64url")
    .slice(0, 43);

  return {
    version: "tenant_scoped_hash_v1",
    referenceKind: input.referenceKind,
    organizationId: input.organizationId,
    saltVersion: input.saltVersion,
    value: `qvhash_v1_${input.referenceKind}_${digest}`,
    rawReferenceIncluded: false,
    saltMaterialIncluded: false,
    providerBacked: false,
    databaseQueryPerformed: false,
    externalApiCalled: false,
    realDataRequired: false,
  };
}

function isUnsafeRawReference(value: string): boolean {
  const normalized = value.trim().toLowerCase();

  if (
    normalized.startsWith("http://") ||
    normalized.startsWith("https://") ||
    normalized.includes("://") ||
    normalized.includes("bearer ") ||
    normalized.includes("-----begin ") ||
    normalized.startsWith("sk-") ||
    normalized.startsWith("{") ||
    normalized.startsWith("[") ||
    normalized.includes("\n") ||
    normalized.includes("payload") ||
    normalized.includes("clinical") ||
    normalized.includes("prontuario") ||
    normalized.includes("anamnese")
  ) {
    return true;
  }

  const words = normalized.split(/\s+/).filter(Boolean);
  const looksLikeLongBase64 = /^[a-z0-9+/=_-]+$/i.test(value) && value.length > 120;

  return words.length > 3 || looksLikeLongBase64 || value.length > 256;
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(sortForStableStringify(value));
}

function sortForStableStringify(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortForStableStringify);
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([, entry]) => entry !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, sortForStableStringify(entry)]),
  );
}
