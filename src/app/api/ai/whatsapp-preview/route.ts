import { NextResponse, type NextRequest } from "next/server";

import {
  enforceRateLimit,
  readLimitedJsonBody,
  requireDemoEndpointAccess,
} from "../../_security";

type ProfileType = "veterinarian" | "student" | "attendant";
type BillingState = "active_trial" | "active_subscription" | "trial_expired" | "payment_required";
type MediaKind = "text" | "audio" | "image" | "pdf" | "exam";

type PreviewRequest = {
  readonly text?: unknown;
  readonly profileType?: unknown;
  readonly billingState?: unknown;
  readonly mediaKind?: unknown;
};

const DEFAULT_MODEL = "gpt-4.1-mini";
const MAX_INPUT_CHARS = 2_000;
const MAX_OUTPUT_TOKENS = 520;
const MAX_REQUEST_BYTES = 8_192;

export async function GET(request: NextRequest) {
  const demoAccess = requireDemoEndpointAccess(request);

  if (!demoAccess.allowed) {
    return demoAccess.response;
  }

  const rateLimit = enforceRateLimit({
    request,
    bucket: "ai-whatsapp-preview-status",
    limit: 60,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  return NextResponse.json({
    configured: Boolean(process.env.OPENAI_API_KEY),
    model: process.env.OPENAI_MODEL ?? DEFAULT_MODEL,
    provider: "openai",
  });
}

export async function POST(request: NextRequest) {
  const demoAccess = requireDemoEndpointAccess(request);

  if (!demoAccess.allowed) {
    return demoAccess.response;
  }

  const rateLimit = enforceRateLimit({
    request,
    bucket: "ai-whatsapp-preview-generate",
    limit: 12,
    windowMs: 60_000,
  });

  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        error: "openai_api_key_missing",
        message: "OPENAI_API_KEY is not configured on the server.",
      },
      { status: 503 },
    );
  }

  const body = await readLimitedJsonBody(request, MAX_REQUEST_BYTES);

  if (!body.ok) {
    return body.response;
  }

  const parsed = normalizePreviewRequest(body.value);

  if (!parsed.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error,
      },
      { status: 400 },
    );
  }

  const gate = evaluatePreModelGate(parsed.value);

  if (gate.blocked) {
    return NextResponse.json({
      ok: true,
      provider: "deterministic_safety_gate",
      model: null,
      assistantMessage: gate.assistantMessage,
      reason: gate.reason,
      costControl: {
        openAiCalled: false,
        why: gate.reason,
      },
    });
  }

  const model = process.env.OPENAI_MODEL ?? DEFAULT_MODEL;
  const startedAt = Date.now();
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      instructions: buildInstructions(parsed.value.profileType),
      input: buildPrompt(parsed.value),
      max_output_tokens: MAX_OUTPUT_TOKENS,
      store: false,
    }),
  });

  const data = await response.json().catch(() => undefined);

  if (!response.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: "openai_request_failed",
        status: response.status,
        message: readOpenAiError(data),
      },
      { status: 502 },
    );
  }

  const rawText = extractResponseText(data);
  const assistantMessage = hardenClinicalOutput(rawText, parsed.value.profileType);

  return NextResponse.json({
    ok: true,
    provider: "openai",
    model,
    assistantMessage,
    usage: summarizeUsage(data),
    latencyMs: Date.now() - startedAt,
    costControl: {
      openAiCalled: true,
      trigger: "user_clicked_generate_with_openai",
    },
  });
}

function normalizePreviewRequest(value: unknown):
  | { readonly ok: true; readonly value: Required<PreviewRequest> & {
      readonly text: string;
      readonly profileType: ProfileType;
      readonly billingState: BillingState;
      readonly mediaKind: MediaKind;
    } }
  | { readonly ok: false; readonly error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: "invalid_json_body" };
  }

  const rawText = typeof value.text === "string" ? value.text.trim() : "";

  if (!rawText) {
    return { ok: false, error: "text_required" };
  }

  return {
    ok: true,
    value: {
      text: rawText.slice(0, MAX_INPUT_CHARS),
      profileType: normalizeProfileType(value.profileType),
      billingState: normalizeBillingState(value.billingState),
      mediaKind: normalizeMediaKind(value.mediaKind),
    },
  };
}

function evaluatePreModelGate(input: {
  readonly text: string;
  readonly billingState: BillingState;
}): { readonly blocked: false } | {
  readonly blocked: true;
  readonly reason: string;
  readonly assistantMessage: string;
} {
  const normalized = normalizeText(input.text);
  const emergency = [
    "falta de ar",
    "lingua roxa",
    "convuls",
    "sangramento intenso",
    "atropel",
    "veneno",
    "intoxic",
    "inconsciente",
    "dor intensa",
    "torcao gastrica",
    "nao consegue urinar",
    "choque",
    "muito prostrado",
  ].some((term) => normalized.includes(term));

  if (emergency) {
    return {
      blocked: true,
      reason: "emergency_safety_gate",
      assistantMessage: [
        "ALERTA DE URGENCIA: ha sinal critico na mensagem.",
        "Encaminhe o animal imediatamente para atendimento veterinario presencial.",
        "Nao atrasar o atendimento para conversar com a IA.",
        "Esta resposta nao fecha diagnostico e nao prescreve medicamentos.",
      ].join("\n"),
    };
  }

  if (input.billingState === "trial_expired" || input.billingState === "payment_required") {
    return {
      blocked: true,
      reason: "billing_gate",
      assistantMessage: [
        "Acesso clinico bloqueado pelo estado de trial/assinatura.",
        "O historico e a tela de assinatura devem continuar disponiveis.",
        "Se houver emergencia, o encaminhamento presencial imediato continua liberado.",
      ].join("\n"),
    };
  }

  return { blocked: false };
}

