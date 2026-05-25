import type {
  Brand,
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";

export type BillingPlanCode = Brand<string, "BillingPlanCode">;
export type BillingSubscriptionId = Brand<string, "BillingSubscriptionId">;
export type BillingProviderCustomerId = Brand<string, "BillingProviderCustomerId">;
export type BillingProviderSubscriptionId = Brand<string, "BillingProviderSubscriptionId">;
export type BillingProviderPaymentId = Brand<string, "BillingProviderPaymentId">;
export type BillingProviderEventId = Brand<string, "BillingProviderEventId">;
export type BillingIdempotencyKey = Brand<string, "BillingIdempotencyKey">;

export type BillingProvider = "mercado_pago";
export type BillingCurrency = "BRL";
export type BillingInterval = "monthly" | "annual";

export type BillingSubscriptionStatus =
  | "trialing"
  | "pending_subscription"
  | "active"
  | "past_due"
  | "blocked"
  | "canceled";

export type BillingTrialStatus =
  | "not_started"
  | "active"
  | "expired_by_days"
  | "expired_by_messages"
  | "converted"
  | "canceled";

export type BillingPlanFeature =
  | "whatsapp_clinical_intake"
  | "clinical_triage"
  | "rag_evidence_support"
  | "file_uploads"
  | "audit_history"
  | "multi_user_organization"
  | "billing_management";

export type BillingProviderEventAction =
  | "payment_approved"
  | "payment_rejected"
  | "payment_pending"
  | "subscription_active"
  | "subscription_past_due"
  | "subscription_blocked"
  | "subscription_canceled"
  | "subscription_updated"
  | "webhook_unknown";

export type BillingProviderPaymentStatus =
  | "approved"
  | "authorized"
  | "pending"
  | "in_process"
  | "rejected"
  | "canceled"
  | "refunded"
  | "charged_back"
  | "unknown";

export type BillingWebhookSignatureState =
  | "present_unverified_contract_only"
  | "missing_contract_only"
  | "not_applicable_contract_only";

export type BillingIdempotencyDecisionStatus =
  | "new"
  | "duplicate"
  | "processed"
  | "ignored";

export type BillingClinicalAccessReason =
  | "subscription_active"
  | "trial_active"
  | "trial_not_started"
  | "trial_expired_by_days"
  | "trial_expired_by_messages"
  | "subscription_pending"
  | "subscription_past_due"
  | "subscription_blocked"
  | "subscription_canceled"
  | "subscription_missing";

export type BillingStateTransitionOutcome =
  | "activated"
  | "pending_subscription"
  | "past_due"
  | "blocked"
  | "canceled"
  | "updated"
  | "no_change"
  | "duplicate_ignored"
  | "stale_ignored";

export type BillingAuditSafeMetadataValue = string | number | boolean | null;
export type BillingAuditSafeMetadata = Readonly<Record<string, BillingAuditSafeMetadataValue>>;

export interface BillingPlanLimits {
  readonly maxOrganizationMembers?: number;
  readonly includedClinicalInteractions?: number;
  readonly includedFileUploads?: number;
  readonly storageMb?: number;
}

export interface BillingPlan {
  readonly code: BillingPlanCode;
  readonly displayName: string;
  readonly provider: BillingProvider;
  readonly interval: BillingInterval;
  readonly currency: BillingCurrency;
  readonly amountCents: number;
  readonly limits: BillingPlanLimits;
  readonly features: readonly BillingPlanFeature[];
  readonly active: boolean;
  readonly auditSafeMetadata: BillingAuditSafeMetadata;
}

export interface BillingTrialLimits {
  readonly maxDays: number;
  readonly maxCountedMessages: number;
}

export interface BillingTrialSnapshot {
  readonly organizationId: OrganizationId;
  readonly status: BillingTrialStatus;
  readonly startedAt?: ISODateTimeString;
  readonly expiresAt?: ISODateTimeString;
  readonly expiredAt?: ISODateTimeString;
  readonly convertedAt?: ISODateTimeString;
  readonly dayLimit: number;
  readonly messageLimit: number;
  readonly countedMessages: number;
  readonly lastConsumedAt?: ISODateTimeString;
  readonly auditSafeMetadata?: BillingAuditSafeMetadata;
}

export interface BillingTrialEvaluation {
  readonly status: BillingTrialStatus;
  readonly active: boolean;
  readonly daysUsed: number;
  readonly countedMessages: number;
  readonly countedMessagesRemaining: number;
  readonly expiresAt?: ISODateTimeString;
  readonly auditSafeMetadata: BillingAuditSafeMetadata;
}

export interface BillingSubscriptionSnapshot {
  readonly id?: BillingSubscriptionId;
  readonly organizationId: OrganizationId;
  readonly provider: BillingProvider;
  readonly providerSubscriptionId?: BillingProviderSubscriptionId;
  readonly providerCustomerId?: BillingProviderCustomerId;
  readonly planCode: BillingPlanCode;
  readonly status: BillingSubscriptionStatus;
  readonly currency: BillingCurrency;
  readonly amountCents?: number;
  readonly currentPeriodStart?: ISODateTimeString;
  readonly currentPeriodEnd?: ISODateTimeString;
  readonly trialEndsAt?: ISODateTimeString;
  readonly canceledAt?: ISODateTimeString;
  readonly pastDueAt?: ISODateTimeString;
  readonly blockedAt?: ISODateTimeString;
  readonly lastPaymentApprovedAt?: ISODateTimeString;
  readonly auditSafeMetadata?: BillingAuditSafeMetadata;
}

export interface BillingWebhookEnvelope {
  readonly provider: BillingProvider;
  readonly providerEventId: BillingProviderEventId;
  readonly idempotencyKey: BillingIdempotencyKey;
  readonly eventType: string;
  readonly receivedAt: ISODateTimeString;
  readonly occurredAt?: ISODateTimeString;
  readonly providerSubscriptionId?: BillingProviderSubscriptionId;
  readonly providerPaymentId?: BillingProviderPaymentId;
  readonly signatureState: BillingWebhookSignatureState;
  readonly deliveryAttempt?: number;
  readonly auditSafeMetadata: BillingAuditSafeMetadata;
}

export interface BillingProviderEvent {
  readonly provider: BillingProvider;
  readonly providerEventId: BillingProviderEventId;
  readonly idempotencyKey: BillingIdempotencyKey;
  readonly action: BillingProviderEventAction;
  readonly eventType: string;
  readonly receivedAt: ISODateTimeString;
  readonly occurredAt?: ISODateTimeString;
  readonly organizationId?: OrganizationId;
  readonly actorUserId?: UserId;
  readonly providerSubscriptionId?: BillingProviderSubscriptionId;
  readonly providerPaymentId?: BillingProviderPaymentId;
  readonly providerPaymentStatus?: BillingProviderPaymentStatus;
  readonly planCode?: BillingPlanCode;
  readonly amountCents?: number;
  readonly currency?: BillingCurrency;
  readonly auditSafeMetadata: BillingAuditSafeMetadata;
}

export interface BillingIdempotencyDecision {
  readonly key: BillingIdempotencyKey;
  readonly status: BillingIdempotencyDecisionStatus;
  readonly providerEventId: BillingProviderEventId;
  readonly reason: string;
  readonly auditSafeMetadata: BillingAuditSafeMetadata;
}

export interface BillingClinicalAccessDecision {
  readonly allowed: boolean;
  readonly reason: BillingClinicalAccessReason;
  readonly subscriptionStatus?: BillingSubscriptionStatus;
  readonly trialStatus: BillingTrialStatus;
  readonly preserveHistory: true;
  readonly allowBillingAccess: true;
  readonly canViewHistory: true;
  readonly canManageBilling: true;
  readonly blockClinicalInteractions: boolean;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly auditSafeMetadata: BillingAuditSafeMetadata;
}

export interface BillingProviderEventApplication {
  readonly accepted: boolean;
  readonly outcome: BillingStateTransitionOutcome;
  readonly idempotency: BillingIdempotencyDecision;
  readonly event: BillingProviderEvent;
  readonly previousSubscription: BillingSubscriptionSnapshot;
  readonly nextSubscription: BillingSubscriptionSnapshot;
  readonly previousTrial: BillingTrialSnapshot;
  readonly nextTrial: BillingTrialSnapshot;
  readonly accessDecision: BillingClinicalAccessDecision;
  readonly auditSafeMetadata: BillingAuditSafeMetadata;
}
