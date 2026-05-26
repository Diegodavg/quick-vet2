export const WHATSAPP_AI_REPLY_RUNTIME_VERSION =
  "whatsapp_ai_reply_runtime_v1";

export type WhatsAppAiReplyMode = "disabled" | "deterministic" | "openai";

export interface WhatsAppAiReplyRuntimeConfig {
  readonly mode: WhatsAppAiReplyMode;
  readonly openAiApiKey?: string;
  readonly openAiModel?: string;
  readonly openAiCostApproved: boolean;
  readonly safeStatus: WhatsAppAiReplyRuntimeSafeStatus;
}

export interface WhatsAppAiReplyRuntimeSafeStatus {
  readonly version: typeof WHATSAPP_AI_REPLY_RUNTIME_VERSION;
  readonly mode: WhatsAppAiReplyMode;
  readonly deterministicReplyReady: boolean;
  readonly openAiKeyConfigured: boolean;
  readonly openAiModelConfigured: boolean;
  readonly openAiCostApproved: boolean;
  readonly openAiReplyReady: boolean;
  readonly selectedModel: string;
  readonly realAiCostGate: "blocked_until_explicit_approval" | "approved";
  readonly rawKeyExposed: false;
  readonly providerCallPerformed: false;
  readonly missingConfig: readonly string[];
  readonly requiredActions: readonly string[];
}

const DEFAULT_MODE: WhatsAppAiReplyMode = "deterministic";
const DEFAULT_OPENAI_MODEL = "gpt-4.1-mini";

export function resolveWhatsAppAiReplyRuntimeConfig(
  env: Readonly<Record<string, string | undefined>> = process.env,
): WhatsAppAiReplyRuntimeConfig {
  const mode = normalizeMode(env.WHATSAPP_AI_REPLY_MODE);
  const openAiApiKey = readEnv(env.OPENAI_API_KEY);
  const openAiModel = readEnv(env.OPENAI_MODEL) ?? DEFAULT_OPENAI_MODEL;
  const openAiCostApproved = env.WHATSAPP_AI_COST_APPROVED === "true";
  const openAiReplyReady =
    mode === "openai" && Boolean(openAiApiKey) && openAiCostApproved;
  const missingConfig = buildMissingConfig({
    mode,
    openAiApiKey,
    openAiCostApproved,
  });

  return {
    mode,
    openAiApiKey,
    openAiModel,
    openAiCostApproved,
    safeStatus: {
      version: WHATSAPP_AI_REPLY_RUNTIME_VERSION,
      mode,
      deterministicReplyReady: mode === "deterministic",
      openAiKeyConfigured: Boolean(openAiApiKey),
      openAiModelConfigured: Boolean(openAiModel),
      openAiCostApproved,
      openAiReplyReady,
      selectedModel: openAiModel,
      realAiCostGate: openAiCostApproved
        ? "approved"
        : "blocked_until_explicit_approval",
      rawKeyExposed: false,
      providerCallPerformed: false,
      missingConfig,
      requiredActions: buildRequiredActions({
        mode,
        openAiApiKey,
        openAiCostApproved,
      }),
    },
  };
}

function normalizeMode(value: string | undefined): WhatsAppAiReplyMode {
  const normalized = value?.trim().toLowerCase();

  if (
    normalized === "disabled" ||
    normalized === "deterministic" ||
    normalized === "openai"
  ) {
    return normalized;
  }

  return DEFAULT_MODE;
}

function buildMissingConfig(input: {
  readonly mode: WhatsAppAiReplyMode;
  readonly openAiApiKey?: string;
  readonly openAiCostApproved: boolean;
}): readonly string[] {
  if (input.mode !== "openai") {
    return [];
  }

  const missing: string[] = [];

  if (!input.openAiApiKey) {
    missing.push("OPENAI_API_KEY");
  }

  if (!input.openAiCostApproved) {
    missing.push("WHATSAPP_AI_COST_APPROVED");
  }

  return missing;
}

function buildRequiredActions(input: {
  readonly mode: WhatsAppAiReplyMode;
  readonly openAiApiKey?: string;
  readonly openAiCostApproved: boolean;
}): readonly string[] {
  if (input.mode === "disabled") {
    return ["Switch WHATSAPP_AI_REPLY_MODE to deterministic or openai before expecting AI replies."];
  }

  if (input.mode === "deterministic") {
    return [
      "Deterministic safety reply is active; keep OpenAI disabled until cost approval.",
    ];
  }

  const actions: string[] = [];

  if (!input.openAiApiKey) {
    actions.push("Configure OPENAI_API_KEY only in the server runtime environment.");
  }

  if (!input.openAiCostApproved) {
    actions.push("Set WHATSAPP_AI_COST_APPROVED=true only after explicit cost approval.");
  }

  return actions;
}

function readEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();

  return trimmed ? trimmed : undefined;
}
