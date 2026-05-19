import type { Organization, OrganizationPermission, Membership, MembershipRole, TenantIsolationDecision } from "./types.js";
import type { OrganizationId, UserId } from "../core/types.js";

export interface TenantAccessInput {
  readonly actorUserId: UserId;
  readonly targetOrganizationId: OrganizationId;
  readonly activeOrganizationId?: OrganizationId;
  readonly memberships: readonly Membership[];
  readonly organization?: Organization;
  readonly requiredPermission?: OrganizationPermission;
}

export const ROLE_PERMISSIONS = {
  owner: [
    "organization.read",
    "organization.update",
    "members.read",
    "members.invite",
    "members.update_role",
    "members.remove",
    "billing.read",
    "billing.manage",
    "whatsapp.configure",
    "files.upload",
    "files.read_metadata",
    "clinical.triage",
    "clinical.advanced_support",
    "audit.read",
    "admin.manage",
  ],
  admin: [
    "organization.read",
    "organization.update",
    "members.read",
    "members.invite",
    "members.update_role",
    "members.remove",
    "billing.read",
    "billing.manage",
    "whatsapp.configure",
    "files.upload",
    "files.read_metadata",
    "clinical.triage",
    "clinical.advanced_support",
    "audit.read",
  ],
  clinician: [
    "organization.read",
    "members.read",
    "files.upload",
    "files.read_metadata",
    "clinical.triage",
    "clinical.advanced_support",
  ],
  attendant: ["organization.read", "members.read", "files.upload", "files.read_metadata", "clinical.triage"],
  student: ["organization.read", "files.upload", "files.read_metadata", "clinical.triage"],
  viewer: ["organization.read", "files.read_metadata"],
} as const satisfies Record<MembershipRole, readonly OrganizationPermission[]>;

export function getRolePermissions(role: MembershipRole): readonly OrganizationPermission[] {
  return ROLE_PERMISSIONS[role];
}

export function hasPermission(role: MembershipRole, permission: OrganizationPermission): boolean {
  return getRolePermissions(role).includes(permission);
}

export function isOrganizationActive(organization?: Organization): boolean {
  return organization?.status === "active";
}

export function isMembershipActive(membership?: Membership): membership is Membership {
  return membership?.status === "active";
}

export function findMembershipForOrganization(
  memberships: readonly Membership[],
  organizationId: OrganizationId,
): Membership | undefined {
  return memberships.find((membership) => membership.organizationId === organizationId);
}

export function getActiveMembershipsForUser(
  memberships: readonly Membership[],
  userId: UserId,
): readonly Membership[] {
  return memberships.filter((membership) => membership.userId === userId && isMembershipActive(membership));
}

export function decideTenantAccess(input: TenantAccessInput): TenantIsolationDecision {
  if (input.organization && input.organization.id !== input.targetOrganizationId) {
    return deny("organization_missing", ["Load the organization that matches the requested tenant scope."]);
  }

  if (input.organization && !isOrganizationActive(input.organization)) {
    return deny("organization_not_active", ["Resolve organization status before accessing tenant data."]);
  }

  if (input.activeOrganizationId && input.activeOrganizationId !== input.targetOrganizationId) {
    return deny("active_organization_mismatch", ["Switch to the requested organization before continuing."]);
  }

  const membership = findMembershipForOrganization(input.memberships, input.targetOrganizationId);

  if (!membership || membership.userId !== input.actorUserId) {
    return deny("membership_missing", ["Create or approve a membership for this organization."]);
  }

  if (!isMembershipActive(membership)) {
    return deny("membership_not_active", ["Reactivate or approve the membership before granting access."]);
  }

  const permissions = getRolePermissions(membership.role);

  if (input.requiredPermission && !permissions.includes(input.requiredPermission)) {
    return {
      allowed: false,
      permissions,
      reason: "permission_denied",
      requiredActions: ["Ask an organization owner or admin to grant the required role."],
      role: membership.role,
      organizationId: input.targetOrganizationId,
      userId: input.actorUserId,
    };
  }

  return {
    allowed: true,
    permissions,
    requiredActions: [],
    role: membership.role,
    organizationId: input.targetOrganizationId,
    userId: input.actorUserId,
  };
}

export function canManageRole(actorRole: MembershipRole, targetRole: MembershipRole): boolean {
  if (actorRole === "owner") {
    return true;
  }

  if (actorRole === "admin") {
    return targetRole !== "owner" && targetRole !== "admin";
  }

  return false;
}

export function canInviteRole(actorRole: MembershipRole, targetRole: MembershipRole): boolean {
  return canManageRole(actorRole, targetRole);
}

function deny(
  reason: TenantIsolationDecision["reason"],
  requiredActions: readonly string[],
): TenantIsolationDecision {
  return {
    allowed: false,
    permissions: [],
    reason,
    requiredActions,
  };
}
