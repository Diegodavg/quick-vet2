import type { BillingClinicalAccessDecision } from "../billing/index.js";
import {
  decideClinicalAccess,
  type BillingTrialGateResult,
  type ClinicalAccessDecision,
  type ClinicalCapability,
  type ClinicalReferralContext,
} from "../clinical-access/index.js";
import type { OfficialWhatsAppPilotContactAccessDecision } from "./official-cloud-api.js";
import {
  decideOfficialWhatsAppCommercialGate,
  type OfficialWhatsAppCommercialGateDecision,
} from "./official-commercial-gate.js";
import type { WhatsAppContactResolutionDecision } from "./contact-resolution.js";

export const WHATSAPP_ACCESS_PACKET_VERSION =
  "whatsapp_access_packet_v1";

export type WhatsAppAccessPacketStatus =
  | "allowed_professional_ai"
  | "allowed_limited_ai"
  | "emergency_referral_only"
  | "blocked_until_subscription"
  | "blocked_until_profile_or_membership"
  | "blocked_until_contact_resolution";

export interface WhatsAppAccessPacketInput {
  readonly replyable: boolean;
  readonly pilotContactAccess: OfficialWhatsAppPilotContactAccessDecision;
  readonly contactResolution: WhatsAppContactResolutionDecision;
  readonly billingAccess: BillingClinicalAccessDecision;
  readonly requestedCapability: ClinicalCapability;
  readonly referral: ClinicalReferralContext;
}

export interface WhatsAppAccessPacket {
  readonly version: typeof WHATSAPP_ACCESS_PACKET_VERSION;
  readonly status: WhatsAppAccessPacketStatus;
  readonly canSendWhatsAppReply: boolean;
  readonly canRunClinicalAi: boolean;
  readonly canRunAdvancedClinicalAi: boolean;
  readonly canUseRag: boolean;
  readonly canUseMedicationTools: boolean;
  readonly shouldCountTrialUsage: boolean;
  readonly commercialGate: OfficialWhatsAppCommercialGateDecision;
  readonly clinicalAccess?: ClinicalAccessDecision;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly safeSummary: {
    readonly version: typeof WHATSAPP_ACCESS_PACKET_VERSION;
    readonly status: WhatsAppAccessPacketStatus;
    readonly contactStatus: WhatsAppContactResolutionDecision["status"];
    readonly commercialOutcome: OfficialWhatsAppCommercialGateDecision["outcome"];
    readonly billingReason: BillingClinicalAccessDecision["reason"];
    readonly clinicalOutcome?: ClinicalAccessDecision["outcome"];
    readonly authorityLevel?: ClinicalAccessDecision["authorityLevel"];
    readonly requestedCapability: ClinicalCapability;
    readonly effectiveCapability?: ClinicalCapability;
    readonly canRunClinicalAi: boolean;
    readonly canRunAdvancedClinicalAi: boolean;
    readonly canUseRag: boolean;
    readonly canUseMedicationTools: boolean;
    readonly shouldCountTrialUsage: boolean;
    readonly rawContactLogged: false;
    readonly rawContentLogged: false;
    readonly rawProviderPayloadLogged: false;
  };
}

