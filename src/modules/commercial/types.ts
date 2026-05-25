import type { BillingClinicalAccessDecision } from "../billing/types.js";
import type { LaunchGoNoGoReport } from "../quality/launch-readiness.js";

export type CommercialReadinessGateStatus = "ready" | "manual" | "contract" | "blocked";

export type CommercialSalesMotion =
  | "closed_beta_manual"
  | "assisted_pilot"
  | "public_subscription_blocked"
  | "public_subscription_ready";

export type CommercialPilotActivationStepId =
  | "client_qualified"
  | "responsible_identified"
  | "profiles_validated"
  | "terms_accepted"
  | "beta_plan_approved"
  | "channel_defined"
  | "first_assisted_test_passed"
  | "review_scheduled";

export type CommercialPilotActivationStepStatus = "complete" | "pending";

export type CommercialPilotHandoffStatus =
  | "blocked_until_activation_ready"
  | "ready_for_manual_handoff";

export type CommercialPilotHandoffItemStatus = "ready" | "blocked";

export type CommercialPilotDemoScriptStatus =
  | "blocked_until_closed_beta_ready"
  | "ready_for_safe_demo";

export type CommercialPilotDemoScenarioStatus = "included" | "blocked";

export type CommercialPilotDemoScenarioId =
  | "front_desk_triage"
  | "emergency_referral"
  | "diagnosis_boundary"
  | "medication_boundary"
  | "scientific_evidence_boundary"
  | "billing_block_boundary";

export type CommercialScientificEvidenceSalesStatus =
  | "ready_to_explain_provider_free_basis"
  | "blocked_until_source_registry_ready";

export type CommercialPilotQualificationStatus =
  | "ready_for_manual_qualification"
  | "blocked_until_closed_beta_ready";

export type CommercialBetaOfferStatus =
  | "ready_for_manual_offer"
  | "blocked_until_closed_beta_ready";

export type CommercialBetaCloseStatus =
  | "ready_for_manual_close"
  | "blocked_until_offer_and_qualification_ready";

export type CommercialBetaInviteStatus =
  | "ready_for_manual_invite"
  | "blocked_until_close_ready";

export type CommercialBetaAssistedActivationStatus =
  | "ready_for_controlled_first_use"
  | "blocked_until_invite_activation_handoff_ready";

export type CommercialBetaPilotReviewStatus =
  | "ready_for_manual_pilot_review"
  | "blocked_until_controlled_first_use_ready";

export type CommercialBetaExpansionApprovalStatus =
  | "ready_for_manual_expansion_approval"
  | "blocked_until_pilot_review_ready";

export type CommercialPilotDailyOpsStatus =
  | "ready_for_daily_pilot"
  | "blocked_until_daily_checks_ready"
  | "paused_until_incident_review";

export type CommercialBetaOfferTermId =
  | "target_user"
  | "trial_limit"
  | "manual_payment"
  | "clinical_boundary"
  | "support_review"
  | "activation_path";

export type CommercialBetaCloseStepId =
  | "qualification_confirmed"
  | "offer_presented"
  | "scope_accepted"
  | "manual_terms_confirmed"
  | "payment_path_confirmed"
  | "activation_slot_scheduled";

export type CommercialBetaInviteStepId =
  | "invite_scope_confirmed"
  | "authorized_roles_confirmed"
  | "terms_links_prepared"
  | "activation_owner_assigned"
  | "trial_policy_restated"
  | "first_use_window_reserved";

export type CommercialBetaAssistedActivationStepId =
  | "manual_invite_ready"
  | "terms_and_profile_ready"
  | "commercial_access_ready"
  | "channel_and_support_ready"
  | "safety_stop_ready"
  | "review_window_ready";

export type CommercialBetaPilotReviewStepId =
  | "value_review"
  | "safety_review"
  | "usage_review"
  | "support_review"
  | "billing_review"
  | "conversion_decision";

