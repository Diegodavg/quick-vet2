import type { OrganizationPermission } from "../organizations/types.js";
import type { AuthRouteGuardRoute, AuthRouteKind } from "./auth-route-guard.js";

export type AuthRouteRegistryPath =
  | "/"
  | "/dashboard"
  | "/sales"
  | "/onboarding"
  | "/billing"
  | "/whatsapp"
  | "/whatsapp/simulator"
  | "/security"
  | "/admin"
  | "/api/ai/whatsapp-preview"
  | "/api/commercial/readiness"
  | "/api/whatsapp/official/send-test"
  | "/api/whatsapp/official/status"
  | "/api/whatsapp/official/webhook";

export type AuthRouteRegistrySurface =
  | "landing"
  | "app_page"
  | "admin_page"
  | "demo_api"
  | "provider_webhook";

export interface AuthRouteRegistryEntry extends AuthRouteGuardRoute {
  readonly path: AuthRouteRegistryPath;
  readonly surface: AuthRouteRegistrySurface;
  readonly description: string;
  readonly humanSessionRequired: boolean;
  readonly providerSignatureRequired: boolean;
  readonly tenantMappingRequired: boolean;
  readonly realDataAllowed: false;
  readonly middlewareInstalled: false;
}

export interface AuthRouteRegistrySummary {
  readonly totalRoutes: number;
  readonly publicRoutes: number;
  readonly protectedRoutes: number;
  readonly humanSessionRoutes: number;
  readonly providerWebhookRoutes: number;
  readonly tenantScopedRoutes: number;
  readonly tenantMappingRoutes: number;
  readonly routesWithPermissions: number;
  readonly middlewareInstalled: false;
  readonly realDataAllowed: false;
  readonly providerFree: true;
}

export const AUTH_ROUTE_REGISTRY_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  networkRequired: false,
  realDataRequired: false,
  middlewareInstalled: false,
  deterministicOnly: true,
} as const;

export const AUTH_ROUTE_REGISTRY = [
  publicEntry({
    id: "landing",
    path: "/",
    surface: "landing",
    description: "Public commercial landing page.",
  }),
  protectedEntry({
    id: "dashboard",
    path: "/dashboard",
    kind: "app",
    surface: "app_page",
    requiredPermission: "organization.read",
    description: "Clinic dashboard scaffold with organization status and usage overview.",
  }),
  protectedEntry({
    id: "sales",
    path: "/sales",
    kind: "billing",
    surface: "app_page",
    requiredPermission: "billing.read",
    description: "Commercial readiness scaffold for closed beta sales and public subscription blockers.",
  }),
  protectedEntry({
    id: "onboarding",
    path: "/onboarding",
    kind: "app",
    surface: "app_page",
    requireActiveOrganization: false,
    description: "Initial user, organization, profile validation, consent, and onboarding scaffold.",
  }),
  protectedEntry({
    id: "billing",
    path: "/billing",
    kind: "billing",
    surface: "app_page",
    requiredPermission: "billing.manage",
    description: "Trial, subscription, billing, and payment recovery scaffold.",
  }),
  protectedEntry({
    id: "whatsapp",
    path: "/whatsapp",
    kind: "whatsapp",
    surface: "app_page",
    requiredPermission: "whatsapp.configure",
    description: "WhatsApp provider configuration and readiness scaffold.",
  }),
  protectedEntry({
    id: "whatsapp-simulator",
    path: "/whatsapp/simulator",
    kind: "whatsapp",
    surface: "app_page",
    requiredPermission: "clinical.triage",
    description: "Local first-attendance simulator for internal clinic staff only.",
  }),
  protectedEntry({
    id: "security",
    path: "/security",
    kind: "app",
    surface: "app_page",
    requiredPermission: "audit.read",
    description: "Security, launch readiness, and blocker visibility scaffold.",
  }),
  protectedEntry({
    id: "admin",
    path: "/admin",
    kind: "admin",
    surface: "admin_page",
    requiredPermission: "admin.manage",
    description: "Administrative scaffold for members, audit, and operations.",
  }),
  protectedEntry({
    id: "api-ai-whatsapp-preview",
    path: "/api/ai/whatsapp-preview",
    kind: "api",
    surface: "demo_api",
    requiredPermission: "clinical.triage",
    description: "Local AI preview API scaffold; no real clinical data allowed.",
  }),
  protectedEntry({
    id: "api-commercial-readiness",
    path: "/api/commercial/readiness",
    kind: "api",
    surface: "demo_api",
    requiredPermission: "organization.read",
    description: "Commercial readiness API scaffold with generic launch status only.",
  }),
  protectedEntry({
    id: "api-whatsapp-send-test",
    path: "/api/whatsapp/official/send-test",
    kind: "whatsapp",
    surface: "demo_api",
    requiredPermission: "whatsapp.configure",
    description: "Local WhatsApp send-test scaffold; no provider traffic by default.",
  }),
  protectedEntry({
    id: "api-whatsapp-status",
    path: "/api/whatsapp/official/status",
    kind: "whatsapp",
    surface: "demo_api",
    requiredPermission: "whatsapp.configure",
    description: "Local WhatsApp provider status scaffold; no provider secret exposure.",
  }),
  providerWebhookEntry({
    id: "api-whatsapp-webhook",
    path: "/api/whatsapp/official/webhook",
    description: "Webhook scaffold contract; signature and idempotency required before real provider use.",
  }),
] as const satisfies readonly AuthRouteRegistryEntry[];

