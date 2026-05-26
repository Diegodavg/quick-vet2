import type { BillingClinicalAccessDecision } from "../billing/index.js";
import type { WhatsAppContactResolutionDecision } from "./contact-resolution.js";
import type { OfficialWhatsAppPilotContactAccessDecision } from "./official-cloud-api.js";

export const OFFICIAL_WHATSAPP_COMMERCIAL_GATE_VERSION =
  "official_whatsapp_commercial_gate_v1";

export type OfficialWhatsAppCommercialGateOutcome =
  | "allow_subscription_or_trial"
  | "paid_pilot_authorized"
  | "emergency_referral_only"
  | "blocked_until_subscription"
  | "blocked_until_authorized_contact"
  | "ignore_non_replyable_event";

export type OfficialWhatsAppCommercialGateReplyMode =
  | "first_attendance"
  | "emergency_referral_only"
  | "billing_notice"
  | "none";

export type OfficialWhatsAppTrialUsageInstruction =
  | "count_after_persistence"
  | "do_not_count_safety_only"
  | "do_not_count_provider_free_pilot"
  | "do_not_count_blocked_or_notice";

export interface OfficialWhatsAppCommercialGateInput {
  readonly replyable: boolean;
  readonly pilotContactAccess: OfficialWhatsAppPilotContactAccessDecision;
  readonly contactResolution?: WhatsAppContactResolutionDecision;
  readonly billingAccess?: BillingClinicalAccessDecision;
  readonly requiresImmediateReferral: boolean;
}

export interface OfficialWhatsAppCommercialGateDecision {
  readonly version: typeof OFFICIAL_WHATSAPP_COMMERCIAL_GATE_VERSION;
  readonly outcome: OfficialWhatsAppCommercialGateOutcome;
  readonly canSendWhatsAppReply: boolean;
  readonly canRunFullClinicalAi: boolean;
  readonly canUseRag: boolean;
  readonly canUseMedicationTools: boolean;
  readonly replyMode: OfficialWhatsAppCommercialGateReplyMode;
  readonly trialUsageInstruction: OfficialWhatsAppTrialUsageInstruction;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly safeSummary: {
    readonly version: typeof OFFICIAL_WHATSAPP_COMMERCIAL_GATE_VERSION;
    readonly outcome: OfficialWhatsAppCommercialGateOutcome;
    readonly replyMode: OfficialWhatsAppCommercialGateReplyMode;
    readonly pilotContactAllowed: boolean;
    readonly contactResolutionPresent: boolean;
    readonly contactResolutionStatus?: WhatsAppContactResolutionDecision["status"];
    readonly contactAuthorized?: boolean;
    readonly billingDecisionPresent: boolean;
    readonly billingAllowed?: boolean;
    readonly billingReason?: BillingClinicalAccessDecision["reason"];
    readonly requiresImmediateReferral: boolean;
    readonly canRunFullClinicalAi: boolean;
    readonly canUseRag: boolean;
    readonly canUseMedicationTools: boolean;
    readonly trialUsageInstruction: OfficialWhatsAppTrialUsageInstruction;
    readonly rawContactLogged: false;
    readonly rawContentLogged: false;
  };
}

