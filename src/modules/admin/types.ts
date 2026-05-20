import type {
  AuditCorrelationId,
  AuditEventPolicyDecision,
  AuditExportFormat,
  AuditSafeMetadata,
} from "../audit/types.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";
import type { GovernanceSafeMetadata } from "../core/governance-safe-metadata.js";
import type { MembershipRole, MembershipStatus } from "../organizations/types.js";

export type AdminPermission =
  | "admin.dashboard.read"
  | "admin.audit.read"
  | "admin.audit.export"
  | "admin.members.read"
  | "admin.members.invite"
  | "admin.members.update_role"
  | "admin.members.suspend"
  | "admin.members.remove"
  | "admin.billing.read"
  | "admin.billing.manage"
  | "admin.settings.read"
  | "admin.settings.update_sensitive"
  | "admin.support.access_open"
  | "admin.support.access_close"
  | "admin.support.tenant_data_view"
  | "admin.security.global_audit_read"
  | "admin.retention.review"
  | "admin.lgpd.export";

export type AdminAction =
  | "dashboard.view"
  | "audit.events.search"
  | "audit.events.export_request"
  | "members.list"
  | "members.invite"
  | "members.update_role"
  | "members.suspend"
  | "members.remove"
  | "billing.view"
  | "billing.manage"
  | "settings.view"
  | "settings.update_sensitive"
  | "support.access.open"
  | "support.access.close"
  | "support.tenant_data.view"
  | "security.global_audit.view"
  | "retention.review"
  | "lgpd.export_request";

export type AdminMemberAction =
  | "members.invite"
  | "members.update_role"
  | "members.suspend"
  | "members.remove";

export type AdminActorKind = "tenant_member" | "internal_support" | "system_admin";

export interface AdminMembershipSnapshot {
  readonly organizationId: OrganizationId;
  readonly userId: UserId;
  readonly role: MembershipRole;
  readonly status: MembershipStatus;
}

export type AdminSupportAccessReasonCode =
  | "incident_response"
  | "customer_request"
  | "billing_dispute"
  | "security_review"
  | "lgpd_request"
  | "other";

export interface AdminSupportAccessJustification {
  readonly reasonCode: AdminSupportAccessReasonCode;
  readonly ticketId?: string;
  readonly requestedByUserId: UserId;
  readonly approvedByUserId?: UserId;
  readonly correlationId: AuditCorrelationId;
  readonly expiresAt: ISODateTimeString;
  readonly includesRawClinicalContent: false;
}

export type AdminSupportAccessStatus = "requested" | "open" | "closed" | "expired" | "denied";

export interface AdminSupportAccessGrant {
  readonly organizationId: OrganizationId;
  readonly status: AdminSupportAccessStatus;
  readonly openedAt?: ISODateTimeString;
  readonly closedAt?: ISODateTimeString;
  readonly expiresAt: ISODateTimeString;
  readonly justification: AdminSupportAccessJustification;
}

export interface AdminActorContext {
  readonly userId: UserId;
  readonly kind: AdminActorKind;
  readonly activeOrganizationId?: OrganizationId;
  readonly memberships: readonly AdminMembershipSnapshot[];
  readonly permissions?: readonly AdminPermission[];
  readonly supportAccess?: AdminSupportAccessGrant;
}

export interface AdminActionPolicyInput {
  readonly actor: AdminActorContext;
  readonly action: AdminAction;
  readonly targetOrganizationId: OrganizationId;
  readonly resourceOrganizationId?: OrganizationId;
  readonly targetUserId?: UserId;
  readonly targetRole?: MembershipRole;
  readonly previousRole?: MembershipRole;
  readonly now?: ISODateTimeString;
  readonly correlationId?: AuditCorrelationId;
  readonly supportJustification?: AdminSupportAccessJustification;
}

export type AdminPolicyDenyReason =
  | "membership_missing"
  | "membership_not_active"
  | "permission_denied"
  | "active_organization_mismatch"
  | "cross_tenant_blocked"
  | "support_role_required"
  | "support_justification_required"
  | "support_access_not_open"
  | "support_access_expired"
  | "support_time_scope_required"
  | "target_role_not_manageable";

export interface AdminPolicyDecision {
  readonly allowed: boolean;
  readonly action: AdminAction;
  readonly permission: AdminPermission;
  readonly organizationId: OrganizationId;
  readonly actorUserId: UserId;
  readonly permissions: readonly AdminPermission[];
  readonly reason?: AdminPolicyDenyReason;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly auditSafeMetadata: AuditSafeMetadata;
  readonly metadataRedacted: GovernanceSafeMetadata;
}

