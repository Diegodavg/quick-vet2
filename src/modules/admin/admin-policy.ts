import {
  createAuditSafeMetadata,
  evaluateAuditEventPolicy,
  mergeAuditSafeMetadata,
} from "../audit/audit-policy.js";
import type { AuditEventAction, AuditSafeMetadata, AuditTargetType } from "../audit/types.js";
import { createGovernanceSafeMetadata } from "../core/governance-safe-metadata.js";
import { evaluateTenantScopedReferenceHash } from "../core/tenant-scoped-hash.js";
import type { MembershipRole } from "../organizations/types.js";
import type {
  AdminAction,
  AdminActionPolicyInput,
  AdminActorContext,
  AdminAuditEventCandidate,
  AdminAuditExportContract,
  AdminAuditExportContractInput,
  AdminCrossTenantBlock,
  AdminClinicalAuthorityBoundary,
  AdminClinicalAuthorityBoundaryInput,
  AdminDashboardSnapshot,
  AdminDashboardSnapshotCounts,
  AdminDashboardSnapshotInput,
  AdminMemberAction,
  AdminPermission,
  AdminPolicyDecision,
  AdminPolicyDenyReason,
  AdminSupportAccessJustification,
  AdminSupportAccessJustificationDecision,
} from "./types.js";

export const PROVIDER_FREE_ADMIN_BOUNDARY = {
  databaseRequired: false,
  prismaClientRequired: false,
  authProviderRequired: false,
  externalApiRequired: false,
  realDataRequired: false,
  deterministicOnly: true,
} as const;

export const ADMIN_PROVIDER_FREE_EXPORT_RUNTIME = {
  runtimeImplemented: false,
  storageProviderConfigured: false,
  storageObjectCreated: false,
  signedUrlCreated: false,
  urlReturned: false,
  queueJobCreated: false,
  providerCallPerformed: false,
  exportFileCreated: false,
} as const;

export const ADMIN_SUPPORT_TICKET_SALT_VERSION = "provider_free_support_ticket_v1";
export const ADMIN_SUPPORT_TICKET_PROVIDER_FREE_SALT =
  "quick-vet-provider-free-support-ticket-contract";

export const ADMIN_ROLE_PERMISSIONS = {
  owner: [
    "admin.dashboard.read",
    "admin.audit.read",
    "admin.audit.export",
    "admin.members.read",
    "admin.members.invite",
    "admin.members.update_role",
    "admin.members.suspend",
    "admin.members.remove",
    "admin.billing.read",
    "admin.billing.manage",
    "admin.settings.read",
    "admin.settings.update_sensitive",
    "admin.retention.review",
    "admin.lgpd.export",
  ],
  admin: [
    "admin.dashboard.read",
    "admin.audit.read",
    "admin.members.read",
    "admin.members.invite",
    "admin.members.update_role",
    "admin.members.suspend",
    "admin.members.remove",
    "admin.billing.read",
    "admin.settings.read",
  ],
  clinician: [],
  attendant: [],
  student: [],
  viewer: [],
} as const satisfies Record<MembershipRole, readonly AdminPermission[]>;

export const ADMIN_ACTION_PERMISSIONS = {
  "dashboard.view": "admin.dashboard.read",
  "audit.events.search": "admin.audit.read",
  "audit.events.export_request": "admin.audit.export",
  "members.list": "admin.members.read",
  "members.invite": "admin.members.invite",
  "members.update_role": "admin.members.update_role",
  "members.suspend": "admin.members.suspend",
  "members.remove": "admin.members.remove",
  "billing.view": "admin.billing.read",
  "billing.manage": "admin.billing.manage",
  "settings.view": "admin.settings.read",
  "settings.update_sensitive": "admin.settings.update_sensitive",
  "support.access.open": "admin.support.access_open",
  "support.access.close": "admin.support.access_close",
  "support.tenant_data.view": "admin.support.tenant_data_view",
  "security.global_audit.view": "admin.security.global_audit_read",
  "retention.review": "admin.retention.review",
  "lgpd.export_request": "admin.lgpd.export",
} as const satisfies Record<AdminAction, AdminPermission>;