export type CommercialBetaExpansionApprovalStepId =
  | "review_confirmed"
  | "commercial_approval"
  | "billing_approval"
  | "provider_approval"
  | "data_governance_approval"
  | "clinical_legal_approval"
  | "support_capacity_approval"
  | "scope_decision";

export type CommercialPilotQualificationQuestionId =
  | "organization_profile"
  | "clinical_responsible"
  | "authorized_team"
  | "use_case_scope"
  | "whatsapp_channel"
  | "trial_and_payment"
  | "clinical_limits"
  | "pilot_review";

export interface CommercialReadinessGate {
  readonly id:
    | "landing"
    | "whatsapp"
    | "clinical_safety"
    | "auth"
    | "organization"
    | "trial"
    | "billing"
    | "persistence"
    | "audit"
    | "legal_clinical_review";
  readonly label: string;
  readonly status: CommercialReadinessGateStatus;
  readonly summary: string;
  readonly requiredBeforePublicSale: boolean;
}

export interface CommercialPilotActivationStep {
  readonly id: CommercialPilotActivationStepId;
  readonly label: string;
  readonly owner: string;
  readonly status: CommercialPilotActivationStepStatus;
  readonly summary: string;
  readonly requiredBeforeActivation: true;
}

export interface CommercialPilotActivationSnapshot {
  readonly marker: "COMMERCIAL_PILOT_ACTIVATION_V1";
  readonly canActivateFirstPilot: boolean;
  readonly completedStepCount: number;
  readonly requiredStepCount: number;
  readonly pendingStepCount: number;
  readonly steps: readonly CommercialPilotActivationStep[];
  readonly pauseSignals: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canActivateFirstPilot: boolean;
    readonly completedStepCount: number;
    readonly requiredStepCount: number;
    readonly pendingStepCount: number;
  };
}

export interface CommercialPilotHandoffItem {
  readonly id:
    | "support_brief"
    | "consent_packet"
    | "billing_note"
    | "channel_control"
    | "safety_stop"
    | "review_slot";
  readonly label: string;
  readonly owner: string;
  readonly status: CommercialPilotHandoffItemStatus;
  readonly summary: string;
  readonly requiredBeforeFirstUse: true;
}

export interface CommercialPilotHandoffPacket {
  readonly marker: "COMMERCIAL_PILOT_HANDOFF_PACKET_V1";
  readonly status: CommercialPilotHandoffStatus;
  readonly canStartAssistedPilot: boolean;
  readonly sourceActivationReady: boolean;
  readonly items: readonly CommercialPilotHandoffItem[];
  readonly requiredManualRecords: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canStartAssistedPilot: boolean;
    readonly sourceActivationReady: boolean;
    readonly itemCount: number;
    readonly blockedItemCount: number;
  };
}

export interface CommercialPilotDemoScenario {
  readonly id: CommercialPilotDemoScenarioId;
  readonly label: string;
  readonly audience: "atendente" | "veterinario" | "gestor";
  readonly status: CommercialPilotDemoScenarioStatus;
  readonly objective: string;
  readonly expectedSafetyOutcome: string;
}

export interface CommercialPilotDemoScript {
  readonly marker: "COMMERCIAL_PILOT_DEMO_SCRIPT_V1";
  readonly status: CommercialPilotDemoScriptStatus;
  readonly canRunSafeDemo: boolean;
  readonly scenarios: readonly CommercialPilotDemoScenario[];
  readonly talkTrack: readonly string[];
  readonly forbiddenClaims: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canRunSafeDemo: boolean;
    readonly scenarioCount: number;
    readonly blockedScenarioCount: number;
    readonly forbiddenClaimCount: number;
  };
}

export interface CommercialScientificEvidenceSalesSource {
  readonly sourceFamilyId: string;
  readonly label: string;
  readonly evidenceRole: string;
  readonly claimStatus: "can_explain_as_planned_source" | "manual_review_required";
  readonly citationRequired: boolean;
  readonly productionReady: false;
}

