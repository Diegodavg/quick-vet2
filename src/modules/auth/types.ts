import type { ISODateTimeString, OrganizationId, UserId } from "../core/types.js";
import type { Membership } from "../organizations/types.js";
import type { ClinicalProfile } from "../users/types.js";

export type AuthProvider = "clerk" | "supabase" | "authjs" | "local_dev" | "unknown";

export type SessionAssuranceLevel = "anonymous" | "authenticated" | "verified_email" | "mfa";

export type AuthSessionStatus = "anonymous" | "active" | "expired" | "revoked";

export type AuthFailureReason =
  | "missing_session"
  | "anonymous_session"
  | "expired_session"
  | "revoked_session"
  | "malformed_session_timestamp"
  | "missing_identity"
  | "missing_active_organization"
  | "active_organization_mismatch"
  | "membership_missing"
  | "membership_not_active";

export interface AuthenticatedIdentity {
  readonly userId: UserId;
  readonly provider: AuthProvider;
  readonly providerSubject: string;
  readonly email?: string;
  readonly emailVerified?: boolean;
  readonly displayName?: string;
  readonly phoneNumber?: string;
}

export interface AuthSession {
  readonly id: string;
  readonly status: AuthSessionStatus;
  readonly identity?: AuthenticatedIdentity;
  readonly issuedAt: ISODateTimeString;
  readonly expiresAt: ISODateTimeString;
  readonly assuranceLevel: SessionAssuranceLevel;
  readonly activeOrganizationId?: OrganizationId;
  readonly memberships: readonly Membership[];
  readonly clinicalProfile?: ClinicalProfile;
}

export interface AuthRequestContext {
  readonly session?: AuthSession;
  readonly now: ISODateTimeString;
  readonly correlationId?: string;
}

export interface SessionPrincipal {
  readonly userId: UserId;
  readonly activeOrganizationId?: OrganizationId;
  readonly assuranceLevel: SessionAssuranceLevel;
  readonly memberships: readonly Membership[];
  readonly clinicalProfile?: ClinicalProfile;
}

export interface AuthPolicyOptions {
  readonly requireActiveOrganization?: boolean;
  readonly requiredOrganizationId?: OrganizationId;
}

export interface AuthPolicyDecision {
  readonly allowed: boolean;
  readonly reason?: AuthFailureReason;
  readonly principal?: SessionPrincipal;
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
}