export const ADMIN_SUPPORT_JUSTIFICATION_REQUIRED_ACTIONS = [
  "audit.events.search",
  "audit.events.export_request",
  "dashboard.view",
  "support.access.open",
  "support.access.close",
  "support.tenant_data.view",
  "security.global_audit.view",
  "retention.review",
  "lgpd.export_request",
] as const satisfies readonly AdminAction[];

const MEMBER_ACTIONS = [
  "members.invite",
  "members.update_role",
  "members.suspend",
  "members.remove",
] as const satisfies readonly AdminMemberAction[];

const SUPPORT_ACCESS_ACTIONS = [
  "support.access.open",
  "support.access.close",
  "support.tenant_data.view",
] as const satisfies readonly AdminAction[];

export function evaluateAdminActionPolicy(
  input: AdminActionPolicyInput,
): AdminPolicyDecision {
  const permission = resolveAdminActionPermission(input.action);

  if (input.resourceOrganizationId && input.resourceOrganizationId !== input.targetOrganizationId) {
    return denyAdminAction(input, permission, "cross_tenant_blocked", [], [
      "Stop the request and audit security.cross_tenant_blocked with minimized metadata.",
    ]);
  }

  if (
    input.actor.kind === "tenant_member" &&
    input.actor.activeOrganizationId &&
    input.actor.activeOrganizationId !== input.targetOrganizationId
  ) {
    return denyAdminAction(input, permission, "cross_tenant_blocked", [], [
      "Stop the request and audit security.cross_tenant_blocked with minimized metadata.",
    ]);
  }

  const permissions = resolveActorAdminPermissions(input.actor, input.targetOrganizationId);

  if (isSupportAccessAction(input.action) && input.actor.kind !== "internal_support") {
    return denyAdminAction(input, permission, "support_role_required", permissions, [
      "Use an internal support actor for support access flows.",
    ]);
  }

  if (input.actor.kind === "tenant_member") {
    const membership = findAdminMembership(input.actor, input.targetOrganizationId);

    if (!membership) {
      return denyAdminAction(input, permission, "membership_missing", permissions, [
        "Create or approve an active membership for this organization.",
      ]);
    }

    if (membership.status !== "active") {
      return denyAdminAction(input, permission, "membership_not_active", permissions, [
        "Reactivate the membership before granting admin access.",
      ]);
    }

    if (input.targetRole && !canTenantRoleManageRole(membership.role, input.targetRole)) {
      return denyAdminAction(input, permission, "target_role_not_manageable", permissions, [
        "Only owners can manage owner/admin roles; admins can manage non-owner and non-admin roles.",
      ]);
    }
  }

  if (!permissions.includes(permission)) {
    return denyAdminAction(input, permission, "permission_denied", permissions, [
      "Grant the explicit admin permission before this action is allowed.",
    ]);
  }

  if (requiresSupportJustification(input.actor, input.action)) {
    const justificationDecision = evaluateSupportAccessJustification({
      justification: input.supportJustification ?? input.actor.supportAccess?.justification,
      now: input.now,
      requireTicketOrApprover: input.actor.kind !== "tenant_member",
      organizationId: input.targetOrganizationId,
    });

    if (!justificationDecision.allowed) {
      return denyAdminAction(
        input,
        permission,
        "support_justification_required",
        permissions,
        justificationDecision.requiredActions,
        justificationDecision.auditSafeMetadata,
      );
    }
  }

  if (requiresOpenSupportAccess(input.actor, input.action)) {
    const supportAccessDecision = evaluateOpenSupportAccess(input);

    if (!supportAccessDecision.allowed) {
      return supportAccessDecision;
    }
  }

  return {
    allowed: true,
    action: input.action,
    permission,
    organizationId: input.targetOrganizationId,
    actorUserId: input.actor.userId,
    permissions,
    requiredActions: [],
    limitations: buildAdminLimitations(input),
    auditSafeMetadata: buildAdminAuditSafeMetadata(input, permission, "allowed"),
    metadataRedacted: buildAdminGovernanceSafeMetadata(input, permission, "allowed"),
  };
}

