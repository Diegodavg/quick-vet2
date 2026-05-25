import { createHmac, timingSafeEqual } from "node:crypto";

import { createSafeMetadata } from "../core/safe-metadata.js";
import type {
  SafeMetadata,
  SafeMetadataProfile,
} from "../core/safe-metadata.js";

export const DEFAULT_WHATSAPP_GRAPH_API_VERSION = "v23.0";
export const WHATSAPP_TEXT_BODY_MAX_LENGTH = 4_096;

export type OfficialWhatsAppRuntimeStatusKey =
  | "provider"
  | "graphApiVersion"
  | "accessTokenConfigured"
  | "phoneNumberIdConfigured"
  | "businessAccountIdConfigured"
  | "verifyTokenConfigured"
  | "appSecretConfigured"
  | "publicWebhookUrlConfigured"
  | "sendEnabled"
  | "inboundReady"
  | "outboundReady"
  | "productionReady"
  | "pilotAllowedContactListConfigured"
  | "pilotAllowedContactCount"
  | "missingConfigCount";

export type OfficialWhatsAppRuntimeSafeMetadata =
  SafeMetadata<OfficialWhatsAppRuntimeStatusKey>;

export interface OfficialWhatsAppRuntimeConfig {
  readonly provider: "official_cloud_api";
  readonly graphApiVersion: string;
  readonly accessToken?: string;
  readonly phoneNumberId?: string;
  readonly businessAccountId?: string;
  readonly verifyToken?: string;
  readonly appSecret?: string;
  readonly publicWebhookUrl?: string;
  readonly sendEnabled: boolean;
  readonly pilotAllowedContacts: readonly string[];
  readonly safeStatus: OfficialWhatsAppRuntimeSafeStatus;
}

export interface OfficialWhatsAppRuntimeSafeStatus {
  readonly provider: "official_cloud_api";
  readonly graphApiVersion: string;
  readonly accessTokenConfigured: boolean;
  readonly phoneNumberIdConfigured: boolean;
  readonly businessAccountIdConfigured: boolean;
  readonly verifyTokenConfigured: boolean;
  readonly appSecretConfigured: boolean;
  readonly publicWebhookUrlConfigured: boolean;
  readonly sendEnabled: boolean;
  readonly inboundReady: boolean;
  readonly outboundReady: boolean;
  readonly productionReady: boolean;
  readonly pilotAllowedContactListConfigured: boolean;
  readonly pilotAllowedContactCount: number;
  readonly missingConfig: readonly string[];
  readonly metadataRedacted: OfficialWhatsAppRuntimeSafeMetadata;
}

export interface OfficialWhatsAppTextMessageInput {
  readonly to: string;
  readonly body: string;
  readonly previewUrl?: boolean;
}

export interface OfficialWhatsAppTextPayload {
  readonly messaging_product: "whatsapp";
  readonly recipient_type: "individual";
  readonly to: string;
  readonly type: "text";
  readonly text: {
    readonly preview_url: boolean;
    readonly body: string;
  };
}

export interface OfficialWhatsAppPreparedTextRequest {
  readonly url: string;
  readonly method: "POST";
  readonly headers: Readonly<Record<string, string>>;
  readonly body: OfficialWhatsAppTextPayload;
  readonly safeLog: {
    readonly provider: "official_cloud_api";
    readonly graphApiVersion: string;
    readonly tokenConfigured: true;
    readonly phoneNumberIdConfigured: true;
    readonly recipientConfigured: true;
    readonly textCharacterCount: number;
  };
}

export type OfficialWhatsAppSendResult =
  | {
      readonly ok: true;
      readonly provider: "official_cloud_api";
      readonly status: number;
      readonly providerMessageId?: string;
    }
  | {
      readonly ok: false;
      readonly provider: "official_cloud_api";
      readonly status: number;
      readonly error: string;
      readonly message: string;
      readonly retryable: boolean;
    };

export type OfficialWhatsAppPilotContactDecisionReason =
  | "pilot_contact_allowed"
  | "pilot_allow_list_missing"
  | "pilot_contact_missing"
  | "pilot_contact_not_allowed";

export interface OfficialWhatsAppPilotContactAccessDecision {
  readonly allowed: boolean;
  readonly reason: OfficialWhatsAppPilotContactDecisionReason;
  readonly requiredActions: readonly string[];
  readonly safeLog: {
    readonly mode: "allow_list";
    readonly contactPresent: boolean;
    readonly allowedContactCount: number;
    readonly rawContactLogged: false;
  };
}

