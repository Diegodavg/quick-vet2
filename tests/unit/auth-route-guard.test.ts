import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUTH_ROUTE_GUARD_BOUNDARY,
  DEV_AUTH_FIXTURE_NOW,
  DEV_AUTH_ORGANIZATION_IDS,
  DEV_AUTH_ORGANIZATIONS,
  DEV_AUTH_SESSION_IDS,
  DEV_AUTH_SESSIONS,
  buildDefaultQuickVetAuthRuntimeReadiness,
  evaluateAuthRouteGuard,
  evaluateAuthRuntimeReadiness,
} from "../../src/modules/auth/index.js";
import type {
  AuthRequestContext,
  AuthRouteGuardRoute,
  AuthRuntimeReadinessInput,
} from "../../src/modules/auth/index.js";

describe("auth route guard scaffold", () => {
  test("keeps the route guard provider-free and non-installed as middleware", () => {
    assert.deepEqual(AUTH_ROUTE_GUARD_BOUNDARY, {
      providerFree: true,
      databaseRequired: false,
      networkRequired: false,
      realDataRequired: false,
      routeMiddlewareInstalled: false,
      deterministicOnly: true,
    });
  });

  test("allows public scaffold routes without a session", () => {
    const decision = evaluateAuthRouteGuard({
      route: publicRoute(),
      context: { now: DEV_AUTH_FIXTURE_NOW },
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow_public");
    assert.equal(decision.permissions.length, 0);
    assert.equal(decision.tenantEvaluated, false);
    assert.equal(decision.auditSafeMetadata.outcome, "allow_public");
    assert.equal(decision.auditSafeMetadata.tenantEvaluated, false);
    assert.equal(decision.auditSafeMetadata.surface, "auth_route_guard");
  });

  test("denies protected routes when session is missing", () => {
    const decision = evaluateAuthRouteGuard({
      route: protectedRoute(),
      context: { now: DEV_AUTH_FIXTURE_NOW },
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_auth");
    assert.ok(decision.reasonCodes.includes("missing_session"));
    assert.equal(decision.tenantEvaluated, false);
  });

  test("denies malformed session timestamps before tenant or membership access", () => {
    const context = contextForSession(DEV_AUTH_SESSION_IDS.ownerVet);
    const decision = evaluateAuthRouteGuard({
      route: protectedRoute(),
      context: {
        ...context,
        session: context.session
          ? {
              ...context.session,
              issuedAt: "not-a-date" as typeof context.session.issuedAt,
              expiresAt: "also-not-a-date" as typeof context.session.expiresAt,
            }
          : undefined,
      },
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
      tenantScope: {
        source: "server",
        organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
        organization: DEV_AUTH_ORGANIZATIONS[0],
      },
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_auth");
    assert.ok(decision.reasonCodes.includes("malformed_session_timestamp"));
    assert.equal(decision.tenantEvaluated, false);
  });

  test("allows protected scaffold route with server-resolved tenant and RBAC permission", () => {
    const decision = evaluateAuthRouteGuard({
      route: {
        ...protectedRoute(),
        requiredPermission: "billing.manage",
      },
      context: contextForSession(DEV_AUTH_SESSION_IDS.ownerVet),
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
      tenantScope: {
        source: "server",
        organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
        organization: DEV_AUTH_ORGANIZATIONS[0],
      },
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow_scaffold");
    assert.equal(decision.permissions.includes("billing.manage"), true);
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.tenantEvaluated, true);
  });

  test("denies client-supplied tenant scope before auth or RBAC", () => {
    const decision = evaluateAuthRouteGuard({
      route: {
        ...protectedRoute(),
        requiredPermission: "audit.read",
      },
      context: contextForSession(DEV_AUTH_SESSION_IDS.ownerVet),
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
      tenantScope: {
        source: "client",
        organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
      },
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_untrusted_tenant_scope");
    assert.ok(decision.reasonCodes.includes("client_tenant_scope_not_trusted"));
    assert.equal(decision.tenantEvaluated, false);
    assert.equal(decision.auditSafeMetadata.tenantSource, "client");
    assert.equal(decision.auditSafeMetadata.tenantScoped, false);
  });

  test("denies protected route when RBAC permission is insufficient", () => {
    const decision = evaluateAuthRouteGuard({
      route: {
        ...protectedRoute(),
        requiredPermission: "admin.manage",
      },
      context: contextForSession(DEV_AUTH_SESSION_IDS.attendant),
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
      tenantScope: {
        source: "server",
        organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
        organization: DEV_AUTH_ORGANIZATIONS[0],
      },
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_tenant");
    assert.ok(decision.reasonCodes.includes("permission_denied"));
    assert.equal(decision.permissions.includes("clinical.triage"), true);
    assert.equal(decision.permissions.includes("admin.manage"), false);
    assert.equal(decision.tenantEvaluated, true);
  });

  test("denies real data when runtime readiness is not ready", () => {
    const decision = evaluateAuthRouteGuard({
      route: protectedRoute(),
      context: contextForSession(DEV_AUTH_SESSION_IDS.ownerVet),
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
      realDataRequested: true,
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.outcome, "deny_real_data");
    assert.ok(decision.reasonCodes.includes("runtime_not_ready_for_real_data"));
    assert.equal(decision.canUseRealData, false);
    assert.equal(decision.auditSafeMetadata.realDataRequested, true);
  });

  test("allows real data only when runtime readiness is fully open", () => {
    const decision = evaluateAuthRouteGuard({
      route: protectedRoute(),
      context: contextForSession(DEV_AUTH_SESSION_IDS.ownerVet),
      runtimeReadiness: evaluateAuthRuntimeReadiness(readyRuntimeInput()),
      realDataRequested: true,
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow_scaffold");
    assert.equal(decision.canUseRealData, true);
  });

  test("safe metadata avoids raw tenant ids and route details", () => {
    const decision = evaluateAuthRouteGuard({
      route: {
        ...protectedRoute(),
        id: "admin-billing-route",
        requiredPermission: "billing.manage",
      },
      context: contextForSession(DEV_AUTH_SESSION_IDS.ownerVet),
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
      tenantScope: {
        source: "server",
        organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
        organization: DEV_AUTH_ORGANIZATIONS[0],
      },
    });
    const serialized = JSON.stringify(decision.auditSafeMetadata);

    assert.equal(serialized.includes(DEV_AUTH_ORGANIZATION_IDS.clinic), false);
    assert.equal(serialized.includes("admin-billing-route"), false);
    assert.equal(decision.auditSafeMetadata.requiredPermission, "billing.manage");
    assert.equal(decision.auditSafeMetadata.providerFree, true);
    assert.equal(decision.auditSafeMetadata.tenantSource, "server");
    assert.equal(decision.auditSafeMetadata.tenantScoped, true);
  });
});

function publicRoute(): AuthRouteGuardRoute {
  return {
    id: "landing",
    kind: "public",
    protected: false,
    requireActiveOrganization: false,
  };
}

function protectedRoute(): AuthRouteGuardRoute {
  return {
    id: "dashboard",
    kind: "app",
    protected: true,
    requireActiveOrganization: true,
  };
}

function contextForSession(sessionId: string): AuthRequestContext {
  const session = DEV_AUTH_SESSIONS.find((candidate) => candidate.id === sessionId);

  assert.ok(session, `Missing dev session fixture: ${sessionId}`);

  return {
    session,
    now: DEV_AUTH_FIXTURE_NOW,
    correlationId: "test-correlation",
  };
}

function readyRuntimeInput(): AuthRuntimeReadinessInput {
  return {
    environment: "production",
    realAuthProviderConfigured: true,
    localAuthAllowed: false,
    serverSessionRequired: true,
    sessionExpiryValidationRequired: true,
    serverTenantScopeRequired: true,
    serverTenantScopeResolved: true,
    activeMembershipRequired: true,
    rbacPermissionMatrixDeclared: true,
    roleProfileBoundaryEnforced: true,
    clinicalProfileValidationRequired: true,
    crossTenantReadBlocked: true,
    crossTenantWriteBlocked: true,
    crossTenantRagBlocked: true,
    adminSupportTenantScoped: true,
    auditMetadataOnly: true,
    rawSensitiveLoggingAllowed: false,
  };
}