export function buildAdminDashboardSnapshot(
  input: AdminDashboardSnapshotInput,
): AdminDashboardSnapshot {
  return {
    organizationId: input.organizationId,
    generatedAt: input.generatedAt,
    tenantScoped: true,
    dataScope: "single_tenant",
    counts: normalizeDashboardCounts(input.counts),
    rawClinicalContentIncluded: false,
    crossTenantDataIncluded: false,
    providerBacked: false,
    auditSafeMetadata: mergeAuditSafeMetadata(createAuditSafeMetadata(input.metadata), {
      outcome: "dashboard_snapshot",
      targetFamily: "admin_dashboard",
    }),
    metadataRedacted: createGovernanceSafeMetadata({
      ...input.metadata,
      surface: "admin_dashboard",
      organizationId: input.organizationId,
      outcome: "dashboard_snapshot",
      targetFamily: "admin_dashboard",
      tenantScoped: true,
      dataScope: "single_tenant",
      rawClinicalContentIncluded: false,
      crossTenantDataIncluded: false,
      providerBacked: false,
      realDataRequired: false,
    }),
  };
}

export function createAdminAuditSafeMetadata(
  metadata: Readonly<Record<string, unknown>> = {},
): AuditSafeMetadata {
  return createAuditSafeMetadata(metadata);
}

export function buildAdminClinicalAuthorityBoundary(
  input: AdminClinicalAuthorityBoundaryInput,
): AdminClinicalAuthorityBoundary {
  return {
    organizationRole: input.organizationRole,
    requestedCapability: input.requestedCapability,
    organizationRoleGrantsClinicalAuthority: false,
    clinicalAuthorityGranted: false,
    autonomousPrescriptionAllowed: false,
    definitiveDiagnosisAllowed: false,
    requiredActions: [
      "Validate the user's clinical profile and capability-specific guardrails outside the admin role contract.",
    ],
    auditSafeMetadata: createAdminAuditSafeMetadata({
      reasonCode: "organization_role_not_clinical_authority",
      targetFamily: "clinical_authority",
      oldRole: input.organizationRole,
      newRole: input.organizationRole,
    }),
    metadataRedacted: createGovernanceSafeMetadata({
      surface: "clinical_authority",
      outcome: "denied",
      reasonCode: "organization_role_not_clinical_authority",
      targetFamily: "clinical_authority",
      rawClinicalContentIncluded: false,
      clinicalContentIncluded: false,
      providerBacked: false,
      realDataRequired: false,
    }),
  };
}

export function buildAdminAuditExportContract(
  input: AdminAuditExportContractInput,
): AdminAuditExportContract {
  return {
    organizationId: input.organizationId,
    requestedByUserId: input.requestedByUserId,
    requestedAt: input.requestedAt,
    action: input.action,
    format: input.format,
    status: "future_gated_redacted_contract",
    redactedByDefault: true,
    tenantScoped: true,
    providerBacked: false,
    runtime: ADMIN_PROVIDER_FREE_EXPORT_RUNTIME,
    requiredActions: [
      "Keep export as a redacted future contract until storage, queue, URL issuance, retention, and authorization ADRs are approved.",
      "Audit the export request with minimized metadata before any future provider-backed job is connected.",
    ],
    auditSafeMetadata: mergeAuditSafeMetadata(createAdminAuditSafeMetadata(input.metadata), {
      adminAction: input.action,
      targetFamily: "data_export",
      exportFormat: input.format,
      correlationId: input.correlationId,
      outcome: "future_gated",
    }),
    metadataRedacted: createGovernanceSafeMetadata({
      ...input.metadata,
      surface: "future_export_manifest",
      action: input.action,
      organizationId: input.organizationId,
      actorUserId: input.requestedByUserId,
      correlationId: input.correlationId,
      outcome: "future_gated",
      targetFamily: "data_export",
      exportFormat: input.format,
      redactedByDefault: true,
      tenantScoped: true,
      providerBacked: false,
      exportRuntimeImplemented: false,
      storageObjectCreated: false,
      signedUrlCreated: false,
      queueJobCreated: false,
      providerCallPerformed: false,
      rawClinicalContentIncluded: false,
      clinicalContentIncluded: false,
      rawPayloadIncluded: false,
      promptIncluded: false,
      paymentDataIncluded: false,
      secretIncluded: false,
      urlIncluded: false,
      realDataRequired: false,
    }),
  };
}