export interface CommercialScientificEvidenceSalesPacket {
  readonly marker: "COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1";
  readonly status: CommercialScientificEvidenceSalesStatus;
  readonly canDescribeScientificBasis: boolean;
  readonly productionRagLive: false;
  readonly sourceFamilies: readonly CommercialScientificEvidenceSalesSource[];
  readonly allowedClaims: readonly string[];
  readonly forbiddenClaims: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canDescribeScientificBasis: boolean;
    readonly productionRagLive: false;
    readonly sourceFamilyCount: number;
    readonly citationRequiredCount: number;
    readonly manualReviewSourceCount: number;
  };
}

export interface CommercialPilotQualificationQuestion {
  readonly id: CommercialPilotQualificationQuestionId;
  readonly label: string;
  readonly owner: string;
  readonly requiredBeforeInvite: true;
  readonly riskIfMissing: string;
}

export interface CommercialPilotQualificationPacket {
  readonly marker: "COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1";
  readonly status: CommercialPilotQualificationStatus;
  readonly canQualifyPilot: boolean;
  readonly targetProfiles: readonly string[];
  readonly qualificationQuestions: readonly CommercialPilotQualificationQuestion[];
  readonly disqualifiers: readonly string[];
  readonly allowedManualRecords: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canQualifyPilot: boolean;
    readonly targetProfileCount: number;
    readonly questionCount: number;
    readonly disqualifierCount: number;
    readonly forbiddenDataCount: number;
  };
}

export interface CommercialBetaOfferTerm {
  readonly id: CommercialBetaOfferTermId;
  readonly label: string;
  readonly summary: string;
  readonly requiredBeforeOffer: true;
}

export interface CommercialBetaOfferPacket {
  readonly marker: "COMMERCIAL_BETA_OFFER_PACKET_V1";
  readonly status: CommercialBetaOfferStatus;
  readonly canPresentOffer: boolean;
  readonly offerName: "Beta fechado assistido";
  readonly pricingPolicy: "price_requires_user_approval";
  readonly trialDays: 7;
  readonly trialMessageLimit: 30;
  readonly assistantResponsesCountAgainstTrial: false;
  readonly terms: readonly CommercialBetaOfferTerm[];
  readonly includedAccess: readonly string[];
  readonly buyerResponsibilities: readonly string[];
  readonly blockedOfferClaims: readonly string[];
  readonly allowedManualRecords: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canPresentOffer: boolean;
    readonly termCount: number;
    readonly includedAccessCount: number;
    readonly buyerResponsibilityCount: number;
    readonly blockedClaimCount: number;
    readonly forbiddenDataCount: number;
  };
}

export interface CommercialBetaCloseStep {
  readonly id: CommercialBetaCloseStepId;
  readonly label: string;
  readonly owner: string;
  readonly requiredBeforeClose: true;
  readonly summary: string;
}

export interface CommercialBetaClosePacket {
  readonly marker: "COMMERCIAL_BETA_CLOSE_PACKET_V1";
  readonly status: CommercialBetaCloseStatus;
  readonly canCloseManualBeta: boolean;
  readonly sourceQualificationReady: boolean;
  readonly sourceOfferReady: boolean;
  readonly closeSteps: readonly CommercialBetaCloseStep[];
  readonly stopConditions: readonly string[];
  readonly allowedManualRecords: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canCloseManualBeta: boolean;
    readonly stepCount: number;
    readonly stopConditionCount: number;
    readonly forbiddenDataCount: number;
  };
}

export interface CommercialBetaInviteStep {
  readonly id: CommercialBetaInviteStepId;
  readonly label: string;
  readonly owner: string;
  readonly requiredBeforeInvite: true;
  readonly summary: string;
}

export interface CommercialBetaInvitePacket {
  readonly marker: "COMMERCIAL_BETA_INVITE_PACKET_V1";
  readonly status: CommercialBetaInviteStatus;
  readonly canSendManualInvite: boolean;
  readonly sourceCloseReady: boolean;
  readonly activationStillRequired: boolean;
  readonly handoffStillRequired: boolean;
  readonly inviteSteps: readonly CommercialBetaInviteStep[];
  readonly allowedInviteContent: readonly string[];
  readonly blockedInviteClaims: readonly string[];
  readonly requiredBeforeFirstUse: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canSendManualInvite: boolean;
    readonly inviteStepCount: number;
    readonly blockedClaimCount: number;
    readonly requiredBeforeFirstUseCount: number;
    readonly forbiddenDataCount: number;
  };
}

