export const PROVIDER_FREE_SAFE_METADATA_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  networkRequired: false,
  realDataRequired: false,
  deterministicOnly: true,
} as const;

export const DEFAULT_SAFE_METADATA_MAX_STRING_LENGTH = 120;
export const SAFE_METADATA_LONG_STRING_REDACTION = "[redacted:value_too_long]";
export const SAFE_METADATA_UNSAFE_STRING_REDACTION = "[redacted:unsafe_string]";

export const SAFE_METADATA_FORBIDDEN_KEY_MARKERS = [
  "authorization",
  "bearer",
  "card",
  "clinical",
  "cookie",
  "credential",
  "crmv",
  "document",
  "email",
  "endpoint",
  "exam",
  "file",
  "header",
  "href",
  "image",
  "jwt",
  "laudo",
  "link",
  "message",
  "otp",
  "password",
  "payload",
  "payer",
  "payment",
  "pdf",
  "phone",
  "prompt",
  "provider",
  "raw",
  "secret",
  "signedurl",
  "storageurl",
  "tenantname",
  "token",
  "trace",
  "url",
  "uri",
  "webhook",
  "whatsapp",
] as const;

export type SafeMetadataValue = string | number | boolean | null;
export type SafeMetadata<TAllowedKey extends string = string> = Readonly<
  Partial<Record<TAllowedKey, SafeMetadataValue>>
>;

export interface SafeMetadataProfile<TAllowedKey extends string = string> {
  readonly profileName: string;
  readonly allowedKeys: readonly TAllowedKey[];
  readonly additionalForbiddenKeyMarkers?: readonly string[];
  readonly maxStringLength?: number;
  readonly longStringRedaction?: string;
}

export interface SafeMetadataRedactionResult<TAllowedKey extends string = string> {
  readonly metadataRedacted: SafeMetadata<TAllowedKey>;
  readonly allowedKeys: readonly TAllowedKey[];
  readonly droppedKeys: readonly string[];
  readonly forbiddenKeys: readonly string[];
  readonly redactedKeys: readonly TAllowedKey[];
}

export type NormalizedSafeMetadataValue =
  | {
      readonly accepted: true;
      readonly value: SafeMetadataValue;
      readonly redacted: boolean;
    }
  | {
      readonly accepted: false;
      readonly redacted: false;
    };

export function redactSafeMetadata<TAllowedKey extends string>(
  metadata: Readonly<Record<string, unknown>> | undefined,
  profile: SafeMetadataProfile<TAllowedKey>,
): SafeMetadataRedactionResult<TAllowedKey> {
  const metadataRedacted: Partial<Record<TAllowedKey, SafeMetadataValue>> = {};
  const allowedKeys: TAllowedKey[] = [];
  const droppedKeys: string[] = [];
  const forbiddenKeys: string[] = [];
  const redactedKeys: TAllowedKey[] = [];

  for (const [key, value] of Object.entries(metadata ?? {})) {
    if (isForbiddenSafeMetadataKey(key, profile)) {
      forbiddenKeys.push(key);
      continue;
    }

    if (!isSafeMetadataAllowedKey(key, profile)) {
      droppedKeys.push(key);
      continue;
    }

    const normalized = normalizeSafeMetadataValue(value, profile);
    if (!normalized.accepted) {
      droppedKeys.push(key);
      continue;
    }

    metadataRedacted[key] = normalized.value;
    allowedKeys.push(key);

    if (normalized.redacted) {
      redactedKeys.push(key);
    }
  }

  return {
    metadataRedacted,
    allowedKeys: uniqueStrings(allowedKeys),
    droppedKeys: uniqueStrings(droppedKeys),
    forbiddenKeys: uniqueStrings(forbiddenKeys),
    redactedKeys: uniqueStrings(redactedKeys),
  };
}

export function createSafeMetadata<TAllowedKey extends string>(
  metadata: Readonly<Record<string, unknown>> | undefined,
  profile: SafeMetadataProfile<TAllowedKey>,
): SafeMetadata<TAllowedKey> {
  return redactSafeMetadata(metadata, profile).metadataRedacted;
}