export function evaluateSupportAccessJustification(input: {
  readonly justification?: AdminSupportAccessJustification;
  readonly now?: AdminActionPolicyInput["now"];
  readonly requireTicketOrApprover?: boolean;
  readonly organizationId?: AdminActionPolicyInput["targetOrganizationId"];
}): AdminSupportAccessJustificationDecision {
  const justification = input.justification;

  if (!justification) {
    return {
      allowed: false,
      reason: "missing_justification",
      requiredActions: ["Provide an explicit support access justification and correlation id."],
      auditSafeMetadata: createAuditSafeMetadata({
        reasonCode: "missing_support_justification",
      }),
      metadataRedacted: createGovernanceSafeMetadata({
        surface: "support_access",
        outcome: "denied",
        reasonCode: "missing_support_justification",
        rawClinicalContentIncluded: false,
        clinicalContentIncluded: false,
      }),
    };
  }

  if (justification.includesRawClinicalContent) {
    return {
      allowed: false,
      reason: "raw_clinical_content_requested",
      requiredActions: ["Support access contracts must not request raw clinical content by default."],
      auditSafeMetadata: buildSupportJustificationMetadata({
        justification,
        reasonCode: "raw_clinical_content_requested",
        organizationId: input.organizationId,
      }),
      metadataRedacted: buildSupportJustificationGovernanceMetadata(
        justification,
        "raw_clinical_content_requested",
        "denied",
        input.organizationId,
      ),
    };
  }

  if (!justification.expiresAt || !isValidDateTime(justification.expiresAt)) {
    return {
      allowed: false,
      reason: "missing_time_scope",
      requiredActions: ["Provide a valid expiration timestamp for time-bounded support access."],
      auditSafeMetadata: buildSupportJustificationMetadata({
        justification,
        reasonCode: "support_time_scope_required",
        organizationId: input.organizationId,
      }),
      metadataRedacted: buildSupportJustificationGovernanceMetadata(
        justification,
        "support_time_scope_required",
        "denied",
        input.organizationId,
      ),
    };
  }

  if (input.now && justification.expiresAt && isAtOrBefore(justification.expiresAt, input.now)) {
    return {
      allowed: false,
      reason: "expired",
      requiredActions: ["Create a new time-bounded support access justification."],
      auditSafeMetadata: buildSupportJustificationMetadata({
        justification,
        reasonCode: "support_justification_expired",
        organizationId: input.organizationId,
      }),
      metadataRedacted: buildSupportJustificationGovernanceMetadata(
        justification,
        "support_justification_expired",
        "denied",
        input.organizationId,
      ),
    };
  }

  if (input.requireTicketOrApprover && !justification.ticketId && !justification.approvedByUserId) {
    return {
      allowed: false,
      reason: "missing_ticket_or_approver",
      requiredActions: ["Attach a support ticket id or explicit approver before internal support access."],
      auditSafeMetadata: buildSupportJustificationMetadata({
        justification,
        reasonCode: "missing_ticket_or_approver",
        organizationId: input.organizationId,
      }),
      metadataRedacted: buildSupportJustificationGovernanceMetadata(
        justification,
        "missing_ticket_or_approver",
        "denied",
        input.organizationId,
      ),
    };
  }

  return {
    allowed: true,
    requiredActions: [],
    auditSafeMetadata: buildSupportJustificationMetadata({
      justification,
      reasonCode: "support_justification_accepted",
      organizationId: input.organizationId,
    }),
    metadataRedacted: buildSupportJustificationGovernanceMetadata(
      justification,
      "support_justification_accepted",
      "allowed",
      input.organizationId,
    ),
  };
}

