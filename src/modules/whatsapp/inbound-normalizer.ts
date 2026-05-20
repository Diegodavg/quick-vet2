import type { ISODateTimeString } from "../core/types.js";
import { createSafeMetadata } from "../core/safe-metadata.js";
import type { SafeMetadataProfile } from "../core/safe-metadata.js";
import { createTenantScopedFingerprint } from "../core/tenant-scoped-hash.js";
import type { TenantScopedReferenceKind } from "../core/tenant-scoped-hash.js";
import {
  buildWhatsAppContractError,
  buildWhatsAppIdempotencyKey,
  buildWhatsAppIngressGates,
} from "./provider-adapter.js";
import type {
  WhatsAppAuditSafeLogSummary,
  WhatsAppContactSnapshot,
  WhatsAppDeliveryStatus,
  WhatsAppIdempotencyKey,
  WhatsAppInboundEvent,
  WhatsAppInboundEventType,
  WhatsAppIngestionSafeMetadata,
  WhatsAppIngestionSafeMetadataKey,
  WhatsAppMediaContentRef,
  WhatsAppMediaMetadata,
  WhatsAppNormalizationResult,
  WhatsAppProviderWebhookEnvelope,
  WhatsAppStatusUpdate,
  WhatsAppTextContent,
} from "./types.js";

type UnknownRecord = Readonly<Record<string, unknown>>;

interface ExtractedInboundCandidate {
  readonly eventType?: WhatsAppInboundEventType;
  readonly providerEventId?: string;
  readonly providerMessageId?: string;
  readonly occurredAt?: ISODateTimeString;
  readonly actor?: WhatsAppContactSnapshot;
  readonly text?: string;
  readonly media?: WhatsAppMediaMetadata;
  readonly mediaContentRef?: WhatsAppMediaContentRef;
  readonly status?: WhatsAppStatusUpdate;
  readonly warnings: readonly string[];
}

const WHATSAPP_INGESTION_SAFE_METADATA_ALLOWED_KEYS = [
  "provider",
  "eventType",
  "idempotencyKeyPresent",
  "providerEventIdPresent",
  "providerMessageIdPresent",
  "organizationIdPresent",
  "receivedAt",
  "hasText",
  "textCharacterCount",
  "hasMedia",
  "mediaEventType",
  "mediaMimeType",
  "mediaSizeBytes",
  "fileNamePresent",
  "providerMediaIdPresent",
  "sha256Present",
  "status",
  "trialGateState",
  "subscriptionGateState",
  "profileGateState",
  "warningCount",
] as const satisfies readonly WhatsAppIngestionSafeMetadataKey[];

const WHATSAPP_INGESTION_SAFE_METADATA_PROFILE = {
  profileName: "whatsapp_ingestion_safe",
  allowedKeys: WHATSAPP_INGESTION_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 120,
} as const satisfies SafeMetadataProfile<WhatsAppIngestionSafeMetadataKey>;

export const WHATSAPP_REFERENCE_SALT_VERSION = "provider_free_whatsapp_reference_v1";
export const WHATSAPP_REFERENCE_PROVIDER_FREE_SALT =
  "quick-vet-provider-free-whatsapp-reference-contract";

export function createWhatsAppIngestionSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): WhatsAppIngestionSafeMetadata {
  return createSafeMetadata(metadata, WHATSAPP_INGESTION_SAFE_METADATA_PROFILE);
}