export function decideOfficialWhatsAppCommercialGate(
  input: OfficialWhatsAppCommercialGateInput,
): OfficialWhatsAppCommercialGateDecision {
  if (!input.replyable) {
    return buildDecision({
      input,
      outcome: "ignore_non_replyable_event",
      canSendWhatsAppReply: false,
      canRunFullClinicalAi: false,
      replyMode: "none",
      trialUsageInstruction: "do_not_count_blocked_or_notice",
      requiredActions: ["Ignore provider status or non-message events for clinical processing."],
      limitations: ["Only inbound WhatsApp message events may enter the clinical access path."],
    });
  }

  const contactAuthorized =
    input.contactResolution?.authorizedForWhatsApp ?? input.pilotContactAccess.allowed;

  if (!contactAuthorized) {
    return buildDecision({
      input,
      outcome: "blocked_until_authorized_contact",
      canSendWhatsAppReply: false,
      canRunFullClinicalAi: false,
      replyMode: "none",
      trialUsageInstruction: "do_not_count_blocked_or_notice",
      requiredActions:
        input.contactResolution?.requiredActions ?? input.pilotContactAccess.requiredActions,
      limitations: [
        "The contact is not yet resolved to an authorized professional, clinic team member, active trial, paid subscription, or approved pilot.",
        "Do not send clinical content, RAG, files, medication guidance or billing details to unapproved contacts.",
      ],
    });
  }

  if (input.requiresImmediateReferral) {
    return buildDecision({
      input,
      outcome: "emergency_referral_only",
      canSendWhatsAppReply: true,
      canRunFullClinicalAi: false,
      replyMode: "emergency_referral_only",
      trialUsageInstruction: "do_not_count_safety_only",
      requiredActions: ["Send immediate in-person veterinary referral before any billing or clinical detail."],
      limitations: [
        "Emergency referral overrides trial and subscription status, but does not unlock full clinical AI.",
        "Do not run RAG, medication tools, diagnosis agent, exam agent or image agent for this reply.",
      ],
    });
  }

  if (!input.billingAccess) {
    return buildDecision({
      input,
      outcome: "paid_pilot_authorized",
      canSendWhatsAppReply: true,
      canRunFullClinicalAi: false,
      replyMode: "first_attendance",
      trialUsageInstruction: "do_not_count_provider_free_pilot",
      requiredActions: [
        "Keep the provider-free pilot restricted to the authorized contact allow-list until tenant billing persistence is connected.",
      ],
      limitations: [
        "The current live WhatsApp path is a controlled paid-pilot/authorized-contact path, not a self-service subscription gate.",
        "Do not call RAG, medication tools, or full clinical AI until billing, profile and tenant records are resolved server-side.",
      ],
    });
  }

  if (input.billingAccess.allowed) {
    return buildDecision({
      input,
      outcome: "allow_subscription_or_trial",
      canSendWhatsAppReply: true,
      canRunFullClinicalAi: true,
      replyMode: "first_attendance",
      trialUsageInstruction: "count_after_persistence",
      requiredActions: [],
      limitations: [
        "Commercial access is open, but clinical safety, profile, tenant and tool gates must still approve the requested capability.",
        "Count only the persisted user-originated interaction after idempotency and tenant checks.",
      ],
    });
  }

  return buildDecision({
    input,
    outcome: "blocked_until_subscription",
    canSendWhatsAppReply: true,
    canRunFullClinicalAi: false,
    replyMode: "billing_notice",
    trialUsageInstruction: "do_not_count_blocked_or_notice",
    requiredActions: input.billingAccess.requiredActions,
    limitations: [
      "Non-emergency clinical processing is blocked until trial or subscription access is restored.",
      "History and billing paths remain available, but RAG, diagnosis, medication and file analysis stay blocked.",
    ],
  });
}

export function buildOfficialWhatsAppCommercialGateReply(
  decision: OfficialWhatsAppCommercialGateDecision,
): string | undefined {
  if (decision.replyMode === "billing_notice") {
    return [
      "QuickVet Pro - acesso ao assistente pausado",
      "O atendimento clinico pelo WhatsApp esta bloqueado ate o trial ou a assinatura estarem ativos.",
      "Historico e tela de assinatura continuam disponiveis. A liberacao ocorre apos confirmacao do pagamento ou reativacao do acesso.",
      "Se houver falta de ar, convulsao, trauma, sangramento intenso, intoxicacao, perda de consciencia, dor intensa, obstrucao urinaria, parto complicado ou prostracao grave, encaminhe imediatamente para atendimento veterinario presencial.",
      "Limite: apoio para equipe da clinica; nao substitui consulta presencial, nao fecha diagnostico e nao prescreve de forma autonoma.",
    ].join("\n");
  }

  return undefined;
}

function buildDecision(input: {
  readonly input: OfficialWhatsAppCommercialGateInput;
  readonly outcome: OfficialWhatsAppCommercialGateOutcome;
  readonly canSendWhatsAppReply: boolean;
  readonly canRunFullClinicalAi: boolean;
  readonly replyMode: OfficialWhatsAppCommercialGateReplyMode;
  readonly trialUsageInstruction: OfficialWhatsAppTrialUsageInstruction;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
}): OfficialWhatsAppCommercialGateDecision {
  const canUseRag = input.canRunFullClinicalAi;
  const canUseMedicationTools = false;

  return {
    version: OFFICIAL_WHATSAPP_COMMERCIAL_GATE_VERSION,
    outcome: input.outcome,
    canSendWhatsAppReply: input.canSendWhatsAppReply,
    canRunFullClinicalAi: input.canRunFullClinicalAi,
    canUseRag,
    canUseMedicationTools,
    replyMode: input.replyMode,
    trialUsageInstruction: input.trialUsageInstruction,
    requiredActions: uniqueStrings(input.requiredActions),
    limitations: uniqueStrings(input.limitations),
    safeSummary: {
      version: OFFICIAL_WHATSAPP_COMMERCIAL_GATE_VERSION,
      outcome: input.outcome,
      replyMode: input.replyMode,
      pilotContactAllowed: input.input.pilotContactAccess.allowed,
      contactResolutionPresent: Boolean(input.input.contactResolution),
      contactResolutionStatus: input.input.contactResolution?.status,
      contactAuthorized: input.input.contactResolution?.authorizedForWhatsApp,
      billingDecisionPresent: Boolean(input.input.billingAccess),
      billingAllowed: input.input.billingAccess?.allowed,
      billingReason: input.input.billingAccess?.reason,
      requiresImmediateReferral: input.input.requiresImmediateReferral,
      canRunFullClinicalAi: input.canRunFullClinicalAi,
      canUseRag,
      canUseMedicationTools,
      trialUsageInstruction: input.trialUsageInstruction,
      rawContactLogged: false,
      rawContentLogged: false,
    },
  };
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
