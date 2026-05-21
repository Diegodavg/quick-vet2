import { findMembershipForOrganization, isMembershipActive } from "../organizations/organization-policy.js";
import type { OrganizationId } from "../core/types.js";
import type { AuthPolicyDecision, AuthPolicyOptions, AuthRequestContext, AuthSession, SessionPrincipal } from "./types.js";

export function decideAuthAccess(
  context: AuthRequestContext,
  options: AuthPolicyOptions = {},
): AuthPolicyDecision {
  const session = context.session;

  if (!session) {
    return deny("missing_session", ["Sign in before continuing."]);
  }

  if (session.status === "anonymous") {
    return deny("anonymous_session", ["Sign in with a verified user account."]);
  }

  if (session.status === "revoked") {
    return deny("revoked_session", ["Sign in again."]);
  }

  if (isSessionTimestampMalformed(session, context.now)) {
    return deny("malformed_session_timestamp", ["Sign in again."]);
  }

  if (session.status === "expired" || isSessionExpired(session, context.now)) {
    return deny("expired_session", ["Refresh the session or sign in again."]);
  }

  if (!session.identity) {
    return deny("missing_identity", ["Resolve the authentication provider identity before continuing."]);
  }

  const organizationId = options.requiredOrganizationId ?? session.activeOrganizationId;

  if (options.requireActiveOrganization && !organizationId) {
    return deny("missing_active_organization", ["Choose or create an organization before continuing."]);
  }

  if (
    options.requiredOrganizationId &&
    session.activeOrganizationId &&
    session.activeOrganizationId !== options.requiredOrganizationId
  ) {
    return deny("active_organization_mismatch", ["Switch to the requested organization before continuing."]);
  }

  if (organizationId) {
    const membership = findMembershipForOrganization(session.memberships, organizationId);

    if (!membership || membership.userId !== session.identity.userId) {
      return deny("membership_missing", ["Create or approve a membership for this organization."]);
    }

    if (!isMembershipActive(membership)) {
      return deny("membership_not_active", ["Reactivate or approve the membership before granting access."]);
    }
  }

  return {
    allowed: true,
    principal: buildSessionPrincipal(session),
    requiredActions: [],
    limitations: getSessionLimitations(session),
  };
}

export function isSessionExpired(session: AuthSession, now: string): boolean {
  if (isSessionTimestampMalformed(session, now)) {
    return true;
  }

  return Date.parse(session.expiresAt) <= Date.parse(now);
}

export function isAuthenticatedSession(session: AuthSession, now: string): boolean {
  return session.status === "active" && Boolean(session.identity) && !isSessionExpired(session, now);
}

export function isSessionTimestampMalformed(session: AuthSession, now: string): boolean {
  return (
    Number.isNaN(Date.parse(session.issuedAt)) ||
    Number.isNaN(Date.parse(session.expiresAt)) ||
    Number.isNaN(Date.parse(now))
  );
}

export function buildSessionPrincipal(session: AuthSession): SessionPrincipal | undefined {
  if (!session.identity) {
    return undefined;
  }

  return {
    userId: session.identity.userId,
    activeOrganizationId: session.activeOrganizationId,
    assuranceLevel: session.assuranceLevel,
    memberships: session.memberships,
    clinicalProfile: session.clinicalProfile,
  };
}

export function hasSessionMembership(session: AuthSession, organizationId: OrganizationId): boolean {
  if (!session.identity) {
    return false;
  }

  const membership = findMembershipForOrganization(session.memberships, organizationId);

  return Boolean(membership && membership.userId === session.identity.userId && isMembershipActive(membership));
}

function getSessionLimitations(session: AuthSession): readonly string[] {
  const limitations: string[] = [];

  if (session.assuranceLevel !== "mfa") {
    limitations.push("Sensitive administrative actions may require stronger authentication.");
  }

  if (session.clinicalProfile?.validationStatus !== "approved") {
    limitations.push("Clinical access remains limited until professional profile validation is approved.");
  }

  return limitations;
}

function deny(
  reason: AuthPolicyDecision["reason"],
  requiredActions: readonly string[],
): AuthPolicyDecision {
  return {
    allowed: false,
    reason,
    requiredActions,
    limitations: [],
  };
}