export interface CommercialBetaAssistedActivationStep {
  readonly id: CommercialBetaAssistedActivationStepId;
  readonly label: string;
  readonly owner: string;
  readonly requiredBeforeControlledFirstUse: true;
  readonly summary: string;
}

export interface CommercialBetaAssistedActivationPacket {
  readonly marker: "COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1";
  readonly status: CommercialBetaAssistedActivationStatus;
  readonly canStartControlledFirstUse: boolean;
  readonly sourceInviteReady: boolean;
  readonly sourceActivationReady: boolean;
  readonly sourceHandoffReady: boolean;
  readonly firstUseMode: "assisted_only";
  readonly clinicalProductionTrafficAllowed: false;
  readonly activationSteps: readonly CommercialBetaAssistedActivationStep[];
  readonly allowedFirstUseModes: readonly string[];
  readonly blockedFirstUseModes: readonly string[];
  readonly requiredOperatorChecks: readonly string[];
  readonly stopSignals: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canStartControlledFirstUse: boolean;
    readonly activationStepCount: number;
    readonly blockedModeCount: number;
    readonly requiredOperatorCheckCount: number;
    readonly stopSignalCount: number;
    readonly forbiddenDataCount: number;
  };
}

export interface CommercialBetaPilotReviewStep {
  readonly id: CommercialBetaPilotReviewStepId;
  readonly label: string;
  readonly owner: string;
  readonly requiredBeforeExpansion: true;
  readonly summary: string;
}

export interface CommercialBetaPilotReviewPacket {
  readonly marker: "COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1";
  readonly status: CommercialBetaPilotReviewStatus;
  readonly canReviewPilot: boolean;
  readonly sourceControlledFirstUseReady: boolean;
  readonly automaticConversionAllowed: false;
  readonly publicSubscriptionStillBlocked: true;
  readonly reviewSteps: readonly CommercialBetaPilotReviewStep[];
  readonly successCriteria: readonly string[];
  readonly failureSignals: readonly string[];
  readonly allowedReviewRecords: readonly string[];
  readonly blockedConversionClaims: readonly string[];
  readonly requiredApprovalsBeforeExpansion: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canReviewPilot: boolean;
    readonly reviewStepCount: number;
    readonly successCriteriaCount: number;
    readonly failureSignalCount: number;
    readonly blockedConversionClaimCount: number;
    readonly requiredApprovalCount: number;
    readonly forbiddenDataCount: number;
  };
}

export interface CommercialBetaExpansionApprovalStep {
  readonly id: CommercialBetaExpansionApprovalStepId;
  readonly label: string;
  readonly owner: string;
  readonly requiredBeforeExpansionApproval: true;
  readonly summary: string;
}

export interface CommercialBetaExpansionApprovalPacket {
  readonly marker: "COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1";
  readonly status: CommercialBetaExpansionApprovalStatus;
  readonly canRequestExpansionApproval: boolean;
  readonly sourcePilotReviewReady: boolean;
  readonly automaticExpansionAllowed: false;
  readonly productionClinicalTrafficAllowed: false;
  readonly realProviderActivationAllowed: false;
  readonly publicSubscriptionSaleAllowed: false;
  readonly approvalSteps: readonly CommercialBetaExpansionApprovalStep[];
  readonly allowedApprovalOutcomes: readonly string[];
  readonly blockedApprovalOutcomes: readonly string[];
  readonly requiredEvidence: readonly string[];
  readonly stopConditions: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canRequestExpansionApproval: boolean;
    readonly approvalStepCount: number;
    readonly allowedOutcomeCount: number;
    readonly blockedOutcomeCount: number;
    readonly requiredEvidenceCount: number;
    readonly stopConditionCount: number;
    readonly forbiddenDataCount: number;
  };
}

