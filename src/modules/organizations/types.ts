import type { ISODateTimeString, OrganizationId, UserId } from "../core/types.js";

export type OrganizationKind =
  | "veterinary_clinic"
  | "veterinary_hospital"
  | "pet_shop"
  | "independent_professional"
  | "education_institution"
  | "other";

export type OrganizationStatus =
  | "draft"
  | "pending_verification"
  | "active"
  | "suspended"
  | "closed";

export type MembershipRole =
  | "owner"
  | "admin"
  | "clinician"
  | "attendant"
  | "student"
  | "viewer";

export type MembershipStatus = "invited" | "active" | "suspended" | "removed";

export type OrganizationPermission =
  | "organization.read"
  | "organization.update"
  | "members.read"
  | "members.invite"
  | "members.update_role"
  | "members.remove"
  | "billing.read"
  | "billing.manage"
  | "whatsapp.configure"
  | "files.upload"
  | "files.read_metadata"
  | "clinical.triage"
  | "clinical.advanced_support"
  | "audit.read"
  | "admin.manage";

export interface Organization {
  readonly id: OrganizationId;
  readonly name: string;
  readonly kind: OrganizationKind;
  readonly status: OrganizationStatus;
  readonly createdAt: ISODateTimeString;
  readonly updatedAt?: ISODateTimeString;
  readonly ownerUserId?: UserId;
}

export interface Membership {
  readonly id: string;
  readonly organizationId: OrganizationId;
  readonly userId: UserId;
  readonly role: MembershipRole;
  readonly status: MembershipStatus;
  readonly createdAt: ISODateTimeString;
  readonly invitedByUserId?: UserId;
  readonly updatedAt?: ISODateTimeString;
}

export interface TenantScope {
  readonly organizationId: OrganizationId;
  readonly actorUserId: UserId;
  readonly membership: Membership;
}

export type TenantIsolationFailureReason =
  | "organization_missing"
  | "organization_not_active"
  | "membership_missing"
  | "membership_not_active"
  | "active_organization_mismatch"
  | "permission_denied";

export interface TenantIsolationDecision {
  readonly allowed: boolean;
  readonly organizationId?: OrganizationId;
  readonly userId?: UserId;
  readonly role?: MembershipRole;
  readonly permissions: readonly OrganizationPermission[];
  readonly reason?: TenantIsolationFailureReason;
  readonly requiredActions: readonly string[];
}
