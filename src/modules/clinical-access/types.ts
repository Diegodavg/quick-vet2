import type { MembershipRole } from "../organizations/types.js";
import type {
  ClinicalAccessMode,
  ClinicalProfileType,
  ProfileValidationStatus,
} from "../users/types.js";

export type ClinicalCapability =
  | "general_education"
  | "intake"
  | "triage"
  | "risk_classification"
  | "diagnostic_reasoning"
  | "differential_diagnosis"
  | "treatment_planning"
  | "rag_evidence"
  | "exam_summary"
  | "exam_interpretation"
  | "image_description"
  | "image_assessment"
  | "medication_information"
  | "medication_contraindication_check"
  | "medication_dosing"
  | "prescription_support"
  | "autonomous_prescription"
  | "definitive_diagnosis"
  | "emergency_referral";

export type ClinicalAccessOutcome =
  | "allow"
  | "deny"
  | "downgrade"
  | "emergency_referral"
  | "needs_profile_validation"
  | "needs_subscription";

export type ClinicalAuthorityLevel = "none" | "educational" | "operational_triage" | "professional";

export type BillingTrialGateState =
  | "active_subscription"
  | "active_trial"
  | "free_internal"
  | "trial_expired"
  | "message_limit_reached"
  | "subscription_inactive"
  | "payment_required"
  | "unknown";

export interface BillingTrialGateResult {
  readonly allowed: boolean;
  readonly state: BillingTrialGateState;
  readonly reason?: string;
}

export interface ClinicalProfileAccessSnapshot {
  readonly type?: ClinicalProfileType;
  readonly validationStatus?: ProfileValidationStatus;
  readonly accessMode?: ClinicalAccessMode;
}

export interface ClinicalReferralContext {
  readonly requiresImmediateReferral: boolean;
  readonly source?: "triage" | "clinical_safety" | "manual_review" | "unknown";
  readonly flags?: readonly string[];
}

export interface ClinicalAccessPolicyInput {
  readonly membershipRole?: MembershipRole;
  readonly clinicalProfile?: ClinicalProfileAccessSnapshot;
  readonly requestedCapability: ClinicalCapability;
  readonly referral: ClinicalReferralContext;
  readonly billingGate: BillingTrialGateResult;
}

export type ClinicalAccessReasonCode =
  | "emergency_requires_immediate_referral"
  | "billing_or_trial_blocked"
  | "missing_membership_role"
  | "missing_clinical_profile"
  | "profile_not_approved"
  | "profile_access_mode_blocked"
  | "role_does_not_grant_clinical_authority"
  | "capability_requires_professional_authority"
  | "student_limited_to_educational_support"
  | "attendant_limited_to_operational_triage"
  | "medication_dosing_restricted"
  | "prescription_restricted"
  | "autonomous_prescription_blocked"
  | "definitive_diagnosis_blocked"
  | "capability_downgraded";

export interface ClinicalAccessDecision {
  readonly allowed: boolean;
  readonly outcome: ClinicalAccessOutcome;
  readonly requestedCapability: ClinicalCapability;
  readonly effectiveCapability?: ClinicalCapability;
  readonly authorityLevel: ClinicalAuthorityLevel;
  readonly reasonCodes: readonly ClinicalAccessReasonCode[];
  readonly limitations: readonly string[];
  readonly requiredActions: readonly string[];
  readonly requiresImmediateReferral: boolean;
  readonly canRunClinicalAi: boolean;
  readonly canUseMedicationTools: boolean;
}