export function normalizeWhatsAppInboundEvent(
  envelope: WhatsAppProviderWebhookEnvelope,
): WhatsAppNormalizationResult {
  const candidate = extractCandidate(envelope);
  const providerEventId = firstText(envelope.providerEventId, candidate.providerEventId, candidate.eventType);
  const providerMessageId = firstText(
    envelope.providerMessageId,
    candidate.providerMessageId,
    candidate.status?.targetMessageId,
  );
  const safeLogBase = buildAuditSafeLogSummary({
    envelope,
    eventType: candidate.eventType,
    providerEventId,
    providerMessageId,
    text: candidate.text,
    media: candidate.media,
    status: candidate.status,
    warnings: candidate.warnings,
  });

  if (!candidate.eventType) {
    return {
      ok: false,
      error: buildWhatsAppContractError({
        code: "unsupported_event_type",
        message: "The webhook payload does not map to a supported WhatsApp inbound event type.",
        provider: envelope.provider,
        requiredActions: ["Map the provider payload shape before exposing a real webhook route."],
        safeDetails: { provider: envelope.provider },
      }),
      safeLog: safeLogBase,
    };
  }

  if (!providerEventId || !providerMessageId) {
    return {
      ok: false,
      error: buildWhatsAppContractError({
        code: "missing_required_id",
        message: "WhatsApp ingestion requires provider, event, and message identifiers for idempotency.",
        provider: envelope.provider,
        requiredActions: ["Ensure the provider adapter extracts both event and message identifiers."],
        safeDetails: {
          hasProviderEventId: Boolean(providerEventId),
          hasProviderMessageId: Boolean(providerMessageId),
        },
      }),
      safeLog: safeLogBase,
    };
  }

  const idempotencyKey = buildWhatsAppIdempotencyKey({
    provider: envelope.provider,
    providerEventId,
    providerMessageId,
  });
  const gates = buildWhatsAppIngressGates();
  const content = buildTextContent(candidate.text);
  const auditSafeLog = buildAuditSafeLogSummary({
    envelope,
    eventType: candidate.eventType,
    providerEventId,
    providerMessageId,
    idempotencyKey,
    text: candidate.text,
    media: candidate.media,
    status: candidate.status,
    gateStates: {
      trial: gates.trial.state,
      subscription: gates.subscription.state,
      profile: gates.profile.state,
    },
    warnings: candidate.warnings,
  });
  const event: WhatsAppInboundEvent = {
    idempotencyKey,
    provider: envelope.provider,
    providerEventId,
    providerMessageId,
    eventType: candidate.eventType,
    direction: "inbound",
    receivedAt: envelope.receivedAt,
    occurredAt: candidate.occurredAt,
    organizationId: envelope.organizationId,
    correlationId: envelope.correlationId,
    actor: candidate.actor,
    content,
    media: candidate.media,
    mediaContentRef: candidate.mediaContentRef,
    status: candidate.status,
    gates,
    risk: {
      containsSensitiveClinicalData: candidate.eventType !== "status",
      containsMedia: Boolean(candidate.media),
      rawContentLoggingAllowed: false,
      requiresClinicalSafetyReview: candidate.eventType !== "status",
    },
    auditSafeLog,
  };

  return {
    ok: true,
    event,
    warnings: [
      ...candidate.warnings,
      "Raw WhatsApp content is available only on the normalized event content fields; audit logs must use auditSafeLog.",
      "Trial, subscription, and profile gates are pending contracts and are not resolved by this module.",
    ],
  };
}

export function buildAuditSafeLogSummary(input: {
  readonly envelope: WhatsAppProviderWebhookEnvelope;
  readonly eventType?: WhatsAppInboundEventType;
  readonly providerEventId?: string;
  readonly providerMessageId?: string;
  readonly idempotencyKey?: WhatsAppIdempotencyKey;
  readonly text?: string;
  readonly media?: WhatsAppMediaMetadata;
  readonly status?: WhatsAppStatusUpdate;
  readonly gateStates?: WhatsAppAuditSafeLogSummary["gateStates"];
  readonly warnings?: readonly string[];
}): WhatsAppAuditSafeLogSummary {
  const content = {
    hasText: typeof input.text === "string" && input.text.length > 0,
    textCharacterCount: input.text?.length,
    hasMedia: Boolean(input.media),
    mediaEventType: input.media?.eventType,
    mediaMimeType: input.media?.mimeType,
    mediaSizeBytes: input.media?.sizeBytes,
    fileNamePresent: Boolean(input.media?.fileName),
    providerMediaIdPresent: Boolean(input.media?.providerMediaId),
    sha256Present: Boolean(input.media?.sha256),
    status: input.status?.status,
  } as const;
  const metadataRedacted = createWhatsAppIngestionSafeMetadata({
    provider: input.envelope.provider,
    eventType: input.eventType,
    idempotencyKeyPresent: input.idempotencyKey !== undefined,
    providerEventIdPresent: input.providerEventId !== undefined,
    providerMessageIdPresent: input.providerMessageId !== undefined,
    organizationIdPresent: input.envelope.organizationId !== undefined,
    receivedAt: input.envelope.receivedAt,
    ...content,
    trialGateState: input.gateStates?.trial,
    subscriptionGateState: input.gateStates?.subscription,
    profileGateState: input.gateStates?.profile,
    warningCount: input.warnings?.length ?? 0,
  });

  return {
    metadataRedacted,
    provider: input.envelope.provider,
    eventType: input.eventType,
    idempotencyKeyHash: buildWhatsAppReferenceHash({
      envelope: input.envelope,
      referenceKind: "idempotency",
      rawReference: input.idempotencyKey,
    }),
    providerEventIdHash: buildWhatsAppReferenceHash({
      envelope: input.envelope,
      referenceKind: "provider_event",
      rawReference: input.providerEventId,
    }),
    providerMessageIdHash: buildWhatsAppReferenceHash({
      envelope: input.envelope,
      referenceKind: "provider_message",
      rawReference: input.providerMessageId,
    }),
    organizationId: input.envelope.organizationId,
    receivedAt: input.envelope.receivedAt,
    content,
    gateStates: input.gateStates,
    warnings: input.warnings ?? [],
  };
}

