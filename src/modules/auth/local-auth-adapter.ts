import { decideAuthAccess } from "./auth-policy.js";
import { DEFAULT_DEV_SESSION_ID, DEV_AUTH_FIXTURE_NOW, DEV_AUTH_SESSIONS } from "./dev-session-fixtures.js";
import {
  assertLocalAuthRuntimeAllowed,
  type LocalAuthGuardAllowedDecision,
  type LocalAuthRuntimeGuardInput,
} from "./local-auth-guard.js";
import {
  buildAuthProviderError,
  mapAuthFailureToAdapterError,
  type AuthProviderAdapter,
  type AuthProviderSessionRequest,
  type AuthProviderSessionResult,
  type AuthProviderSignOutRequest,
  type AuthProviderSignOutResult,
  type AuthProviderUserResult,
} from "./provider-adapter.js";
import type { ISODateTimeString } from "../core/types.js";
import type { AuthSession } from "./types.js";

export interface LocalAuthAdapterOptions {
  readonly runtimeGuard?: LocalAuthRuntimeGuardInput;
  readonly sessions?: readonly AuthSession[];
  readonly defaultSessionId?: string;
  readonly now?: () => ISODateTimeString;
}

export class LocalAuthAdapter implements AuthProviderAdapter {
  readonly provider = "local_dev" as const;
  readonly runtimeGuardDecision: LocalAuthGuardAllowedDecision;

  private readonly sessionsById: ReadonlyMap<string, AuthSession>;
  private readonly defaultSessionId?: string;
  private readonly revokedSessionIds = new Set<string>();
  private readonly now: () => ISODateTimeString;

  constructor(options: LocalAuthAdapterOptions = {}) {
    this.runtimeGuardDecision = assertLocalAuthRuntimeAllowed(options.runtimeGuard);

    const sessions = options.sessions ?? DEV_AUTH_SESSIONS;

    this.sessionsById = new Map(sessions.map((session): readonly [string, AuthSession] => [session.id, session]));
    this.defaultSessionId = options.defaultSessionId ?? DEFAULT_DEV_SESSION_ID;
    this.now = options.now ?? (() => DEV_AUTH_FIXTURE_NOW);
  }

  async getSession(request: AuthProviderSessionRequest = {}): Promise<AuthProviderSessionResult> {
    const sessionId = this.resolveSessionId(request.sessionId);

    if (!sessionId) {
      return {
        ok: false,
        provider: this.provider,
        error: buildAuthProviderError({
          code: "session_not_found",
          message: "No local development session id was provided.",
          requiredActions: ["Provide a deterministic local development session id."],
        }),
      };
    }

    const session = this.sessionsById.get(sessionId);

    if (!session) {
      return {
        ok: false,
        provider: this.provider,
        error: buildAuthProviderError({
          code: "session_not_found",
          message: "The requested local development session was not found.",
          requiredActions: ["Use one of the exported development session fixture ids."],
        }),
      };
    }

    return {
      ok: true,
      provider: this.provider,
      session: this.applySessionState(session, request),
    };
  }

  async requireUser(request: AuthProviderSessionRequest = {}): Promise<AuthProviderUserResult> {
    const sessionResult = await this.getSession(request);

    if (!sessionResult.ok) {
      return sessionResult;
    }

    const session = sessionResult.session;
    const decision = decideAuthAccess(
      {
        session,
        now: request.now ?? this.now(),
        correlationId: request.correlationId,
      },
      {
        requireActiveOrganization: request.requireActiveOrganization,
        requiredOrganizationId: request.requiredOrganizationId,
      },
    );

    if (!decision.allowed || !decision.principal || !session.identity) {
      return {
        ok: false,
        provider: this.provider,
        session,
        error: mapAuthFailureToAdapterError(decision.reason, decision.requiredActions),
      };
    }

    return {
      ok: true,
      provider: this.provider,
      session,
      identity: session.identity,
      principal: decision.principal,
      limitations: decision.limitations,
    };
  }

  async signOut(request: AuthProviderSignOutRequest = {}): Promise<AuthProviderSignOutResult> {
    const sessionId = this.resolveSessionId(request.sessionId);

    if (!sessionId || !this.sessionsById.has(sessionId)) {
      return {
        ok: false,
        provider: this.provider,
        error: buildAuthProviderError({
          code: "session_not_found",
          message: "The local development session cannot be signed out because it was not found.",
          requiredActions: ["Use one of the exported development session fixture ids."],
        }),
      };
    }

    if (this.revokedSessionIds.has(sessionId)) {
      return {
        ok: true,
        provider: this.provider,
        sessionId,
        status: "already_signed_out",
      };
    }

    this.revokedSessionIds.add(sessionId);

    return {
      ok: true,
      provider: this.provider,
      sessionId,
      status: "signed_out",
    };
  }

  private resolveSessionId(sessionId?: string): string | undefined {
    const normalizedSessionId = sessionId?.trim();

    return normalizedSessionId || this.defaultSessionId;
  }

  private applySessionState(session: AuthSession, request: AuthProviderSessionRequest): AuthSession {
    const activeOrganizationId = request.activeOrganizationId ?? session.activeOrganizationId;

    if (!this.revokedSessionIds.has(session.id)) {
      if (activeOrganizationId === session.activeOrganizationId) {
        return session;
      }

      return {
        ...session,
        activeOrganizationId,
      };
    }

    return {
      ...session,
      status: "revoked",
      activeOrganizationId,
    };
  }
}

export function createLocalAuthAdapter(options?: LocalAuthAdapterOptions): LocalAuthAdapter {
  return new LocalAuthAdapter(options);
}