export function buildAdminAuditEventCandidate(input: {
  readonly policy: AdminPolicyDecision;
  readonly occurredAt: NonNullable<AdminActionPolicyInput["now"]>;
  readonly correlationId?: AdminActionPolicyInput["correlationId"];
  readonly metadata?: Readonly<Record<string, unknown>>;
}): AdminAuditEventCandidate {
  const auditAction = resolveAdminAuditAction(input.policy);
  const auditDecision = evaluateAuditEventPolicy({
    action: auditAction,
    occurredAt: input.occurredAt,
    organizationId: input.policy.organizationId,
    actorUserId: input.policy.actorUserId,
    outcome: input.policy.allowed ? "success" : "denied",
    reasonCode: input.policy.reason,
    correlationId: input.correlationId,
    target: {
      type: resolveAdminAuditTargetType(input.policy.action),
      organizationId: input.policy.organizationId,
    },
    metadata: {
      ...input.metadata,
      ...input.policy.auditSafeMetadata,
      adminAction: input.policy.action,
      permission: input.policy.permission,
      reasonCode: input.policy.reason,
      outcome: input.policy.allowed ? "success" : "denied",
    },
  });

  return {
    adminAction: input.policy.action,
    auditDecision,
  };
}

export function buildAdminCrossTenantBlock(input: {
  readonly actorOrganizationId?: AdminActionPolicyInput["targetOrganizationId"];
  readonly targetFamily?: string;
}): AdminCrossTenantBlock {
  return {
    allowed: false,
    reason: "cross_tenant_blocked",
    actorOrganizationId: input.actorOrganizationId,
    targetFamily: input.targetFamily,
    targetExistsDisclosed: false,
    targetIdentifiersReturned: false,
    foreignTenantMetadataReturned: false,
    userFacingMessage: "Access denied.",
    auditSafeMetadata: createAuditSafeMetadata({
      reasonCode: "cross_tenant_blocked",
      outcome: "blocked",
      targetFamily: input.targetFamily,
    }),
    metadataRedacted: createGovernanceSafeMetadata({
      surface: "admin_cross_tenant_block",
      outcome: "blocked",
      reasonCode: "cross_tenant_blocked",
      targetFamily: input.targetFamily,
      organizationId: input.actorOrganizationId,
      tenantScoped: true,
      targetExistsDisclosed: false,
      foreignTenantMetadataReturned: false,
      crossTenantDataIncluded: false,
      rawClinicalContentIncluded: false,
      clinicalContentIncluded: false,
      providerBacked: false,
      realDataRequired: false,
    }),
  };
}

export function resolveAdminActionPermission(action: AdminAction): AdminPermission {
  return ADMIN_ACTION_PERMISSIONS[action];
}

export function getAdminPermissionsForRole(role: MembershipRole): readonly AdminPermission[] {
  return ADMIN_ROLE_PERMISSIONS[role];
}

export function isAdminMemberAction(action: AdminAction): action is AdminMemberAction {
  return (MEMBER_ACTIONS as readonly string[]).includes(action);
}

export function isSupportAccessAction(action: AdminAction): boolean {
  return (SUPPORT_ACCESS_ACTIONS as readonly AdminAction[]).includes(action);
}

export function canTenantRoleManageRole(
  actorRole: MembershipRole,
  targetRole: MembershipRole,
): boolean {
  if (actorRole === "owner") {
    return true;
  }

  if (actorRole === "admin") {
    return targetRole !== "owner" && targetRole !== "admin";
  }

  return false;
}

function resolveActorAdminPermissions(
  actor: AdminActorContext,
  organizationId: AdminActionPolicyInput["targetOrganizationId"],
): readonly AdminPermission[] {
  if (actor.kind !== "tenant_member") {
    return actor.permissions ?? [];
  }

  const membership = findAdminMembership(actor, organizationId);

  return membership ? getAdminPermissionsForRole(membership.role) : [];
}

function findAdminMembership(
  actor: AdminActorContext,
  organizationId: AdminActionPolicyInput["targetOrganizationId"],
) {
  return actor.memberships.find(
    (membership) => membership.organizationId === organizationId && membership.userId === actor.userId,
  );
}

function requiresSupportJustification(actor: AdminActorContext, action: AdminAction): boolean {
  if (actor.kind === "tenant_member") {
    return false;
  }

  return (ADMIN_SUPPORT_JUSTIFICATION_REQUIRED_ACTIONS as readonly AdminAction[]).includes(action);
}

function requiresOpenSupportAccess(actor: AdminActorContext, action: AdminAction): boolean {
  return actor.kind === "internal_support" && action === "support.tenant_data.view";
}