export function mergeSafeMetadata<TAllowedKey extends string>(
  profile: SafeMetadataProfile<TAllowedKey>,
  ...entries: readonly (Readonly<Record<string, unknown>> | undefined)[]
): SafeMetadata<TAllowedKey> {
  const merged: Partial<Record<TAllowedKey, SafeMetadataValue>> = {};

  for (const entry of entries) {
    if (!entry) {
      continue;
    }

    const redacted = redactSafeMetadata(entry, profile).metadataRedacted;

    for (const [key, value] of Object.entries(redacted)) {
      merged[key as TAllowedKey] = value as SafeMetadataValue;
    }
  }

  return merged;
}

export function isSafeMetadataAllowedKey<TAllowedKey extends string>(
  key: string,
  profile: SafeMetadataProfile<TAllowedKey>,
): key is TAllowedKey {
  return (profile.allowedKeys as readonly string[]).includes(key);
}

export function isForbiddenSafeMetadataKey<TAllowedKey extends string>(
  key: string,
  profile: SafeMetadataProfile<TAllowedKey>,
): boolean {
  if (isSafeMetadataAllowedKey(key, profile)) {
    return false;
  }

  const normalizedKey = normalizeMetadataKey(key);

  return getForbiddenKeyMarkers(profile).some((marker) => normalizedKey.includes(marker));
}

export function normalizeSafeMetadataValue<TAllowedKey extends string>(
  value: unknown,
  profile: SafeMetadataProfile<TAllowedKey>,
): NormalizedSafeMetadataValue {
  if (value === null || typeof value === "boolean") {
    return { accepted: true, value, redacted: false };
  }

  if (typeof value === "number") {
    return Number.isFinite(value)
      ? { accepted: true, value, redacted: false }
      : { accepted: false, redacted: false };
  }

  if (typeof value !== "string") {
    return { accepted: false, redacted: false };
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return { accepted: false, redacted: false };
  }

  if (isUnsafeSafeMetadataStringValue(trimmed)) {
    return {
      accepted: true,
      value: SAFE_METADATA_UNSAFE_STRING_REDACTION,
      redacted: true,
    };
  }

  if (trimmed.length > getMaxStringLength(profile)) {
    return {
      accepted: true,
      value: profile.longStringRedaction ?? SAFE_METADATA_LONG_STRING_REDACTION,
      redacted: true,
    };
  }

  return { accepted: true, value: trimmed, redacted: false };
}

function getForbiddenKeyMarkers<TAllowedKey extends string>(
  profile: SafeMetadataProfile<TAllowedKey>,
): readonly string[] {
  return [
    ...SAFE_METADATA_FORBIDDEN_KEY_MARKERS,
    ...(profile.additionalForbiddenKeyMarkers ?? []),
  ].map(normalizeMetadataKey);
}

function getMaxStringLength<TAllowedKey extends string>(
  profile: SafeMetadataProfile<TAllowedKey>,
): number {
  const maxStringLength = profile.maxStringLength ?? DEFAULT_SAFE_METADATA_MAX_STRING_LENGTH;

  return Number.isFinite(maxStringLength) && maxStringLength > 0
    ? Math.floor(maxStringLength)
    : DEFAULT_SAFE_METADATA_MAX_STRING_LENGTH;
}

function normalizeMetadataKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function isUnsafeSafeMetadataStringValue(value: string): boolean {
  const normalizedValue = value.trim().toLowerCase();

  return (
    normalizedValue.startsWith("http://") ||
    normalizedValue.startsWith("https://") ||
    normalizedValue.includes("://") ||
    normalizedValue.includes("bearer ") ||
    normalizedValue.includes("-----begin ") ||
    normalizedValue.startsWith("sk-") ||
    normalizedValue.includes("x-signature")
  );
}

function uniqueStrings<T extends string>(values: readonly T[]): readonly T[] {
  return Array.from(new Set(values));
}
