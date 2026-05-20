import { createSafeMetadata } from "../core/safe-metadata.js";
import type {
  SafeMetadata,
  SafeMetadataProfile,
} from "../core/safe-metadata.js";
import {
  buildWhatsAppContractError,
  getWhatsAppProviderProfile,
} from "./provider-adapter.js";
import type {
  WhatsAppContractError,
  WhatsAppHeaders,
  WhatsAppProviderType,
} from "./types.js";

export type WhatsAppWebhookSecurityMode =
  | "contract_only_no_secret"
  | "header_presence_check"
  | "reject_all";

export type WhatsAppWebhookRuntimeEnvironment =
  | "development"
  | "test"
  | "staging"
  | "production";

export type WhatsAppWebhookHttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "UNKNOWN";

export type WhatsAppWebhookSafeMetadataKey =
  | "provider"
  | "method"
  | "accepted"
  | "headerNameCount"
  | "queryKeyCount"
  | "bodySizeBytes";

export type WhatsAppWebhookSafeMetadata = SafeMetadata<WhatsAppWebhookSafeMetadataKey>;

export interface WhatsAppWebhookSafeLogSummary {
  readonly metadataRedacted: WhatsAppWebhookSafeMetadata;
  readonly provider: WhatsAppProviderType;
  readonly method: WhatsAppWebhookHttpMethod;
  readonly accepted: boolean;
  readonly headerNamesPresent: readonly string[];
  readonly queryKeysPresent: readonly string[];
  readonly bodySizeBytes?: number;
}

type WhatsAppWebhookSafeLogBase = Omit<
  WhatsAppWebhookSafeLogSummary,
  "accepted" | "metadataRedacted"
>;

export interface WhatsAppWebhookSecurityInput {
  readonly provider: WhatsAppProviderType;
  readonly method: WhatsAppWebhookHttpMethod;
  readonly headers?: WhatsAppHeaders;
  readonly query?: Readonly<Record<string, string | undefined>>;
  readonly hasBody?: boolean;
  readonly bodySizeBytes?: number;
  readonly mode?: WhatsAppWebhookSecurityMode;
  readonly environment?: WhatsAppWebhookRuntimeEnvironment;
}

export interface WhatsAppWebhookSecurityDecision {
  readonly accepted: boolean;
  readonly provider: WhatsAppProviderType;
  readonly mode: WhatsAppWebhookSecurityMode;
  readonly method: WhatsAppWebhookHttpMethod;
  readonly reason: string;
  readonly recoverable: boolean;
  readonly challenge?: string;
  readonly error?: WhatsAppContractError;
  readonly requiredActions: readonly string[];
  readonly warnings: readonly string[];
  readonly safeLog: WhatsAppWebhookSafeLogSummary;
}

const WHATSAPP_WEBHOOK_SAFE_METADATA_ALLOWED_KEYS = [
  "provider",
  "method",
  "accepted",
  "headerNameCount",
  "queryKeyCount",
  "bodySizeBytes",
] as const satisfies readonly WhatsAppWebhookSafeMetadataKey[];

const WHATSAPP_WEBHOOK_SAFE_METADATA_PROFILE = {
  profileName: "whatsapp_ingestion_safe",
  allowedKeys: WHATSAPP_WEBHOOK_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 120,
} as const satisfies SafeMetadataProfile<WhatsAppWebhookSafeMetadataKey>;

export function createWhatsAppWebhookSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): WhatsAppWebhookSafeMetadata {
  return createSafeMetadata(metadata, WHATSAPP_WEBHOOK_SAFE_METADATA_PROFILE);
}

export function decideWhatsAppWebhookAcceptance(
  input: WhatsAppWebhookSecurityInput,
): WhatsAppWebhookSecurityDecision {
  const mode = input.mode ?? "contract_only_no_secret";
  const headers = normalizeHeaderNames(input.headers);
  const queryKeys = Object.keys(input.query ?? {}).sort();
  const safeLogBase = {
    provider: input.provider,
    method: input.method,
    headerNamesPresent: headers,
    queryKeysPresent: queryKeys,
    bodySizeBytes: input.bodySizeBytes,
  };

  if (mode === "reject_all") {
    return reject({
      input,
      mode,
      reason: "Webhook acceptance is disabled by contract configuration.",
      requiredActions: ["Enable a non-production contract mode before testing webhook ingestion."],
      safeLogBase,
    });
  }

  const profile = getWhatsAppProviderProfile(input.provider);

  if (input.environment === "production" && !profile.productionAllowed) {
    return reject({
      input,
      mode,
      reason: "Provider is not approved for production WhatsApp ingestion.",
      requiredActions: ["Use official_cloud_api or record an ADR before production traffic."],
      safeLogBase,
    });
  }

  if (input.method === "GET") {
    return decideChallenge(input, mode, safeLogBase);
  }

  if (input.method !== "POST") {
    return reject({
      input,
      mode,
      reason: "WhatsApp webhook ingestion only accepts GET challenge checks or POST events.",
      requiredActions: ["Route only supported webhook methods to the WhatsApp ingestion boundary."],
      safeLogBase,
    });
  }

  if (input.hasBody === false || input.bodySizeBytes === 0) {
    return reject({
      input,
      mode,
      reason: "Webhook POST event has no body to normalize.",
      requiredActions: ["Send a provider payload body before calling the normalizer."],
      safeLogBase,
    });
  }

  if (mode === "header_presence_check") {
    const requiredHeader = getRequiredSignatureHeader(input.provider);

    if (requiredHeader && !headers.includes(requiredHeader)) {
      return reject({
        input,
        mode,
        reason: "Required webhook signature header is absent.",
        requiredActions: [
          "Provide only signature-header presence checks in this phase; do not add real secrets yet.",
        ],
        safeLogBase,
      });
    }
  }

  return accept({
    input,
    mode,
    reason: "Webhook POST accepted by contract-only security decision without validating a real secret.",
    requiredActions: [
      "Add real signature or verify-token validation only when provider credentials are approved.",
      "Keep raw payload and header values out of logs.",
    ],
    warnings: [
      "This decision is for local contract building only and is not sufficient for production exposure.",
      ...profile.warnings,
    ],
    safeLogBase,
  });
}