export interface CommercialPilotDailyOpsPacket {
  readonly marker: "COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1";
  readonly status: CommercialPilotDailyOpsStatus;
  readonly canRunPilotToday: boolean;
  readonly sourceControlledFirstUseReady: boolean;
  readonly supportReady: boolean;
  readonly channelReady: boolean;
  readonly credentialRotationComplete: boolean;
  readonly numberActiveConfirmed: boolean;
  readonly openIncidentRequiresReview: boolean;
  readonly dailyChecks: readonly string[];
  readonly pauseSignals: readonly string[];
  readonly allowedToday: readonly string[];
  readonly blockedToday: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canRunPilotToday: boolean;
    readonly dailyCheckCount: number;
    readonly pauseSignalCount: number;
    readonly blockedTodayCount: number;
    readonly forbiddenDataCount: number;
  };
}

export interface CommercialReadinessInput {
  readonly whatsappPilotReady: boolean;
  readonly whatsappSendEnabled: boolean;
  readonly landingPublished: boolean;
  readonly supportOwnerAssigned?: boolean;
  readonly manualTermsReady?: boolean;
  readonly netlifyPublicReleaseCheckPassed?: boolean;
  readonly credentialRotationComplete?: boolean;
  readonly numberActiveConfirmed?: boolean;
  readonly openIncidentRequiresReview?: boolean;
  readonly pilotActivationSteps?: Partial<Record<CommercialPilotActivationStepId, boolean>>;
  readonly authRuntimeReady: boolean;
  readonly organizationRuntimeReady: boolean;
  readonly trialRuntimeReady: boolean;
  readonly billingRuntimeReady: boolean;
  readonly persistenceRuntimeReady: boolean;
  readonly auditRuntimeReady: boolean;
  readonly legalClinicalApproved: boolean;
  readonly billingAccessDecision: BillingClinicalAccessDecision;
}

export interface CommercialReadinessSnapshot {
  readonly canSellClosedBeta: boolean;
  readonly canSellPublicSubscription: boolean;
  readonly recommendedSalesMotion: CommercialSalesMotion;
  readonly pilotActivation: CommercialPilotActivationSnapshot;
  readonly pilotHandoff: CommercialPilotHandoffPacket;
  readonly pilotDemoScript: CommercialPilotDemoScript;
  readonly scientificEvidenceSales: CommercialScientificEvidenceSalesPacket;
  readonly pilotQualification: CommercialPilotQualificationPacket;
  readonly betaOffer: CommercialBetaOfferPacket;
  readonly betaClose: CommercialBetaClosePacket;
  readonly betaInvite: CommercialBetaInvitePacket;
  readonly betaAssistedActivation: CommercialBetaAssistedActivationPacket;
  readonly betaPilotReview: CommercialBetaPilotReviewPacket;
  readonly betaExpansionApproval: CommercialBetaExpansionApprovalPacket;
  readonly pilotDailyOps: CommercialPilotDailyOpsPacket;
  readonly launchGoNoGoReport: Pick<
    LaunchGoNoGoReport,
    | "marker"
    | "target"
    | "decision"
    | "closedBetaManualSaleAllowed"
    | "publicSelfServiceSaleAllowed"
    | "clinicalProductionTrafficAllowed"
    | "mustAskUserBeforeCostCredentialProductionOrApproval"
    | "blockerCount"
    | "requiredExternalApprovals"
    | "operatingLimits"
  >;
  readonly summary: string;
  readonly gates: readonly CommercialReadinessGate[];
  readonly nextActions: readonly string[];
  readonly blockedPublicSaleReasons: readonly string[];
  readonly billingAccessDecision: Pick<
    BillingClinicalAccessDecision,
    | "allowed"
    | "reason"
    | "preserveHistory"
    | "allowBillingAccess"
    | "canViewHistory"
    | "canManageBilling"
    | "blockClinicalInteractions"
  >;
}