function evaluateOpenSupportAccess(input: AdminActionPolicyInput): AdminPolicyDecision {
  const permission = resolveAdminActionPermission(input.action);
  const permissions = resolveActorAdminPermissions(input.actor, input.targetOrganizationId);
  const supportAccess = input.actor.supportAccess;

  if (!supportAccess || supportAccess.organizationId !== input.targetOrganizationId || supportAccess.status !== "open") {
    return denyAdminAction(input, permission, "support_access_not_open", permissions, [
      "Open time-bounded support access before viewing tenant support data.",
    ]);
  }

  const expiresAt = supportAccess.expiresAt;

  if (!expiresAt || !isValidDateTime(expiresAt)) {
    return denyAdminAction(input, permission, "support_time_scope_required", permissions, [
      "Support access must include a valid expiration timestamp before tenant data is viewed.",
    ]);
  }

  if (input.now && isAtOrBefore(expiresAt, input.now)) {
    return denyAdminAction(input, permission, "support_access_expired", permissions, [
      "Renew support access before continuing.",
    ]);
  }

  return {
    allowed: true,
    action: input.action,
    permission,
    organizationId: input.targetOrganizationId,
    actorUserId: input.actor.userId,
    permissions,
    requiredActions: [],
    limitations: buildAdminLimitations(input),
    auditSafeMetadata: buildAdminAuditSafeMetadata(input, permission, "allowed"),
    metadataRedacted: buildAdminGovernanceSafeMetadata(input, permission, "allowed"),
  };
}

function denyAdminAction(
  input: AdminActionPolicyInput,
  permission: AdminPermission,
  reason: AdminPolicyDenyReason,
  permissions: readonly AdminPermission[],
  requiredActions: readonly string[],
  metadata = createAuditSafeMetadata({ reasonCode: reason }),
): AdminPolicyDecision {
  return {
    allowed: false,
    action: input.action,
    permission,
    organizationId: resolveDecisionOrganizationId(input, reason),
    actorUserId: input.actor.userId,
    permissions,
    reason,
    requiredActions,
    limitations: ["Admin policy denies by default when tenant scope, permission, or justification is incomplete."],
    auditSafeMetadata: mergeAuditSafeMetadata(
      metadata,
      buildAdminAuditSafeMetadata(input, permission, "denied"),
      {
        reasonCode: reason,
      },
    ),
    metadataRedacted: buildAdminGovernanceSafeMetadata(input, permission, "denied", reason),
  };
}

function resolveDecisionOrganizationId(
  input: AdminActionPolicyInput,
  reason: AdminPolicyDenyReason,
): AdminActionPolicyInput["targetOrganizationId"] {
  if (reason === "cross_tenant_blocked" && input.actor.activeOrganizationId) {
    return input.actor.activeOrganizationId;
  }

  if (
    reason === "cross_tenant_blocked" &&
    input.actor.supportAccess?.organizationId &&
    input.actor.supportAccess.organizationId !== input.targetOrganizationId
  ) {
    return input.actor.supportAccess.organizationId;
  }

  return input.targetOrganizationId;
}

function buildAdminAuditSafeMetadata(
  input: AdminActionPolicyInput,
  permission: AdminPermission,
  outcome: "allowed" | "denied",
) {
  const supportTicketId =
    input.supportJustification?.ticketId ?? input.actor.supportAccess?.justification.ticketId;

  return createAuditSafeMetadata({
    adminAction: input.action,
    permission,
    outcome,
    oldRole: input.previousRole,
    newRole: input.targetRole,
    targetFamily: resolveAdminTargetFamily(input.action),
    supportAccessReasonCode: input.supportJustification?.reasonCode ?? input.actor.supportAccess?.justification.reasonCode,
    supportTicketIdPresent: Boolean(supportTicketId),
    supportTicketIdHash: buildSupportTicketHash({
      organizationId: input.targetOrganizationId,
      ticketId: supportTicketId,
    }),
    correlationId: input.correlationId,
  });
}

