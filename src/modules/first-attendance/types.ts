import type { MediaKind } from "../core/types.js";

export type FirstAttendanceEntryChannel =
  | "front_desk"
  | "phone_call"
  | "clinic_whatsapp"
  | "other";

export type FirstAttendanceInternalActorRole =
  | "attendant"
  | "veterinarian"
  | "student"
  | "admin";

export type FirstAttendanceCommercialGate =
  | "trial_active"
  | "subscription_active"
  | "trial_expired"
  | "payment_required"
  | "unknown";

export type FirstAttendanceSupportRequest =
  | "operational_triage"
  | "professional_reasoning"
  | "educational_support"
  | "medication_or_dose"
  | "exam_or_document_review";

export type FirstAttendanceOutcome =
  | "allow_internal_ai_consultation"
  | "allow_with_downgrade"
  | "needs_more_context"
  | "emergency_referral_only"
  | "block_trial_or_billing"
  | "block_tutor_direct_access"
  | "deny_actor_role";

export type FirstAttendanceSupportMode =
  | "none"
  | "operational_triage"
  | "educational"
  | "professional";

export type FirstAttendanceReasonCode =
  | "internal_team_channel_required"
  | "tutor_must_be_handled_by_clinic_team"
  | "admin_cannot_request_clinical_support"
  | "trial_or_subscription_required"
  | "emergency_requires_immediate_in_person_care"
  | "minimum_context_missing"
  | "attendant_limited_to_operational_triage"
  | "student_limited_to_educational_support"
  | "medication_requires_veterinarian_validation"
  | "team_consultation_allowed";

export interface FirstAttendanceContextSummary {
  readonly hasSpecies: boolean;
  readonly hasMainComplaint: boolean;
  readonly hasDuration: boolean;
  readonly hasSeveritySignal: boolean;
  readonly mediaKinds: readonly MediaKind[];
}

export interface FirstAttendancePolicyInput {
  readonly entryChannel: FirstAttendanceEntryChannel;
  readonly actorRole: FirstAttendanceInternalActorRole;
  readonly commercialGate: FirstAttendanceCommercialGate;
  readonly requestedSupport: FirstAttendanceSupportRequest;
  readonly context: FirstAttendanceContextSummary;
  readonly tutorDirectToAiAttempt?: boolean;
  readonly suspectedEmergency?: boolean;
}

export interface FirstAttendancePolicyDecision {
  readonly outcome: FirstAttendanceOutcome;
  readonly responseAudience: "clinic_team";
  readonly supportMode: FirstAttendanceSupportMode;
  readonly canCallClinicalAi: boolean;
  readonly shouldCountTrialUsage: boolean;
  readonly requiresImmediateReferral: boolean;
  readonly reasonCodes: readonly FirstAttendanceReasonCode[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: {
    readonly entryChannel: FirstAttendanceEntryChannel;
    readonly actorRole: FirstAttendanceInternalActorRole;
    readonly commercialGate: FirstAttendanceCommercialGate;
    readonly requestedSupport: FirstAttendanceSupportRequest;
    readonly mediaKindCount: number;
    readonly minimumContextComplete: boolean;
    readonly tutorDirectToAiAttempt: boolean;
    readonly suspectedEmergency: boolean;
  };
}