function buildWhatsAppReferenceHash(input: {
  readonly envelope: WhatsAppProviderWebhookEnvelope;
  readonly referenceKind: Extract<
    TenantScopedReferenceKind,
    "idempotency" | "provider_event" | "provider_message"
  >;
  readonly rawReference?: string;
}): string | undefined {
  if (!input.envelope.organizationId || !input.rawReference) {
    return undefined;
  }

  return createTenantScopedFingerprint({
    organizationId: input.envelope.organizationId,
    referenceKind: input.referenceKind,
    value: {
      provider: input.envelope.provider,
      reference: input.rawReference,
    },
    saltVersion: WHATSAPP_REFERENCE_SALT_VERSION,
    saltMaterial: WHATSAPP_REFERENCE_PROVIDER_FREE_SALT,
  }).value;
}

function extractCandidate(envelope: WhatsAppProviderWebhookEnvelope): ExtractedInboundCandidate {
  if (envelope.provider === "official_cloud_api") {
    return extractOfficialCloudApiCandidate(envelope);
  }

  return extractEvolutionCandidate(envelope);
}

function extractOfficialCloudApiCandidate(
  envelope: WhatsAppProviderWebhookEnvelope,
): ExtractedInboundCandidate {
  const root = asRecord(envelope.payload);
  const entry = firstRecordFromArray(readValue(root, "entry"));
  const change = firstRecordFromArray(readValue(entry, "changes"));
  const value = asRecord(readValue(change, "value"));
  const message = firstRecordFromArray(readValue(value, "messages"));
  const status = firstRecordFromArray(readValue(value, "statuses"));
  const contact = firstRecordFromArray(readValue(value, "contacts"));
  const warnings = ["Official Cloud API payload was parsed through the contract normalizer only."];

  if (message) {
    const rawType = readString(message, "type");
    const mediaSource = rawType ? asRecord(readValue(message, rawType)) : undefined;
    const mimeType = readString(mediaSource, "mime_type", "mimetype");
    const fileName = readString(mediaSource, "filename", "file_name");
    const eventType = resolveInboundEventType(rawType, mimeType, fileName, readString(mediaSource, "category"));
    const providerMediaId = readString(mediaSource, "id", "media_id");
    const media = buildMediaMetadata(eventType, mediaSource, providerMediaId, fileName, mimeType);

    return {
      eventType,
      providerEventId: firstText(
        readString(change, "id"),
        joinIdParts(readString(entry, "id"), readString(change, "field"), readString(message, "id")),
      ),
      providerMessageId: readString(message, "id"),
      occurredAt: unixSecondsToIso(readString(message, "timestamp")),
      actor: {
        providerContactId: firstText(readString(message, "from"), readString(contact, "wa_id")),
        displayName: readString(asRecord(readValue(contact, "profile")), "name"),
      },
      text: firstText(
        readString(asRecord(readValue(message, "text")), "body"),
        readString(mediaSource, "caption"),
      ),
      media,
      mediaContentRef: media ? buildMediaContentRef(media, readString(mediaSource, "link")) : undefined,
      warnings,
    };
  }

  if (status) {
    const providerMessageId = readString(status, "id");

    return {
      eventType: "status",
      providerEventId: joinIdParts(readString(entry, "id"), readString(change, "field"), providerMessageId),
      providerMessageId,
      occurredAt: unixSecondsToIso(readString(status, "timestamp")),
      status: {
        status: normalizeDeliveryStatus(readString(status, "status")),
        targetMessageId: providerMessageId ?? "unknown",
        occurredAt: unixSecondsToIso(readString(status, "timestamp")),
        reason: readString(firstRecordFromArray(readValue(status, "errors")), "title", "message"),
      },
      warnings,
    };
  }

  return { warnings };
}