export function getAuthRouteRegistryEntry(
  path: AuthRouteRegistryPath,
): AuthRouteRegistryEntry {
  const entry = AUTH_ROUTE_REGISTRY.find((candidate) => candidate.path === path);

  if (!entry) {
    throw new Error(`Auth route registry entry is missing for ${path}`);
  }

  return entry;
}

export function listAuthRouteRegistryEntries(): readonly AuthRouteRegistryEntry[] {
  return AUTH_ROUTE_REGISTRY;
}

export function getAuthRouteRegistrySummary(): AuthRouteRegistrySummary {
  return {
    totalRoutes: AUTH_ROUTE_REGISTRY.length,
    publicRoutes: AUTH_ROUTE_REGISTRY.filter((entry) => !entry.protected).length,
    protectedRoutes: AUTH_ROUTE_REGISTRY.filter((entry) => entry.protected).length,
    humanSessionRoutes: AUTH_ROUTE_REGISTRY.filter((entry) => entry.humanSessionRequired).length,
    providerWebhookRoutes: AUTH_ROUTE_REGISTRY.filter(
      (entry) => entry.surface === "provider_webhook",
    ).length,
    tenantScopedRoutes: AUTH_ROUTE_REGISTRY.filter((entry) => entry.requireActiveOrganization).length,
    tenantMappingRoutes: AUTH_ROUTE_REGISTRY.filter((entry) => entry.tenantMappingRequired).length,
    routesWithPermissions: AUTH_ROUTE_REGISTRY.filter((entry) => Boolean(entry.requiredPermission)).length,
    middlewareInstalled: false,
    realDataAllowed: false,
    providerFree: true,
  };
}

export function listAuthRouteRegistryPermissions(): readonly OrganizationPermission[] {
  return Array.from(
    new Set(
      AUTH_ROUTE_REGISTRY.flatMap((entry) =>
        entry.requiredPermission ? [entry.requiredPermission] : [],
      ),
    ),
  );
}

function publicEntry(input: {
  readonly id: string;
  readonly path: AuthRouteRegistryPath;
  readonly surface: AuthRouteRegistrySurface;
  readonly description: string;
}): AuthRouteRegistryEntry {
  return {
    id: input.id,
    path: input.path,
    kind: "public",
    surface: input.surface,
    protected: false,
    requireActiveOrganization: false,
    description: input.description,
    humanSessionRequired: false,
    providerSignatureRequired: false,
    tenantMappingRequired: false,
    realDataAllowed: false,
    middlewareInstalled: false,
  };
}

function protectedEntry(input: {
  readonly id: string;
  readonly path: AuthRouteRegistryPath;
  readonly kind: Exclude<AuthRouteKind, "public">;
  readonly surface: AuthRouteRegistrySurface;
  readonly requiredPermission?: OrganizationPermission;
  readonly requireActiveOrganization?: boolean;
  readonly description: string;
}): AuthRouteRegistryEntry {
  return {
    id: input.id,
    path: input.path,
    kind: input.kind,
    surface: input.surface,
    protected: true,
    requireActiveOrganization: input.requireActiveOrganization ?? true,
    requiredPermission: input.requiredPermission,
    description: input.description,
    humanSessionRequired: true,
    providerSignatureRequired: false,
    tenantMappingRequired: Boolean(input.requiredPermission) || (input.requireActiveOrganization ?? true),
    realDataAllowed: false,
    middlewareInstalled: false,
  };
}

function providerWebhookEntry(input: {
  readonly id: string;
  readonly path: AuthRouteRegistryPath;
  readonly description: string;
}): AuthRouteRegistryEntry {
  return {
    id: input.id,
    path: input.path,
    kind: "whatsapp",
    surface: "provider_webhook",
    protected: false,
    requireActiveOrganization: false,
    description: input.description,
    humanSessionRequired: false,
    providerSignatureRequired: true,
    tenantMappingRequired: true,
    realDataAllowed: false,
    middlewareInstalled: false,
  };
}
