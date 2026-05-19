import type { ISODateTimeString, OrganizationId } from "../core/types.js";
import type {
  AuthFailureReason,
  AuthPolicyOptions,
  AuthProvider,
  AuthSession,
  AuthenticatedIdentity,
  SessionPrincipal,
} from "./types.js";

export type AuthProviderAdapterErrorCode =
  | "session_not_found"
  | "session_unavailable"
  | "session_revoked"
  | "session_expired"
  | "identity_missing"
  | "access_denied"
  | "unsupported_operation";

export interface AuthProviderAdapterError {
  readonly code: AuthProviderAdapterErrorCode;
  readonly message: string;
  readonly reason?: AuthFailureReason;
  readonly recoverable: boolean;
  readonly requiredActions: readonly string[];
}

export interface AuthProviderSessionRequest extends AuthPolicyOptions {
  readonly sessionId?: string;
  readonly activeOrganizationId?: OrganizationId;
  readonly now?: ISODateTimeString;
  readonly correlationId?: string;
}

export interface AuthProviderSessionSuccess {
  readonly ok: true;
  readonly provider: AuthProvider;
  readonly session: AuthSession;
}

export interface AuthProviderSessionFailure {
  readonly ok: false;
  readonly provider: AuthProvider;
  readonly error: AuthProviderAdapterError;
}

export type AuthProviderSessionResult = AuthProviderSessionSuccess | AuthProviderSessionFailure;

export interface AuthProviderUserSuccess {
  readonly ok: true;
  readonly provider: AuthProvider;
  readonly session: AuthSession;
  readonly identity: AuthenticatedIdentity;
  readonly principal: SessionPrincipal;
  readonly limitations: readonly string[];
}

export interface AuthProviderUserFailure {
  readonly ok: false;
  readonly provider: AuthProvider;
  readonly error: AuthProviderAdapterError;
  readonly session?: AuthSession;
}

export type AuthProviderUserResult = AuthProviderUserSuccess | AuthProviderUserFailure;

export interface AuthProviderSignOutRequest {
  readonly sessionId?: string;
  readonly correlationId?: string;
}

export interface AuthProviderSignOutSuccess {
  readonly ok: true;
  readonly provider: AuthProvider;
  readonly sessionId: string;
  readonly status: "signed_out" | "already_signed_out";
}

export interface AuthProviderSignOutFailure {
  readonly ok: false;
  readonly provider: AuthProvider;
  readonly error: AuthProviderAdapterError;
}

export type AuthProviderSignOutResult = AuthProviderSignOutSuccess | AuthProviderSignOutFailure;

export interface AuthProviderAdapter {
  readonly provider: AuthProvider;
  getSession(request?: AuthProviderSessionRequest): Promise<AuthProviderSessionResult>;
  requireUser(request?: AuthProviderSessionRequest): Promise<AuthProviderUserResult>;
  signOut(request?: AuthProviderSignOutRequest): Promise<AuthProviderSignOutResult>;
}

export function buildAuthProviderError(input: {
  readonly code: AuthProviderAdapterErrorCode;
  readonly message: string;
  readonly reason?: AuthFailureReason;
  readonly recoverable?: boolean;
  readonly requiredActions?: readonly string[];
}): AuthProviderAdapterError {
  return {
    code: input.code,
    message: input.message,
    reason: input.reason,
    recoverable: input.recoverable ?? true,
    requiredActions: input.requiredActions ?? [],
  };
}

export function mapAuthFailureToAdapterError(
  reason: AuthFailureReason | undefined,
  requiredActions: readonly string[],
): AuthProviderAdapterError {
  if (reason === "expired_session") {
    return buildAuthProviderError({
      code: "session_expired",
      message: "The auth session is expired.",
      reason,
      requiredActions,
    });
  }

  if (reason === "revoked_session") {
    return buildAuthProviderError({
      code: "session_revoked",
      message: "The auth session was revoked.",
      reason,
      requiredActions,
    });
  }

  if (reason === "missing_identity" || reason === "anonymous_session") {
    return buildAuthProviderError({
      code: "identity_missing",
      message: "The auth session does not include an authenticated identity.",
      reason,
      requiredActions,
    });
  }

  return buildAuthProviderError({
    code: "access_denied",
    message: "The auth session does not satisfy the requested access policy.",
    reason,
    requiredActions,
  });
}