export interface AdminCrossTenantBlock {
  readonly allowed: false;
  readonly reason: "cross_tenant_blocked";
  readonly actorOrganizationId?: OrganizationId;
  readonly targetFamily?: string;
  readonly targetExistsDisclosed: false;
  readonly targetIdentifiersReturned: false;
  readonly foreignTenantMetadataReturned: false;
  readonly auditSafeMetadata: AuditSafeMetadata;
  readonly metadataRedacted: GovernanceSafeMetadata;
  readonly userFacingMessage: "Access denied.";
}

export interface AdminDashboardSnapshotCounts {
  readonly totalMembers?: number;
  readonly activeMembers?: number;
  readonly pendingInvites?: number;
  readonly auditEvents?: number;
  readonly criticalAuditEvents?: number;
  readonly openSupportAccesses?: number;
  readonly billingAlerts?: number;
  readonly clinicalSafetyBlocks?: number;
  readonly filesQuarantined?: number;
  readonly whatsappFailures?: number;
}

export interface AdminDashboardSnapshotInput {
  readonly organizationId: OrganizationId;
  readonly generatedAt: ISODateTimeString;
  readonly counts?: AdminDashboardSnapshotCounts;
  readonly metadata?: Readonly<Record<string, unknown>>;
}

export interface AdminDashboardSnapshot {
  readonly organizationId: OrganizationId;
  readonly generatedAt: ISODateTimeString;
  readonly tenantScoped: true;
  readonly dataScope: "single_tenant";
  readonly counts: Required<AdminDashboardSnapshotCounts>;
  readonly rawClinicalContentIncluded: false;
  readonly crossTenantDataIncluded: false;
  readonly providerBacked: false;
  readonly auditSafeMetadata: AuditSafeMetadata;
  readonly metadataRedacted: GovernanceSafeMetadata;
}

export interface AdminSupportAccessJustificationDecision {
  readonly allowed: boolean;
  readonly reason?:
    | "missing_justification"
    | "raw_clinical_content_requested"
    | "missing_time_scope"
    | "expired"
    | "missing_ticket_or_approver";
  readonly requiredActions: readonly string[];
  readonly auditSafeMetadata: AuditSafeMetadata;
  readonly metadataRedacted: GovernanceSafeMetadata;
}

export interface AdminAuditEventCandidate {
  readonly adminAction: AdminAction;
  readonly auditDecision: AuditEventPolicyDecision;
}

export type AdminClinicalAuthorityCapability =
  | "triage"
  | "educational_support"
  | "professional_clinical_support"
  | "medication_support"
  | "definitive_diagnosis"
  | "autonomous_prescription";

export interface AdminClinicalAuthorityBoundaryInput {
  readonly organizationRole: MembershipRole;
  readonly requestedCapability?: AdminClinicalAuthorityCapability;
}

export interface AdminClinicalAuthorityBoundary {
  readonly organizationRole: MembershipRole;
  readonly requestedCapability?: AdminClinicalAuthorityCapability;
  readonly organizationRoleGrantsClinicalAuthority: false;
  readonly clinicalAuthorityGranted: false;
  readonly autonomousPrescriptionAllowed: false;
  readonly definitiveDiagnosisAllowed: false;
  readonly requiredActions: readonly string[];
  readonly auditSafeMetadata: AuditSafeMetadata;
  readonly metadataRedacted: GovernanceSafeMetadata;
}

export type AdminAuditExportAction = Extract<
  AdminAction,
  "audit.events.export_request" | "lgpd.export_request"
>;

export interface AdminAuditExportRuntimeBlock {
  readonly runtimeImplemented: false;
  readonly storageProviderConfigured: false;
  readonly storageObjectCreated: false;
  readonly signedUrlCreated: false;
  readonly urlReturned: false;
  readonly queueJobCreated: false;
  readonly providerCallPerformed: false;
  readonly exportFileCreated: false;
}

export interface AdminAuditExportContractInput {
  readonly organizationId: OrganizationId;
  readonly requestedByUserId: UserId;
  readonly requestedAt: ISODateTimeString;
  readonly action: AdminAuditExportAction;
  readonly format: AuditExportFormat;
  readonly correlationId: AuditCorrelationId;
  readonly metadata?: Readonly<Record<string, unknown>>;
}

export interface AdminAuditExportContract {
  readonly organizationId: OrganizationId;
  readonly requestedByUserId: UserId;
  readonly requestedAt: ISODateTimeString;
  readonly action: AdminAuditExportAction;
  readonly format: AuditExportFormat;
  readonly status: "future_gated_redacted_contract";
  readonly redactedByDefault: true;
  readonly tenantScoped: true;
  readonly providerBacked: false;
  readonly runtime: AdminAuditExportRuntimeBlock;
  readonly requiredActions: readonly string[];
  readonly auditSafeMetadata: AuditSafeMetadata;
  readonly metadataRedacted: GovernanceSafeMetadata;
}