function decideChallenge(
  input: WhatsAppWebhookSecurityInput,
  mode: WhatsAppWebhookSecurityMode,
  safeLogBase: WhatsAppWebhookSafeLogBase,
): WhatsAppWebhookSecurityDecision {
  const challenge = input.query?.["hub.challenge"] ?? input.query?.challenge;
  const hasVerifyToken = Boolean(input.query?.["hub.verify_token"] ?? input.query?.verify_token);

  if (!challenge) {
    return reject({
      input,
      mode,
      reason: "Webhook challenge request did not include a challenge value.",
      requiredActions: ["Provide the provider challenge query before route wiring."],
      safeLogBase,
    });
  }

  return accept({
    input,
    mode,
    reason: "Webhook challenge accepted by shape only; verify-token value was not checked in this phase.",
    challenge,
    requiredActions: [
      "Wire real verify-token comparison only after credentials are approved.",
      "Never log the verify-token query value.",
    ],
    warnings: hasVerifyToken
      ? ["Verify-token presence was observed, but its value was intentionally not validated here."]
      : ["Challenge accepted without verify-token presence because this is a no-secret contract phase."],
    safeLogBase,
  });
}

function accept(input: {
  readonly input: WhatsAppWebhookSecurityInput;
  readonly mode: WhatsAppWebhookSecurityMode;
  readonly reason: string;
  readonly challenge?: string;
  readonly requiredActions: readonly string[];
  readonly warnings: readonly string[];
  readonly safeLogBase: WhatsAppWebhookSafeLogBase;
}): WhatsAppWebhookSecurityDecision {
  return {
    accepted: true,
    provider: input.input.provider,
    mode: input.mode,
    method: input.input.method,
    reason: input.reason,
    recoverable: true,
    challenge: input.challenge,
    requiredActions: input.requiredActions,
    warnings: input.warnings,
    safeLog: buildWhatsAppWebhookSafeLog(input.safeLogBase, true),
  };
}

function reject(input: {
  readonly input: WhatsAppWebhookSecurityInput;
  readonly mode: WhatsAppWebhookSecurityMode;
  readonly reason: string;
  readonly requiredActions: readonly string[];
  readonly safeLogBase: WhatsAppWebhookSafeLogBase;
}): WhatsAppWebhookSecurityDecision {
  return {
    accepted: false,
    provider: input.input.provider,
    mode: input.mode,
    method: input.input.method,
    reason: input.reason,
    recoverable: true,
    error: buildWhatsAppContractError({
      code: "webhook_rejected",
      message: input.reason,
      provider: input.input.provider,
      recoverable: true,
      requiredActions: input.requiredActions,
    }),
    requiredActions: input.requiredActions,
    warnings: [],
    safeLog: buildWhatsAppWebhookSafeLog(input.safeLogBase, false),
  };
}

function buildWhatsAppWebhookSafeLog(
  safeLogBase: WhatsAppWebhookSafeLogBase,
  accepted: boolean,
): WhatsAppWebhookSafeLogSummary {
  return {
    ...safeLogBase,
    accepted,
    metadataRedacted: createWhatsAppWebhookSafeMetadata({
      provider: safeLogBase.provider,
      method: safeLogBase.method,
      accepted,
      headerNameCount: safeLogBase.headerNamesPresent.length,
      queryKeyCount: safeLogBase.queryKeysPresent.length,
      bodySizeBytes: safeLogBase.bodySizeBytes,
    }),
  };
}

function normalizeHeaderNames(headers: WhatsAppHeaders | undefined): readonly string[] {
  return Object.keys(headers ?? {})
    .map((header) => header.toLowerCase())
    .sort();
}

function getRequiredSignatureHeader(provider: WhatsAppProviderType): string | undefined {
  if (provider === "official_cloud_api") {
    return "x-hub-signature-256";
  }

  if (provider === "evolution_cloud_api") {
    return "x-evolution-signature";
  }

  return undefined;
}
