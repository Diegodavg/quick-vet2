import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUTH_ROUTE_REGISTRY,
  AUTH_ROUTE_REGISTRY_BOUNDARY,
  DEV_AUTH_FIXTURE_NOW,
  DEV_AUTH_ORGANIZATION_IDS,
  DEV_AUTH_ORGANIZATIONS,
  DEV_AUTH_SESSION_IDS,
  DEV_AUTH_SESSIONS,
  buildDefaultQuickVetAuthRuntimeReadiness,
  evaluateAuthRouteGuard,
  getAuthRouteRegistryEntry,
  getAuthRouteRegistrySummary,
  listAuthRouteRegistryPermissions,
} from "../../src/modules/auth/index.js";
import type {
  AuthRequestContext,
  AuthRouteRegistryPath,
} from "../../src/modules/auth/index.js";

describe("auth route registry", () => {
  test("keeps route registry provider-free and middleware-free", () => {
    assert.deepEqual(AUTH_ROUTE_REGISTRY_BOUNDARY, {
      providerFree: true,
      databaseRequired: false,
      networkRequired: false,
      realDataRequired: false,
      middlewareInstalled: false,
      deterministicOnly: true,
    });
  });

  test("declares every current scaffold route", () => {
    const paths = new Set(AUTH_ROUTE_REGISTRY.map((entry) => entry.path));

    for (const path of expectedPaths()) {
      assert.equal(paths.has(path), true, `Missing registry path ${path}`);
    }

    assert.equal(paths.size, expectedPaths().length);
  });

  test("separates public landing from provider webhook transport", () => {
    const publicRoutes = AUTH_ROUTE_REGISTRY.filter((entry) => !entry.protected);
    const humanPublicRoutes = publicRoutes.filter((entry) => entry.humanSessionRequired === false);
    const webhookRoute = getAuthRouteRegistryEntry("/api/whatsapp/official/webhook");

    assert.equal(publicRoutes.length, 12);
    assert.equal(humanPublicRoutes.some((entry) => entry.path === "/"), true);
    assert.equal(humanPublicRoutes.some((entry) => entry.path === "/assinar/pro"), true);
    assert.equal(humanPublicRoutes.some((entry) => entry.path === "/api/billing/precheckout"), true);
    assert.equal(getAuthRouteRegistryEntry("/").requiredPermission, undefined);
    assert.equal(getAuthRouteRegistryEntry("/").requireActiveOrganization, false);
    assert.equal(getAuthRouteRegistryEntry("/api/billing/precheckout").requiredPermission, undefined);
    assert.equal(getAuthRouteRegistryEntry("/api/billing/precheckout").surface, "demo_api");
    assert.equal(webhookRoute.surface, "provider_webhook");
    assert.equal(webhookRoute.protected, false);
    assert.equal(webhookRoute.humanSessionRequired, false);
    assert.equal(webhookRoute.providerSignatureRequired, true);
    assert.equal(webhookRoute.tenantMappingRequired, true);
  });

  test("requires explicit human-session scope for protected routes", () => {
    const protectedRoutes = AUTH_ROUTE_REGISTRY.filter((entry) => entry.protected);

    assert.ok(protectedRoutes.length > 0);
    for (const route of protectedRoutes) {
      assert.equal(route.humanSessionRequired, true, route.path);
      assert.equal(route.realDataAllowed, false, route.path);
      assert.equal(route.middlewareInstalled, false, route.path);

      if (route.path === "/onboarding") {
        assert.equal(route.requireActiveOrganization, false, route.path);
        assert.equal(route.requiredPermission, undefined, route.path);
        assert.equal(route.tenantMappingRequired, false, route.path);
      } else {
        assert.equal(route.requireActiveOrganization, true, route.path);
        assert.equal(Boolean(route.requiredPermission), true, route.path);
        assert.equal(route.tenantMappingRequired, true, route.path);
      }
    }
  });

  test("maps sensitive routes to the expected permissions", () => {
    const onboardingRoute = getAuthRouteRegistryEntry("/onboarding");

    assert.equal(onboardingRoute.requiredPermission, undefined);
    assert.equal(onboardingRoute.requireActiveOrganization, false);
    assert.equal(onboardingRoute.humanSessionRequired, true);
    assert.equal(getAuthRouteRegistryEntry("/billing").requiredPermission, "billing.manage");
    assert.equal(getAuthRouteRegistryEntry("/app/billing").requiredPermission, "billing.manage");
    assert.equal(getAuthRouteRegistryEntry("/app/dashboard").requiredPermission, "organization.read");
    assert.equal(getAuthRouteRegistryEntry("/sales").requiredPermission, "billing.read");
    assert.equal(getAuthRouteRegistryEntry("/whatsapp").requiredPermission, "whatsapp.configure");
    assert.equal(getAuthRouteRegistryEntry("/laboratorio/whatsapp").requiredPermission, "whatsapp.configure");
    assert.equal(getAuthRouteRegistryEntry("/security").requiredPermission, "audit.read");
    assert.equal(getAuthRouteRegistryEntry("/interno/seguranca").requiredPermission, "audit.read");
    assert.equal(getAuthRouteRegistryEntry("/admin").requiredPermission, "admin.manage");
    assert.equal(getAuthRouteRegistryEntry("/interno/admin").requiredPermission, "admin.manage");
    assert.equal(getAuthRouteRegistryEntry("/api/ai/whatsapp-preview").requiredPermission, "clinical.triage");
    assert.equal(getAuthRouteRegistryEntry("/api/commercial/readiness").requiredPermission, "organization.read");
    assert.equal(getAuthRouteRegistryEntry("/api/whatsapp/official/webhook").surface, "provider_webhook");
    assert.equal(getAuthRouteRegistryEntry("/api/automation/paid-contact").surface, "provider_webhook");
  });

  test("exposes a safe aggregate summary without route ids or tenant ids", () => {
    const summary = getAuthRouteRegistrySummary();
    const serialized = JSON.stringify(summary);

    assert.equal(summary.totalRoutes, expectedPaths().length);
    assert.equal(summary.publicRoutes, 12);
    assert.equal(summary.protectedRoutes, expectedPaths().length - 12);
    assert.equal(summary.humanSessionRoutes, expectedPaths().length - 12);
    assert.equal(summary.providerWebhookRoutes, 2);
    assert.equal(summary.tenantScopedRoutes, 19);
    assert.equal(summary.tenantMappingRoutes, 21);
    assert.equal(summary.middlewareInstalled, false);
    assert.equal(summary.realDataAllowed, false);
    assert.equal(summary.providerFree, true);
    assert.equal(serialized.includes("org-"), false);
    assert.equal(serialized.includes("/admin"), false);
  });

  test("lists unique route permissions for readiness reporting", () => {
    const permissions = listAuthRouteRegistryPermissions();

    assert.equal(permissions.includes("organization.read"), true);
    assert.equal(permissions.includes("billing.manage"), true);
    assert.equal(permissions.includes("whatsapp.configure"), true);
    assert.equal(permissions.includes("clinical.triage"), true);
    assert.equal(permissions.includes("audit.read"), true);
    assert.equal(permissions.includes("admin.manage"), true);
    assert.equal(new Set(permissions).size, permissions.length);
  });

  test("registered protected routes can be evaluated by the route guard", () => {
    const decision = evaluateAuthRouteGuard({
      route: getAuthRouteRegistryEntry("/billing"),
      context: contextForSession(DEV_AUTH_SESSION_IDS.ownerVet),
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
      tenantScope: {
        source: "server",
        organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
        organization: DEV_AUTH_ORGANIZATIONS[0],
      },
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.tenantEvaluated, true);
    assert.equal(decision.permissions.includes("billing.manage"), true);
  });

  test("registered onboarding route allows authenticated user before organization creation", () => {
    const decision = evaluateAuthRouteGuard({
      route: getAuthRouteRegistryEntry("/onboarding"),
      context: contextForSession(DEV_AUTH_SESSION_IDS.noOrganization),
      runtimeReadiness: buildDefaultQuickVetAuthRuntimeReadiness(),
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.outcome, "allow_scaffold");
    assert.equal(decision.tenantEvaluated, false);
    assert.equal(decision.permissions.length, 0);
  });

  test("registered provider webhook does not depend on a human session guard", () => {
    const route = getAuthRouteRegistryEntry("/api/whatsapp/official/webhook");

    assert.equal(route.surface, "provider_webhook");
    assert.equal(route.protected, false);
    assert.equal(route.humanSessionRequired, false);
    assert.equal(route.providerSignatureRequired, true);
    assert.equal(route.tenantMappingRequired, true);
    assert.equal(route.requiredPermission, undefined);
  });

  test("registered admin route denies non-admin roles through the route guard", () => {
    const decision = evaluateAuthRouteGuard({
      route: getAuthRouteRegistryEntry("/admin"),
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
    assert.equal(decision.reasonCodes.includes("permission_denied"), true);
  });
});

function expectedPaths(): readonly AuthRouteRegistryPath[] {
  return [
    "/",
    "/dashboard",
    "/sales",
    "/onboarding",
    "/billing",
    "/como-funciona",
    "/entrar",
    "/precos",
    "/seguranca-clinica",
    "/whatsapp",
    "/whatsapp/simulator",
    "/security",
    "/admin",
    "/app/billing",
    "/app/dashboard",
    "/app/onboarding",
    "/app/whatsapp",
    "/assinar",
    "/assinar/pro",
    "/assinar/starter",
    "/interno/admin",
    "/interno/comercial",
    "/interno/seguranca",
    "/laboratorio/whatsapp",
    "/api/ai/whatsapp-preview",
    "/api/automation/paid-contact",
    "/api/billing/checkout",
    "/api/billing/precheckout",
    "/api/commercial/readiness",
    "/api/whatsapp/official/send-test",
    "/api/whatsapp/official/status",
    "/api/whatsapp/official/webhook",
  ];
}

function contextForSession(sessionId: string): AuthRequestContext {
  const session = DEV_AUTH_SESSIONS.find((candidate) => candidate.id === sessionId);

  assert.ok(session, `Missing dev session fixture: ${sessionId}`);

  return {
    session,
    now: DEV_AUTH_FIXTURE_NOW,
    correlationId: "route-registry-test",
  };
}
