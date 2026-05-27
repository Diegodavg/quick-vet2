import type { OrganizationPermission } from "../organizations/types.js";
import type { AuthRouteGuardRoute, AuthRouteKind } from "./auth-route-guard.js";

export type AuthRouteRegistryPath =
  | "/"
  | "/dashboard"
  | "/sales"
  | "/onboarding"
  | "/billing"
  | "/como-funciona"
  | "/entrar"
  | "/precos"
  | "/seguranca-clinica"
  | "/whatsapp"
  | "/whatsapp/simulator"
  | "/security"
  | "/admin"
  | "/app/billing"
  | "/app/dashboard"
  | "/app/onboarding"
  | "/app/whatsapp"
  | "/assinar"
  | "/assinar/pro"
  | "/assinar/starter"
  | "/interno/admin"
  | "/interno/comercial"
  | "/interno/seguranca"
  | "/laboratorio/whatsapp"
  | "/api/ai/whatsapp-preview"
  | "/api/automation/paid-contact"
  | "/api/billing/checkout"
  | "/api/billing/precheckout"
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
  publicEntry({
    id: "public-how-it-works",
    path: "/como-funciona",
    surface: "landing",
    description: "Public explanation page for WhatsApp first-attendance workflow.",
  }),
  publicEntry({
    id: "public-login",
    path: "/entrar",
    surface: "landing",
    description: "Public sign-in placeholder page before real auth provider is installed.",
  }),
  publicEntry({
    id: "public-pricing",
    path: "/precos",
    surface: "landing",
    description: "Public pricing page with Starter and Pro subscription CTAs.",
  }),
  publicEntry({
    id: "public-clinical-safety",
    path: "/seguranca-clinica",
    surface: "landing",
    description: "Public clinical safety and responsibility page.",
  }),
  publicEntry({
    id: "subscription-start",
    path: "/assinar",
    surface: "landing",
    description: "Public subscription plan selection before Mercado Pago checkout.",
  }),
  publicEntry({
    id: "subscription-pro",
    path: "/assinar/pro",
    surface: "landing",
    description: "Public Pro precheckout page collecting consent and authorized WhatsApp.",
  }),
  publicEntry({
    id: "subscription-starter",
    path: "/assinar/starter",
    surface: "landing",
    description: "Public Starter precheckout page collecting consent and authorized WhatsApp.",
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
    id: "app-dashboard",
    path: "/app/dashboard",
    kind: "app",
    surface: "app_page",
    requiredPermission: "organization.read",
    description: "Customer app dashboard route alias for clinic status and next actions.",
  }),
  protectedEntry({
    id: "app-billing",
    path: "/app/billing",
    kind: "billing",
    surface: "app_page",
    requiredPermission: "billing.manage",
    description: "Customer app billing route alias with plan, consumption, and payment recovery.",
  }),
  protectedEntry({
    id: "app-onboarding",
    path: "/app/onboarding",
    kind: "app",
    surface: "app_page",
    requiredPermission: "organization.read",
    description: "Customer app onboarding route alias after organization context exists.",
  }),
  protectedEntry({
    id: "app-whatsapp",
    path: "/app/whatsapp",
    kind: "whatsapp",
    surface: "app_page",
    requiredPermission: "whatsapp.configure",
    description: "Customer app WhatsApp route alias for provider status and configuration.",
  }),
  protectedEntry({
    id: "internal-admin",
    path: "/interno/admin",
    kind: "admin",
    surface: "admin_page",
    requiredPermission: "admin.manage",
    description: "Internal admin route alias for operations review.",
  }),
  protectedEntry({
    id: "internal-commercial",
    path: "/interno/comercial",
    kind: "billing",
    surface: "app_page",
    requiredPermission: "billing.read",
    description: "Internal commercial route alias for sales readiness.",
  }),
  protectedEntry({
    id: "internal-security",
    path: "/interno/seguranca",
    kind: "app",
    surface: "app_page",
    requiredPermission: "audit.read",
    description: "Internal security route alias for safety and compliance status.",
  }),
  protectedEntry({
    id: "lab-whatsapp",
    path: "/laboratorio/whatsapp",
    kind: "whatsapp",
    surface: "app_page",
    requiredPermission: "whatsapp.configure",
    description: "Internal WhatsApp laboratory scaffold for controlled tests.",
  }),
  protectedEntry({
    id: "api-ai-whatsapp-preview",
    path: "/api/ai/whatsapp-preview",
    kind: "api",
    surface: "demo_api",
    requiredPermission: "clinical.triage",
    description: "Local AI preview API scaffold; no real clinical data allowed.",
  }),
  providerWebhookEntry({
    id: "api-automation-paid-contact",
    path: "/api/automation/paid-contact",
    description: "Internal automation endpoint for n8n billing activation with shared secret.",
  }),
  publicEntry({
    id: "api-billing-checkout",
    path: "/api/billing/checkout",
    surface: "demo_api",
    description: "Public legacy billing redirect that sends users to precheckout instead of direct checkout.",
  }),
  publicEntry({
    id: "api-billing-precheckout",
    path: "/api/billing/precheckout",
    surface: "demo_api",
    description: "Public billing precheckout endpoint; stores only hashes before Mercado Pago redirect.",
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
