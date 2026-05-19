import type {
  ActorContext,
  ClinicalAccessLevel,
  PolicyDecision,
  ProfessionalProfile,
  SubscriptionStatus,
} from "./types.js";
import {
  getBaseClinicalAccessLevel,
  hasActiveOrganization,
  hasVerifiedOrganizationLink,
  isVerifiedProfessional,
} from "./types.js";
import type { TrialEvaluation } from "./trial-policy.js";

export type AccessAction =
  | "commercial_onboarding"
  | "billing_manage"
  | "organization_manage"
  | "clinical_triage"
  | "clinical_reasoning"
  | "diagnostic_differentials"
  | "rag_evidence"
  | "medication_information"
  | "medication_dosing"
  | "exam_review"
  | "image_review"
  | "whatsapp_clinical_interaction"
  | "audit_log_view";

export interface AccessPolicyInput {
  readonly actor: ActorContext;
  readonly action: AccessAction;
  readonly trial?: TrialEvaluation;
}

export interface AccessPolicyDecision extends PolicyDecision {
  readonly accessLevel: ClinicalAccessLevel;
}

const CLINICAL_ACTIONS: readonly AccessAction[] = [
  "clinical_triage",
  "clinical_reasoning",
  "diagnostic_differentials",
  "rag_evidence",
  "medication_information",
  "medication_dosing",
  "exam_review",
  "image_review",
  "whatsapp_clinical_interaction",
];

const PROFESSIONAL_ONLY_ACTIONS: readonly AccessAction[] = [
  "clinical_reasoning",
  "diagnostic_differentials",
  "medication_dosing",
];

const EDUCATIONAL_ACTIONS: readonly AccessAction[] = [
  "clinical_triage",
  "rag_evidence",
  "medication_information",
  "exam_review",
  "image_review",
  "whatsapp_clinical_interaction",
];

const ATTENDANT_ACTIONS: readonly AccessAction[] = [
  "clinical_triage",
  "whatsapp_clinical_interaction",
];

export function decideAccess(input: AccessPolicyInput): AccessPolicyDecision {
  const baseAccessLevel = getBaseClinicalAccessLevel(input.actor.profile);
  const reasons: string[] = [];
  const limitations: string[] = [];
  const requiredActions: string[] = [];

  if (
    input.action === "commercial_onboarding" ||
    input.action === "billing_manage" ||
    input.action === "organization_manage"
  ) {
    return allow(baseAccessLevel, ["Commercial, organization, and billing actions remain available."]);
  }

  if (!hasActiveOrganization(input.actor.organization)) {
    reasons.push("Organization is missing or not active.");
    requiredActions.push("Complete organization registration or resolve organization status.");
  }

  if (isClinicalAction(input.action)) {
    const subscriptionDecision = decideSubscriptionAccess(
      input.actor.organization?.subscriptionStatus ?? "none",
      input.trial,
    );

    reasons.push(...subscriptionDecision.reasons);
    requiredActions.push(...subscriptionDecision.requiredActions);

    if (!subscriptionDecision.allowed) {
      return {
        allowed: false,
        accessLevel: "none",
        reasons,
        limitations,
        requiredActions,
      };
    }
  }

  applyProfileRules(input.actor.profile, input.action, reasons, limitations, requiredActions);

  const allowed = reasons.length === 0;

  return {
    allowed,
    accessLevel: allowed ? baseAccessLevel : "none",
    reasons,
    limitations,
    requiredActions,
  };
}

export function isClinicalAction(action: AccessAction): boolean {
  return CLINICAL_ACTIONS.includes(action);
}

export function canProfilePerformAction(profile: ProfessionalProfile, action: AccessAction): boolean {
  if (!isClinicalAction(action)) {
    return true;
  }

  if (profile.kind === "veterinarian") {
    return isVerifiedProfessional(profile) || action === "clinical_triage";
  }

  if (profile.kind === "student") {
    return EDUCATIONAL_ACTIONS.includes(action) && action !== "medication_dosing";
  }

  return hasVerifiedOrganizationLink(profile) && ATTENDANT_ACTIONS.includes(action);
}

function applyProfileRules(
  profile: ProfessionalProfile,
  action: AccessAction,
  reasons: string[],
  limitations: string[],
  requiredActions: string[],
): void {
  if (!isVerifiedProfessional(profile)) {
    limitations.push("Profile is not fully verified; clinical access is limited.");
    requiredActions.push("Complete profile validation.");
  }

  if (profile.kind === "veterinarian") {
    if (!isVerifiedProfessional(profile) && PROFESSIONAL_ONLY_ACTIONS.includes(action)) {
      reasons.push("Professional clinical action requires verified CRMV.");
      requiredActions.push("Verify CRMV before advanced clinical access.");
    }

    return;
  }

  if (profile.kind === "student") {
    limitations.push("Student access must remain educational and require professional validation.");

    if (PROFESSIONAL_ONLY_ACTIONS.includes(action)) {
      reasons.push("Students cannot access advanced clinical decision support as autonomous guidance.");
      requiredActions.push("Route advanced clinical content to a verified veterinarian.");
    }

    return;
  }

  limitations.push("Attendant access is limited to triage, operational guidance, and referral.");

  if (!hasVerifiedOrganizationLink(profile)) {
    reasons.push("Attendant access requires a verified organization link.");
    requiredActions.push("Validate attendant link with the registered organization.");
  }

  if (!ATTENDANT_ACTIONS.includes(action) && isClinicalAction(action)) {
    reasons.push("Attendants cannot access advanced clinical recommendations.");
    requiredActions.push("Escalate the case to a verified veterinarian.");
  }
}

function decideSubscriptionAccess(
  subscriptionStatus: SubscriptionStatus,
  trial?: TrialEvaluation,
): PolicyDecision {
  if (subscriptionStatus === "active") {
    return allow("professional", ["Active subscription grants paid clinical access."]);
  }

  if (trial?.active) {
    return allow("educational", ["Active trial grants temporary clinical access."]);
  }

  if (subscriptionStatus === "trialing" && !trial) {
    return block(
      ["Trial status cannot be trusted without a trial evaluation."],
      ["Evaluate trial before clinical access."],
    );
  }

  return block(
    ["No active subscription or active trial."],
    ["Open billing flow or activate an eligible trial."],
  );
}

function allow(accessLevel: ClinicalAccessLevel, reasons: readonly string[]): AccessPolicyDecision {
  return {
    allowed: true,
    accessLevel,
    reasons,
    limitations: [],
    requiredActions: [],
  };
}

function block(reasons: readonly string[], requiredActions: readonly string[]): PolicyDecision {
  return {
    allowed: false,
    reasons,
    limitations: [],
    requiredActions,
  };
}