function buildInstructions(profileType: ProfileType): string {
  return [
    "Voce e o QuickVet Pro, assistente de primeiro atendimento veterinario em portugues do Brasil.",
    "Quem fala com voce e a equipe da clinica, como atendente ou medico veterinario, consultando apoio interno.",
    "O tutor final nao esta falando diretamente com voce; responda para a equipe conduzir o encaminhamento.",
    "Responda como apoio a triagem e raciocinio clinico, nunca como substituto de consulta presencial.",
    "Nao emita diagnostico definitivo. Nao prescreva autonomamente. Nao forneca dose como conduta independente.",
    "Encaminhe imediatamente para atendimento presencial se perceber risco grave.",
    "Se faltarem dados, faca perguntas objetivas: especie, idade, peso, sexo, inicio, evolucao, sinais graves, medicacoes e comorbidades.",
    "Nao invente fonte, artigo, guideline ou dado de RAG. Diga que nao houve consulta a base cientifica externa nesta chamada.",
    profileType === "attendant"
      ? "Perfil atendente: limitar a triagem operacional, coleta de dados e encaminhamento ao veterinario."
      : "",
    profileType === "student"
      ? "Perfil estudante: responder em modo educacional e reforcar supervisao profissional."
      : "",
    profileType === "veterinarian"
      ? "Perfil veterinario: pode apoiar raciocinio clinico cauteloso, mas sem prescricao autonoma ou certeza diagnostica."
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildPrompt(input: {
  readonly text: string;
  readonly profileType: ProfileType;
  readonly billingState: BillingState;
  readonly mediaKind: MediaKind;
}): string {
  return [
    `Perfil: ${input.profileType}`,
    `Estado de acesso: ${input.billingState}`,
    `Tipo de mensagem: ${input.mediaKind}`,
    "Mensagem recebida pelo WhatsApp:",
    input.text,
    "",
    "Gere uma resposta curta, segura, vendavel como demonstracao do produto, com:",
    "1. classificacao operacional do risco;",
    "2. orientacao inicial segura;",
    "3. perguntas complementares se faltarem dados;",
    "4. limite clinico explicito;",
    "5. origem: inferencia do modelo, sem RAG externo nesta chamada.",
  ].join("\n");
}

function hardenClinicalOutput(rawText: string, profileType: ProfileType): string {
  const text = rawText.trim() || "Nao consegui gerar resposta agora. Encaminhe casos graves presencialmente.";
  const suffix = [
    "",
    "Limites: apoio de triagem; nao substitui consulta presencial; nao fecha diagnostico definitivo; nao prescreve de forma autonoma.",
    "Fonte nesta chamada: inferencia do modelo OpenAI, sem RAG cientifico externo.",
    profileType === "attendant"
      ? "Perfil atendente: manter encaminhamento ao veterinario para decisao clinica."
      : "",
    profileType === "student" ? "Perfil estudante: usar apenas com supervisao profissional." : "",
  ]
    .filter(Boolean)
    .join("\n");

  return `${text}\n${suffix}`;
}

function extractResponseText(data: unknown): string {
  if (isRecord(data) && typeof data.output_text === "string") {
    return data.output_text;
  }

  if (!isRecord(data) || !Array.isArray(data.output)) {
    return "";
  }

  return data.output
    .flatMap((item) => (isRecord(item) && Array.isArray(item.content) ? item.content : []))
    .map((content) => {
      if (!isRecord(content)) {
        return "";
      }

      return typeof content.text === "string" ? content.text : "";
    })
    .filter(Boolean)
    .join("\n");
}

function summarizeUsage(data: unknown) {
  if (!isRecord(data) || !isRecord(data.usage)) {
    return null;
  }

  return {
    inputTokens: readNumber(data.usage.input_tokens),
    outputTokens: readNumber(data.usage.output_tokens),
    totalTokens: readNumber(data.usage.total_tokens),
  };
}

function readOpenAiError(data: unknown): string {
  if (!isRecord(data) || !isRecord(data.error) || typeof data.error.message !== "string") {
    return "OpenAI request failed without a safe error message.";
  }

  return data.error.message.slice(0, 240);
}

function normalizeProfileType(value: unknown): ProfileType {
  if (value === "student" || value === "attendant" || value === "veterinarian") {
    return value;
  }

  return "veterinarian";
}

function normalizeBillingState(value: unknown): BillingState {
  if (
    value === "active_subscription" ||
    value === "trial_expired" ||
    value === "payment_required" ||
    value === "active_trial"
  ) {
    return value;
  }

  return "active_trial";
}

function normalizeMediaKind(value: unknown): MediaKind {
  if (value === "audio" || value === "image" || value === "pdf" || value === "exam" || value === "text") {
    return value;
  }

  return "text";
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