function buildSupportJustificationMetadata(input: {
  readonly justification: AdminSupportAccessJustification;
  readonly reasonCode: string;
  readonly organizationId?: AdminActionPolicyInput["targetOrganizationId"];
}) {
  return createAuditSafeMetadata({
    reasonCode: input.reasonCode,
    supportAccessReasonCode: input.justification.reasonCode,
    supportTicketIdPresent: Boolean(input.justification.ticketId),
    supportTicketIdHash: buildSupportTicketHash({
      organizationId: input.organizationId,
      ticketId: input.justification.ticketId,
    }),
    correlationId: input.justification.correlationId,
  });
}

function buildAdminGovernanceSafeMetadata(
  input: AdminActionPolicyInput,
  permission: AdminPermission,
  outcome: "allowed" | "denied",
  reasonCode?: AdminPolicyDenyReason,
) {
  const supportTicketId =
    input.supportJustification?.ticketId ?? input.actor.supportAccess?.justification.ticketId;

  return createGovernanceSafeMetadata({
    surface: resolveAdminGovernanceSurface(input.action),
    action: input.action,
    permission,
    outcome,
    reasonCode,
    organizationId: resolveDecisionOrganizationId(input, reasonCode ?? "permission_denied"),
    actorUserId: input.actor.userId,
    correlationId: input.correlationId,
    targetFamily: resolveAdminTargetFamily(input.action),
    tenantScoped: true,
    supportAccessReasonCode: input.supportJustification?.reasonCode ?? input.actor.supportAccess?.justification.reasonCode,
    supportTicketIdPresent: Boolean(supportTicketId),
    supportTicketIdHash: buildSupportTicketHash({
      organizationId: input.targetOrganizationId,
      ticketId: supportTicketId,
    }),
    supportGrantStatus: input.actor.supportAccess?.status,
    expiresAtPresent: Boolean(input.actor.supportAccess?.expiresAt ?? input.supportJustification?.expiresAt),
    timeScoped: Boolean(input.actor.supportAccess?.expiresAt ?? input.supportJustification?.expiresAt),
    rawClinicalContentIncluded: false,
    clinicalContentIncluded: false,
    rawPayloadIncluded: false,
    promptIncluded: false,
    paymentDataIncluded: false,
    secretIncluded: false,
    urlIncluded: false,
    crossTenantDataIncluded: false,
    providerBacked: false,
    realDataRequired: false,
  });
}

function buildSupportJustificationGovernanceMetadata(
  justification: AdminSupportAccessJustification,
  reasonCode: string,
  outcome: "allowed" | "denied",
  organizationId?: AdminActionPolicyInput["targetOrganizationId"],
) {
  return createGovernanceSafeMetadata({
    surface: "support_access",
    outcome,
    reasonCode,
    supportAccessReasonCode: justification.reasonCode,
    supportTicketIdPresent: Boolean(justification.ticketId),
    supportTicketIdHash: buildSupportTicketHash({
      organizationId,
      ticketId: justification.ticketId,
    }),
    correlationId: justification.correlationId,
    expiresAtPresent: Boolean(justification.expiresAt),
    timeScoped: Boolean(justification.expiresAt),
    rawClinicalContentIncluded: false,
    clinicalContentIncluded: false,
    rawPayloadIncluded: false,
    promptIncluded: false,
    secretIncluded: false,
    urlIncluded: false,
    providerBacked: false,
    realDataRequired: false,
  });
}

function buildSupportTicketHash(input: {
  readonly organizationId?: AdminActionPolicyInput["targetOrganizationId"];
  readonly ticketId?: string;
}): string | undefined {
  if (!input.organizationId || !input.ticketId) {
    return undefined;
  }

  const decision = evaluateTenantScopedReferenceHash({
    organizationId: input.organizationId,
    referenceKind: "support_ticket",
    rawReference: input.ticketId,
    saltVersion: ADMIN_SUPPORT_TICKET_SALT_VERSION,
    saltMaterial: ADMIN_SUPPORT_TICKET_PROVIDER_FREE_SALT,
  });

  return decision.allowed ? decision.hash.value : undefined;
}

function buildAdminLimitations(input: AdminActionPolicyInput): readonly string[] {
  const limitations: string[] = [
    "Admin contracts expose counts, statuses, ids, and reason codes only; raw clinical content is excluded.",
  ];

  if (input.actor.kind !== "tenant_member") {
    limitations.push("Internal support access must be tenant-scoped, justified, time-bounded, and audited.");
  }

  return limitations;
}

