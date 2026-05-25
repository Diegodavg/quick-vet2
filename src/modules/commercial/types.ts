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

export interface CommercialReadinessInput {
  readonly whatsappPilotReady: boolean;
  readonly whatsappSendEnabled: boolean;
  readonly landingPublished: boolean;
  readonly supportOwnerAssigned?: boolean;
  readonly manualTermsReady?: boolean;
  readonly netlifyPublicReleaseCheckPassed?: boolean;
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