function extractEvolutionCandidate(envelope: WhatsAppProviderWebhookEnvelope): ExtractedInboundCandidate {
  const root = asRecord(envelope.payload);
  const data = asRecord(readValue(root, "data")) ?? root;
  const key = asRecord(readValue(data, "key"));
  const message = asRecord(readValue(data, "message")) ?? asRecord(readValue(data, "messages")) ?? data;
  const rawType = firstText(
    readString(data, "messageType", "message_type", "type"),
    readString(root, "event"),
    inferEvolutionMessageType(message),
  );
  const statusText = firstText(readString(data, "status"), readString(root, "status"));
  const providerMessageId = firstText(
    readString(key, "id"),
    readString(data, "id", "messageId", "message_id"),
    readString(root, "messageId", "message_id"),
  );
  const eventType = isStatusEvent(rawType, statusText)
    ? "status"
    : resolveInboundEventType(
        rawType,
        readString(data, "mimetype", "mimeType"),
        readString(data, "fileName", "filename"),
        readString(data, "category", "documentCategory"),
      );
  const media = buildMediaMetadata(
    eventType,
    data,
    firstText(readString(data, "mediaId", "media_id"), readString(data, "id")),
    readString(data, "fileName", "filename"),
    readString(data, "mimetype", "mimeType"),
  );
  const warnings = [
    envelope.provider === "evolution_baileys_lab"
      ? "Baileys lab payload must remain prototype-only and outside production clinical traffic."
      : "Evolution Cloud API payload is treated as middleware and needs provider-specific hardening later.",
  ];

  return {
    eventType,
    providerEventId: firstText(
      readString(root, "eventId", "event_id"),
      joinIdParts(readString(root, "event"), readString(root, "instance"), providerMessageId),
    ),
    providerMessageId,
    occurredAt: unixSecondsToIso(firstText(readString(data, "messageTimestamp"), readString(data, "timestamp"))),
    actor: {
      providerContactId: firstText(readString(key, "remoteJid"), readString(data, "remoteJid", "sender")),
      displayName: readString(data, "pushName", "senderName"),
    },
    text: extractEvolutionText(message, data),
    media,
    mediaContentRef: media ? buildMediaContentRef(media, readString(data, "url", "mediaUrl")) : undefined,
    status: eventType === "status" && providerMessageId
      ? {
          status: normalizeDeliveryStatus(statusText),
          targetMessageId: providerMessageId,
          occurredAt: unixSecondsToIso(readString(data, "timestamp")),
          reason: readString(data, "reason", "error"),
        }
      : undefined,
    warnings,
  };
}

function buildTextContent(text: string | undefined): WhatsAppTextContent | undefined {
  if (text === undefined || text.length === 0) {
    return undefined;
  }

  return {
    kind: "text",
    text,
    characterCount: text.length,
  };
}

function buildMediaMetadata(
  eventType: WhatsAppInboundEventType | undefined,
  source: UnknownRecord | undefined,
  providerMediaId: string | undefined,
  fileName: string | undefined,
  mimeType: string | undefined,
): WhatsAppMediaMetadata | undefined {
  if (!eventType || eventType === "text" || eventType === "status") {
    return undefined;
  }

  return {
    eventType,
    providerMediaId,
    fileName,
    mimeType,
    sizeBytes: readNumber(source, "fileLength", "sizeBytes", "size", "file_size"),
    sha256: readString(source, "sha256", "fileSha256", "file_sha256"),
    durationMs: readNumber(source, "durationMs", "seconds"),
    pageCount: readNumber(source, "pageCount", "pages"),
  };
}