function normalizeDashboardCounts(
  counts: AdminDashboardSnapshotCounts = {},
): Required<AdminDashboardSnapshotCounts> {
  return {
    totalMembers: normalizeCount(counts.totalMembers),
    activeMembers: normalizeCount(counts.activeMembers),
    pendingInvites: normalizeCount(counts.pendingInvites),
    auditEvents: normalizeCount(counts.auditEvents),
    criticalAuditEvents: normalizeCount(counts.criticalAuditEvents),
    openSupportAccesses: normalizeCount(counts.openSupportAccesses),
    billingAlerts: normalizeCount(counts.billingAlerts),
    clinicalSafetyBlocks: normalizeCount(counts.clinicalSafetyBlocks),
    filesQuarantined: normalizeCount(counts.filesQuarantined),
    whatsappFailures: normalizeCount(counts.whatsappFailures),
  };
}

function normalizeCount(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.floor(value));
}

function resolveAdminAuditAction(policy: AdminPolicyDecision): AuditEventAction {
  if (policy.reason === "cross_tenant_blocked") {
    return "security.cross_tenant_blocked";
  }

  if (policy.action === "dashboard.view") {
    return "admin.dashboard_viewed";
  }

  if (policy.action === "audit.events.search" || policy.action === "support.tenant_data.view") {
    return "admin.tenant_data_viewed";
  }

  if (policy.action === "settings.update_sensitive") {
    return "admin.sensitive_setting_changed";
  }

  if (policy.action === "members.update_role") {
    return "admin.member_role_changed";
  }

  if (policy.action === "members.suspend") {
    return "admin.member_suspended";
  }

  if (policy.action === "members.remove") {
    return "admin.member_removed";
  }

  if (policy.action === "support.access.open") {
    return policy.allowed ? "support.access_opened" : "support.access_denied";
  }

  if (policy.action === "support.access.close") {
    return "support.access_closed";
  }

  if (policy.action === "audit.events.export_request" || policy.action === "lgpd.export_request") {
    return "lgpd.export_requested";
  }

  if (policy.action === "retention.review") {
    return "lgpd.retention_policy_evaluated";
  }

  return "admin.tenant_data_viewed";
}

function resolveAdminAuditTargetType(action: AdminAction): AuditTargetType {
  if (action.startsWith("members.")) {
    return "membership";
  }

  if (action.startsWith("support.")) {
    return "support_access";
  }

  if (action.startsWith("audit.") || action.startsWith("security.")) {
    return "admin_view";
  }

  if (action.startsWith("lgpd.")) {
    return "data_export";
  }

  if (action.startsWith("retention.")) {
    return "retention_job";
  }

  return "organization";
}

function resolveAdminTargetFamily(action: AdminAction): string {
  if (action.startsWith("members.")) {
    return "membership";
  }

  if (action.startsWith("support.")) {
    return "support_access";
  }

  if (action.startsWith("audit.") || action.startsWith("security.")) {
    return "audit";
  }

  if (action.startsWith("billing.")) {
    return "billing";
  }

  if (action.startsWith("settings.")) {
    return "settings";
  }

  if (action.startsWith("lgpd.")) {
    return "data_export";
  }

  return "admin_dashboard";
}

function resolveAdminGovernanceSurface(action: AdminAction): string {
  if (action.startsWith("support.")) {
    return "support_access";
  }

  if (action === "audit.events.export_request" || action === "lgpd.export_request") {
    return "future_export_manifest";
  }

  if (action.startsWith("audit.") || action.startsWith("security.")) {
    return "audit_read";
  }

  return "admin_projection";
}

function isAtOrBefore(value: string, comparison: string): boolean {
  const valueTimestamp = Date.parse(value);
  const comparisonTimestamp = Date.parse(comparison);

  if (Number.isNaN(valueTimestamp) || Number.isNaN(comparisonTimestamp)) {
    return false;
  }

  return valueTimestamp <= comparisonTimestamp;
}

function isValidDateTime(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}