export type OfficialWhatsAppSignatureDecision =
  | {
      readonly ok: true;
      readonly signaturePresent: true;
      readonly appSecretConfigured: true;
    }
  | {
      readonly ok: false;
      readonly signaturePresent: boolean;
      readonly appSecretConfigured: boolean;
      readonly reason: "missing_app_secret" | "missing_signature" | "invalid_signature";
    };

const WHATSAPP_RUNTIME_SAFE_METADATA_ALLOWED_KEYS = [
  "provider",
  "graphApiVersion",
  "accessTokenConfigured",
  "phoneNumberIdConfigured",
  "businessAccountIdConfigured",
  "verifyTokenConfigured",
  "appSecretConfigured",
  "publicWebhookUrlConfigured",
  "sendEnabled",
  "inboundReady",
  "outboundReady",
  "productionReady",
  "pilotAllowedContactListConfigured",
  "pilotAllowedContactCount",
  "missingConfigCount",
] as const satisfies readonly OfficialWhatsAppRuntimeStatusKey[];

const WHATSAPP_RUNTIME_SAFE_METADATA_PROFILE = {
  profileName: "official_whatsapp_runtime_status",
  allowedKeys: WHATSAPP_RUNTIME_SAFE_METADATA_ALLOWED_KEYS,
  maxStringLength: 80,
} as const satisfies SafeMetadataProfile<OfficialWhatsAppRuntimeStatusKey>;

export function resolveOfficialWhatsAppRuntimeConfig(
  env: Readonly<Record<string, string | undefined>> = process.env,
): OfficialWhatsAppRuntimeConfig {
  const graphApiVersion = normalizeGraphApiVersion(
    readOptionalEnv(env.WHATSAPP_GRAPH_API_VERSION),
  );
  const accessToken = readOptionalEnv(env.WHATSAPP_ACCESS_TOKEN);
  const phoneNumberId = readOptionalEnv(env.WHATSAPP_PHONE_NUMBER_ID);
  const businessAccountId = readOptionalEnv(env.WHATSAPP_BUSINESS_ACCOUNT_ID);
  const verifyToken = readOptionalEnv(env.WHATSAPP_VERIFY_TOKEN);
  const appSecret = readOptionalEnv(env.WHATSAPP_APP_SECRET);
  const publicWebhookUrl = readOptionalEnv(env.WHATSAPP_PUBLIC_WEBHOOK_URL);
  const sendEnabled = env.WHATSAPP_SEND_ENABLED === "true";
  const pilotAllowedContacts = parseAllowedPilotContacts(
    env.WHATSAPP_PILOT_ALLOWED_CONTACTS,
  );
  const missingConfig = buildMissingConfig({
    accessToken,
    appSecret,
    businessAccountId,
    phoneNumberId,
    publicWebhookUrl,
    verifyToken,
  });
  const inboundReady = Boolean(verifyToken);
  const outboundReady = Boolean(accessToken && phoneNumberId);
  const productionReady = Boolean(
    inboundReady && outboundReady && appSecret && publicWebhookUrl,
  );
  const safeStatus = {
    provider: "official_cloud_api",
    graphApiVersion,
    accessTokenConfigured: Boolean(accessToken),
    phoneNumberIdConfigured: Boolean(phoneNumberId),
    businessAccountIdConfigured: Boolean(businessAccountId),
    verifyTokenConfigured: Boolean(verifyToken),
    appSecretConfigured: Boolean(appSecret),
    publicWebhookUrlConfigured: Boolean(publicWebhookUrl),
    sendEnabled,
    inboundReady,
    outboundReady,
    productionReady,
    pilotAllowedContactListConfigured: pilotAllowedContacts.length > 0,
    pilotAllowedContactCount: pilotAllowedContacts.length,
    missingConfig,
    metadataRedacted: createSafeMetadata(
      {
        provider: "official_cloud_api",
        graphApiVersion,
        accessTokenConfigured: Boolean(accessToken),
        phoneNumberIdConfigured: Boolean(phoneNumberId),
        businessAccountIdConfigured: Boolean(businessAccountId),
        verifyTokenConfigured: Boolean(verifyToken),
        appSecretConfigured: Boolean(appSecret),
        publicWebhookUrlConfigured: Boolean(publicWebhookUrl),
        sendEnabled,
        inboundReady,
        outboundReady,
        productionReady,
        pilotAllowedContactListConfigured: pilotAllowedContacts.length > 0,
        pilotAllowedContactCount: pilotAllowedContacts.length,
        missingConfigCount: missingConfig.length,
      },
      WHATSAPP_RUNTIME_SAFE_METADATA_PROFILE,
    ),
  } as const satisfies OfficialWhatsAppRuntimeSafeStatus;

  return {
    provider: "official_cloud_api",
    graphApiVersion,
    accessToken,
    phoneNumberId,
    businessAccountId,
    verifyToken,
    appSecret,
    publicWebhookUrl,
    sendEnabled,
    pilotAllowedContacts,
    safeStatus,
  };
}