function buildMediaContentRef(
  media: WhatsAppMediaMetadata,
  externalUrl: string | undefined,
): WhatsAppMediaContentRef {
  if (media.providerMediaId) {
    return {
      kind: "provider_media_id",
      providerMediaId: media.providerMediaId,
    };
  }

  if (externalUrl) {
    return {
      kind: "external_url",
      externalUrl,
    };
  }

  return { kind: "deferred" };
}

function resolveInboundEventType(
  rawType: string | undefined,
  mimeType?: string,
  fileName?: string,
  category?: string,
): WhatsAppInboundEventType | undefined {
  const values = [rawType, mimeType, fileName, category]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.toLowerCase());
  const combined = values.join(" ");

  if (!combined) {
    return undefined;
  }

  if (combined.includes("status")) {
    return "status";
  }

  if (combined.includes("audio") || combined.includes("ptt")) {
    return "audio";
  }

  if (combined.includes("image")) {
    return "image";
  }

  if (combined.includes("exam")) {
    return "exam";
  }

  if (combined.includes("report") || combined.includes("laudo")) {
    return "report";
  }

  if (combined.includes("pdf") || combined.endsWith(".pdf")) {
    return "pdf";
  }

  if (combined.includes("document")) {
    return "document";
  }

  if (combined.includes("text") || combined.includes("conversation") || combined.includes("extended")) {
    return "text";
  }

  return undefined;
}

function normalizeDeliveryStatus(value: string | undefined): WhatsAppDeliveryStatus {
  const normalized = value?.toLowerCase();

  if (
    normalized === "queued" ||
    normalized === "sent" ||
    normalized === "delivered" ||
    normalized === "read" ||
    normalized === "failed" ||
    normalized === "deleted"
  ) {
    return normalized;
  }

  return "unknown";
}

function extractEvolutionText(
  message: UnknownRecord | undefined,
  data: UnknownRecord | undefined,
): string | undefined {
  return firstText(
    readString(message, "conversation"),
    readString(asRecord(readValue(message, "extendedTextMessage")), "text"),
    readString(asRecord(readValue(message, "imageMessage")), "caption"),
    readString(asRecord(readValue(message, "documentMessage")), "caption"),
    readString(asRecord(readValue(message, "audioMessage")), "caption"),
    readString(data, "text", "body", "caption"),
  );
}

function inferEvolutionMessageType(message: UnknownRecord | undefined): string | undefined {
  if (!message) {
    return undefined;
  }

  return Object.keys(message).find((key) => key.endsWith("Message") || key === "conversation");
}

function isStatusEvent(rawType: string | undefined, statusText: string | undefined): boolean {
  return Boolean(rawType?.toLowerCase().includes("status") || statusText);
}

function asRecord(value: unknown): UnknownRecord | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }

  return value as UnknownRecord;
}

function readValue(record: UnknownRecord | undefined, key: string): unknown {
  return record?.[key];
}

function readString(record: UnknownRecord | undefined, ...keys: readonly string[]): string | undefined {
  if (!record) {
    return undefined;
  }

  for (const key of keys) {
    const value = record[key];

    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }

  return undefined;
}

function readNumber(record: UnknownRecord | undefined, ...keys: readonly string[]): number | undefined {
  if (!record) {
    return undefined;
  }

  for (const key of keys) {
    const value = record[key];

    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string" && value.trim().length > 0) {
      const parsed = Number(value);

      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return undefined;
}

function firstRecordFromArray(value: unknown): UnknownRecord | undefined {
  if (!Array.isArray(value)) {
    return asRecord(value);
  }

  return asRecord(value[0]);
}

function firstText(...values: readonly (string | undefined)[]): string | undefined {
  return values.find((value) => typeof value === "string" && value.trim().length > 0);
}

function joinIdParts(...parts: readonly (string | undefined)[]): string | undefined {
  const normalized = parts.filter((part): part is string => Boolean(part));

  return normalized.length > 0 ? normalized.join(":") : undefined;
}

function unixSecondsToIso(value: string | undefined): ISODateTimeString | undefined {
  if (!value) {
    return undefined;
  }

  const numeric = Number(value);

  if (!Number.isFinite(numeric)) {
    return undefined;
  }

  const milliseconds = numeric > 10_000_000_000 ? numeric : numeric * 1_000;

  return new Date(milliseconds).toISOString() as ISODateTimeString;
}