export function buildWhatsAppAccessPacket(
  input: WhatsAppAccessPacketInput,
): WhatsAppAccessPacket {
  const commercialGate = decideOfficialWhatsAppCommercialGate({
    replyable: input.replyable,
    pilotContactAccess: input.pilotContactAccess,
    contactResolution: input.contactResolution,
    billingAccess: input.billingAccess,
    requiresImmediateReferral: input.referral.requiresImmediateReferral,
  });
  const clinicalAccess = shouldEvaluateClinicalAccess({
    contactResolution: input.contactResolution,
    commercialGate,
  })
    ? decideClinicalAccess({
        membershipRole: input.contactResolution.clinicalAccessContext?.membershipRole,
        clinicalProfile: input.contactResolution.clinicalAccessContext?.clinicalProfile,
        requestedCapability: input.requestedCapability,
        referral: input.referral,
        billingGate: mapBillingGate(input.billingAccess),
      })
    : undefined;
  const canRunClinicalAi = Boolean(
    commercialGate.canRunFullClinicalAi &&
      clinicalAccess?.canRunClinicalAi &&
      clinicalAccess.allowed &&
      !clinicalAccess.requiresImmediateReferral,
  );
  const canRunAdvancedClinicalAi = Boolean(
    canRunClinicalAi &&
      clinicalAccess?.authorityLevel === "professional" &&
      clinicalAccess.effectiveCapability !== "triage" &&
      clinicalAccess.effectiveCapability !== "risk_classification" &&
      clinicalAccess.effectiveCapability !== "intake",
  );
  const canUseRag = Boolean(
    canRunAdvancedClinicalAi &&
      (input.requestedCapability === "rag_evidence" ||
        clinicalAccess?.effectiveCapability === "rag_evidence"),
  );
  const canUseMedicationTools = Boolean(
    canRunAdvancedClinicalAi && clinicalAccess?.canUseMedicationTools,
  );
  const shouldCountTrialUsage =
    commercialGate.trialUsageInstruction === "count_after_persistence" &&
    Boolean(clinicalAccess?.allowed) &&
    !Boolean(clinicalAccess?.requiresImmediateReferral);
  const status = resolveAccessPacketStatus({
    contactResolution: input.contactResolution,
    commercialGate,
    clinicalAccess,
    canRunAdvancedClinicalAi,
    canRunClinicalAi,
  });

  return {
    version: WHATSAPP_ACCESS_PACKET_VERSION,
    status,
    canSendWhatsAppReply: commercialGate.canSendWhatsAppReply,
    canRunClinicalAi,
    canRunAdvancedClinicalAi,
    canUseRag,
    canUseMedicationTools,
    shouldCountTrialUsage,
    commercialGate,
    clinicalAccess,
    requiredActions: uniqueStrings([
      ...input.contactResolution.requiredActions,
      ...commercialGate.requiredActions,
      ...(clinicalAccess?.requiredActions ?? []),
    ]),
    limitations: uniqueStrings([
      ...input.contactResolution.limitations,
      ...commercialGate.limitations,
      ...(clinicalAccess?.limitations ?? []),
    ]),
    safeSummary: {
      version: WHATSAPP_ACCESS_PACKET_VERSION,
      status,
      contactStatus: input.contactResolution.status,
      commercialOutcome: commercialGate.outcome,
      billingReason: input.billingAccess.reason,
      clinicalOutcome: clinicalAccess?.outcome,
      authorityLevel: clinicalAccess?.authorityLevel,
      requestedCapability: input.requestedCapability,
      effectiveCapability: clinicalAccess?.effectiveCapability,
      canRunClinicalAi,
      canRunAdvancedClinicalAi,
      canUseRag,
      canUseMedicationTools,
      shouldCountTrialUsage,
      rawContactLogged: false,
      rawContentLogged: false,
      rawProviderPayloadLogged: false,
    },
  };
}

function shouldEvaluateClinicalAccess(input: {
  readonly contactResolution: WhatsAppContactResolutionDecision;
  readonly commercialGate: OfficialWhatsAppCommercialGateDecision;
}): boolean {
  return (
    input.contactResolution.authorizedForWhatsApp &&
    input.commercialGate.canSendWhatsAppReply &&
    input.commercialGate.outcome !== "blocked_until_authorized_contact" &&
    input.commercialGate.outcome !== "ignore_non_replyable_event"
  );
}

function mapBillingGate(
  billingAccess: BillingClinicalAccessDecision,
): BillingTrialGateResult {
  if (billingAccess.allowed && billingAccess.reason === "subscription_active") {
    return {
      allowed: true,
      state: "active_subscription",
      reason: billingAccess.reason,
    };
  }

  if (billingAccess.allowed && billingAccess.reason === "trial_active") {
    return {
      allowed: true,
      state: "active_trial",
      reason: billingAccess.reason,
    };
  }

  return {
    allowed: billingAccess.allowed,
    state: mapBlockedBillingState(billingAccess),
    reason: billingAccess.reason,
  };
}

function mapBlockedBillingState(
  billingAccess: BillingClinicalAccessDecision,
): BillingTrialGateResult["state"] {
  if (billingAccess.reason === "trial_expired_by_messages") {
    return "message_limit_reached";
  }

  if (billingAccess.reason === "trial_expired_by_days") {
    return "trial_expired";
  }

  if (
    billingAccess.reason === "subscription_past_due" ||
    billingAccess.reason === "subscription_blocked" ||
    billingAccess.reason === "subscription_canceled" ||
    billingAccess.reason === "subscription_missing"
  ) {
    return "subscription_inactive";
  }

  return "payment_required";
}

function resolveAccessPacketStatus(input: {
  readonly contactResolution: WhatsAppContactResolutionDecision;
  readonly commercialGate: OfficialWhatsAppCommercialGateDecision;
  readonly clinicalAccess?: ClinicalAccessDecision;
  readonly canRunClinicalAi: boolean;
  readonly canRunAdvancedClinicalAi: boolean;
}): WhatsAppAccessPacketStatus {
  if (!input.contactResolution.authorizedForWhatsApp) {
    return "blocked_until_contact_resolution";
  }

  if (
    input.commercialGate.outcome === "blocked_until_subscription" ||
    input.clinicalAccess?.outcome === "needs_subscription"
  ) {
    return "blocked_until_subscription";
  }

  if (
    input.commercialGate.outcome === "emergency_referral_only" ||
    input.clinicalAccess?.outcome === "emergency_referral"
  ) {
    return "emergency_referral_only";
  }

  if (
    input.clinicalAccess?.outcome === "deny" ||
    input.clinicalAccess?.outcome === "needs_profile_validation"
  ) {
    return "blocked_until_profile_or_membership";
  }

  if (input.canRunAdvancedClinicalAi) {
    return "allowed_professional_ai";
  }

  if (input.canRunClinicalAi) {
    return "allowed_limited_ai";
  }

  return "blocked_until_profile_or_membership";
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