export function buildOfficialWhatsAppTextPayload(
  input: OfficialWhatsAppTextMessageInput,
): OfficialWhatsAppTextPayload {
  const to = normalizeRecipient(input.to);
  const body = input.body.trim().slice(0, WHATSAPP_TEXT_BODY_MAX_LENGTH);

  if (!to) {
    throw new Error("recipient_phone_required");
  }

  if (!body) {
    throw new Error("message_body_required");
  }

  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "text",
    text: {
      preview_url: input.previewUrl ?? false,
      body,
    },
  };
}

export function decideOfficialWhatsAppPilotContactAccess(input: {
  readonly contactPhone?: string;
  readonly allowedContacts: string | readonly string[] | undefined;
}): OfficialWhatsAppPilotContactAccessDecision {
  const contact = normalizeRecipient(input.contactPhone ?? "");
  const allowedContacts = parseAllowedPilotContacts(input.allowedContacts);
  const safeLog = {
    mode: "allow_list",
    contactPresent: Boolean(contact),
    allowedContactCount: allowedContacts.length,
    rawContactLogged: false,
  } as const;

  if (allowedContacts.length === 0) {
    return {
      allowed: false,
      reason: "pilot_allow_list_missing",
      requiredActions: [
        "Configure WHATSAPP_PILOT_ALLOWED_CONTACTS in secret environment before pilot auto-replies.",
      ],
      safeLog,
    };
  }

  if (!contact) {
    return {
      allowed: false,
      reason: "pilot_contact_missing",
      requiredActions: ["Process only WhatsApp message events with a sender id."],
      safeLog,
    };
  }

  if (!allowedContacts.includes(contact)) {
    return {
      allowed: false,
      reason: "pilot_contact_not_allowed",
      requiredActions: [
        "Add the professional test contact to WHATSAPP_PILOT_ALLOWED_CONTACTS after authorization.",
      ],
      safeLog,
    };
  }

  return {
    allowed: true,
    reason: "pilot_contact_allowed",
    requiredActions: [],
    safeLog,
  };
}

export function prepareOfficialWhatsAppTextRequest(
  config: OfficialWhatsAppRuntimeConfig,
  input: OfficialWhatsAppTextMessageInput,
): OfficialWhatsAppPreparedTextRequest {
  if (!config.accessToken || !config.phoneNumberId) {
    throw new Error("official_whatsapp_outbound_not_configured");
  }

  const body = buildOfficialWhatsAppTextPayload(input);

  return {
    url: `https://graph.facebook.com/${config.graphApiVersion}/${config.phoneNumberId}/messages`,
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      "Content-Type": "application/json",
    },
    body,
    safeLog: {
      provider: "official_cloud_api",
      graphApiVersion: config.graphApiVersion,
      tokenConfigured: true,
      phoneNumberIdConfigured: true,
      recipientConfigured: true,
      textCharacterCount: body.text.body.length,
    },
  };
}

export async function sendOfficialWhatsAppTextMessage(
  config: OfficialWhatsAppRuntimeConfig,
  input: OfficialWhatsAppTextMessageInput,
): Promise<OfficialWhatsAppSendResult> {
  const request = prepareOfficialWhatsAppTextRequest(config, input);
  const response = await fetch(request.url, {
    method: request.method,
    headers: request.headers,
    body: JSON.stringify(request.body),
  });
  const payload = await response.json().catch(() => undefined);

  if (!response.ok) {
    return {
      ok: false,
      provider: "official_cloud_api",
      status: response.status,
      error: "official_whatsapp_graph_api_failed",
      message: readProviderErrorMessage(payload),
      retryable: response.status >= 500 || response.status === 429,
    };
  }

  return {
    ok: true,
    provider: "official_cloud_api",
    status: response.status,
    providerMessageId: readProviderMessageId(payload),
  };
}

export function verifyOfficialWhatsAppSignature(input: {
  readonly body: string;
  readonly signatureHeader: string | null;
  readonly appSecret?: string;
}): OfficialWhatsAppSignatureDecision {
  if (!input.appSecret) {
    return {
      ok: false,
      signaturePresent: Boolean(input.signatureHeader),
      appSecretConfigured: false,
      reason: "missing_app_secret",
    };
  }

  if (!input.signatureHeader) {
    return {
      ok: false,
      signaturePresent: false,
      appSecretConfigured: true,
      reason: "missing_signature",
    };
  }

  const expectedSignature = `sha256=${createHmac("sha256", input.appSecret)
    .update(input.body, "utf8")
    .digest("hex")}`;

  if (!constantTimeEquals(input.signatureHeader, expectedSignature)) {
    return {
      ok: false,
      signaturePresent: true,
      appSecretConfigured: true,
      reason: "invalid_signature",
    };
  }

  return {
    ok: true,
    signaturePresent: true,
    appSecretConfigured: true,
  };
}

export function normalizeOfficialWhatsAppChallenge(input: {
  readonly mode: string | null;
  readonly verifyToken: string | null;
  readonly challenge: string | null;
  readonly expectedVerifyToken?: string;
}):
  | { readonly ok: true; readonly challenge: string }
  | { readonly ok: false; readonly error: string; readonly status: number } {
  if (!input.expectedVerifyToken) {
    return {
      ok: false,
      error: "whatsapp_verify_token_missing",
      status: 503,
    };
  }

  if (input.mode !== "subscribe" || !input.challenge) {
    return {
      ok: false,
      error: "invalid_whatsapp_challenge_shape",
      status: 400,
    };
  }

  if (!constantTimeEquals(input.verifyToken ?? "", input.expectedVerifyToken)) {
    return {
      ok: false,
      error: "invalid_whatsapp_verify_token",
      status: 403,
    };
  }

  return {
    ok: true,
    challenge: input.challenge,
  };
}

function buildMissingConfig(input: {
  readonly accessToken?: string;
  readonly phoneNumberId?: string;
  readonly businessAccountId?: string;
  readonly verifyToken?: string;
  readonly appSecret?: string;
  readonly publicWebhookUrl?: string;
}): readonly string[] {
  const missingConfig: string[] = [];

  if (!input.accessToken) {
    missingConfig.push("WHATSAPP_ACCESS_TOKEN");
  }

  if (!input.phoneNumberId) {
    missingConfig.push("WHATSAPP_PHONE_NUMBER_ID");
  }

  if (!input.businessAccountId) {
    missingConfig.push("WHATSAPP_BUSINESS_ACCOUNT_ID");
  }

  if (!input.verifyToken) {
    missingConfig.push("WHATSAPP_VERIFY_TOKEN");
  }

  if (!input.appSecret) {
    missingConfig.push("WHATSAPP_APP_SECRET");
  }

  if (!input.publicWebhookUrl) {
    missingConfig.push("WHATSAPP_PUBLIC_WEBHOOK_URL");
  }

  return missingConfig;
}

function normalizeGraphApiVersion(value: string | undefined): string {
  if (!value) {
    return DEFAULT_WHATSAPP_GRAPH_API_VERSION;
  }

  const normalized = value.trim().toLowerCase();

  return normalized.startsWith("v") ? normalized : `v${normalized}`;
}

function normalizeRecipient(value: string): string {
  const digitsOnly = value.replace(/\D/g, "");

  return digitsOnly.length >= 8 && digitsOnly.length <= 15 ? digitsOnly : "";
}

function parseAllowedPilotContacts(
  value: string | readonly string[] | undefined,
): readonly string[] {
  const entries: readonly string[] =
    typeof value === "string" ? value.split(/[\s,;]+/u) : (value ?? []);
  const normalized = entries
    .map((entry) => normalizeRecipient(entry))
    .filter(Boolean);

  return [...new Set(normalized)];
}

function readOptionalEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();

  return trimmed ? trimmed : undefined;
}

function readProviderMessageId(payload: unknown): string | undefined {
  if (!isRecord(payload) || !Array.isArray(payload.messages)) {
    return undefined;
  }

  const firstMessage = payload.messages[0];

  return isRecord(firstMessage) && typeof firstMessage.id === "string"
    ? firstMessage.id
    : undefined;
}

function readProviderErrorMessage(payload: unknown): string {
  if (isRecord(payload) && isRecord(payload.error) && typeof payload.error.message === "string") {
    return payload.error.message.slice(0, 240);
  }

  return "WhatsApp Graph API request failed without a safe provider message.";
}

function constantTimeEquals(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
