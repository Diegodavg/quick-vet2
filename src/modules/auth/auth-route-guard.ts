import { decideTenantAccess } from "../organizations/organization-policy.js";
import type {
  Organization,
  OrganizationPermission,
  TenantIsolationFailureReason,
} from "../organizations/types.js";
import { createSafeMetadata } from "../core/safe-metadata.js";
import type { SafeMetadata, SafeMetadataProfile } from "../core/safe-metadata.js";
import type { OrganizationId } from "../core/types.js";
import { decideAuthAccess } from "./auth-policy.js";
import type { AuthFailureReason, AuthRequestContext } from "./types.js";
import type { AuthRuntimeReadinessResult } from "./auth-runtime-readiness.js";

export type AuthRouteKind =
  | "public"
  | "app"
  | "admin"
  | "api"
  | "billing"
  | "files"
  | "rag"
  | "whatsapp";

export type AuthRouteTenantScopeSource = "none" | "server" | "client";

export type AuthRouteGuardOutcome =
  | "allow_public"
  | "allow_scaffold"
  | "deny_runtime"
  | "deny_real_data"
  | "deny_auth"
  | "deny_tenant"
  | "deny_untrusted_tenant_scope";

export type AuthRouteGuardReason =
  | AuthFailureReason
  | TenantIsolationFailureReason
  | "runtime_not_ready_for_production"
  | "runtime_not_ready_for_real_data"
  | "client_tenant_scope_not_trusted"
  | "tenant_scope_required_for_permission";

export interface AuthRouteGuardRoute {
  readonly id: string;
  readonly kind: AuthRouteKind;
  readonly protected: boolean;
  readonly requireActiveOrganization: boolean;
  readonly requiredPermission?: OrganizationPermission;
}

export interface AuthRouteTenantScope {
  readonly source: AuthRouteTenantScopeSource;
  readonly organizationId?: OrganizationId;
  readonly organization?: Organization;
}

export interface AuthRouteGuardInput {
  readonly route: AuthRouteGuardRoute;
  readonly context: AuthRequestContext;
  readonly runtimeReadiness: AuthRuntimeReadinessResult;
  readonly tenantScope?: AuthRouteTenantScope;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
}

export type AuthRouteGuardSafeMetadataKey =
  | "allowed"
  | "kind"
  | "outcome"
  | "provider_free"
  | "protected_route"
  | "real_data_requested"
  | "reason_count"
  | "required_permission"
  | "runtime_decision"
  | "tenant_evaluated"
  | "tenant_scoped"
  | "tenant_source";

export interface AuthRouteGuardDecision {
  readonly allowed: boolean;
  readonly outcome: AuthRouteGuardOutcome;
  readonly reasonCodes: readonly AuthRouteGuardReason[];
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly permissions: readonly OrganizationPermission[];
  readonly canUseRealData: boolean;
  readonly productionAllowed: boolean;
  readonly tenantEvaluated: boolean;
  readonly auditSafeMetadata: SafeMetadata<AuthRouteGuardSafeMetadataKey>;
}

const AUTH_ROUTE_GUARD_SAFE_METADATA_PROFILE = {
  profileName: "auth_route_guard_safe",
  allowedKeys: [
    "allowed",
    "kind",
    "outcome",
    "provider_free",
    "protected_route",
    "real_data_requested",
    "reason_count",
    "required_permission",
    "runtime_decision",
    "tenant_evaluated",
    "tenant_scoped",
    "tenant_source",
  ],
  maxStringLength: 80,
} as const satisfies SafeMetadataProfile<AuthRouteGuardSafeMetadataKey>;

export const AUTH_ROUTE_GUARD_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  networkRequired: false,
  realDataRequired: false,
  routeMiddlewareInstalled: false,
  deterministicOnly: true,
} as const;

export function evaluateAuthRouteGuard(input: AuthRouteGuardInput): AuthRouteGuardDecision {
  const tenantScope = input.tenantScope ?? { source: "none" as const };

  if (input.productionUseRequested && !input.runtimeReadiness.productionAllowed) {
    return deny(input, {
      outcome: "deny_runtime",
      reasonCodes: ["runtime_not_ready_for_production"],
      requiredActions: [
        "Keep the route in scaffold mode until auth runtime readiness allows production.",
      ],
      limitations: ["Production routing is blocked by auth runtime readiness."],
    });
  }

  if (input.realDataRequested && !input.runtimeReadiness.canUseRealData) {
    return deny(input, {
      outcome: "deny_real_data",
      reasonCodes: ["runtime_not_ready_for_real_data"],
      requiredActions: [
        "Do not process real user, tenant, clinical, file, billing, WhatsApp, or RAG data yet.",
      ],
      limitations: ["Real data is blocked by auth runtime readiness."],
    });
  }

  if (!input.route.protected) {
    return allow(input, {
      outcome: "allow_public",
      permissions: [],
      limitations: ["Public route must not process protected tenant or clinical data."],
    });
  }

  if (tenantScope.source === "client" && routeRequiresTenantScope(input.route)) {
    return deny(input, {
      outcome: "deny_untrusted_tenant_scope",
      reasonCodes: ["client_tenant_scope_not_trusted"],
      requiredActions: ["Resolve organization scope on the server before checking tenant permissions."],
      limitations: ["Client-supplied organization scope is not authoritative."],
    });
  }

  const serverOrganizationId =
    tenantScope.source === "server" ? tenantScope.organizationId : undefined;
  const authDecision = decideAuthAccess(input.context, {
    requireActiveOrganization: input.route.requireActiveOrganization,
    requiredOrganizationId: serverOrganizationId,
  });

  if (!authDecision.allowed || !authDecision.principal) {
    return deny(input, {
      outcome: "deny_auth",
      reasonCodes: authDecision.reason ? [authDecision.reason] : [],
      requiredActions: authDecision.requiredActions,
      limitations: authDecision.limitations,
    });
  }

  const targetOrganizationId =
    serverOrganizationId ??
    (input.route.requireActiveOrganization ? authDecision.principal.activeOrganizationId : undefined);

  if (input.route.requiredPermission) {
    if (!targetOrganizationId) {
      return deny(input, {
        outcome: "deny_tenant",
        reasonCodes: ["tenant_scope_required_for_permission"],
        requiredActions: ["Resolve a server-side organization scope before checking RBAC permissions."],
        limitations: ["Permission checks require a server-resolved tenant scope."],
      });
    }

    const tenantDecision = decideTenantAccess({
      actorUserId: authDecision.principal.userId,
      targetOrganizationId,
      activeOrganizationId: authDecision.principal.activeOrganizationId,
      memberships: authDecision.principal.memberships,
      organization: tenantScope.source === "server" ? tenantScope.organization : undefined,
      requiredPermission: input.route.requiredPermission,
    });

    if (!tenantDecision.allowed) {
      return deny(input, {
        outcome: "deny_tenant",
        reasonCodes: tenantDecision.reason ? [tenantDecision.reason] : [],
        requiredActions: tenantDecision.requiredActions,
        limitations: ["Tenant or RBAC access denied before route execution."],
        permissions: tenantDecision.permissions,
      });
    }

    return allow(input, {
      outcome: "allow_scaffold",
      permissions: tenantDecision.permissions,
      limitations: authDecision.limitations,
    });
  }

  return allow(input, {
    outcome: "allow_scaffold",
    permissions: [],
    limitations: authDecision.limitations,
  });
}

export function createAuthRouteGuardSafeMetadata(input: {
  readonly route: AuthRouteGuardRoute;
  readonly tenantScope: AuthRouteTenantScope;
  readonly runtimeReadiness: AuthRuntimeReadinessResult;
  readonly outcome: AuthRouteGuardOutcome;
  readonly allowed: boolean;
  readonly reasonCodes: readonly AuthRouteGuardReason[];
  readonly realDataRequested: boolean;
  readonly tenantEvaluated: boolean;
}): SafeMetadata<AuthRouteGuardSafeMetadataKey> {
  return createSafeMetadata(
    {
      allowed: input.allowed,
      kind: input.route.kind,
      outcome: input.outcome,
      provider_free: true,
      protected_route: input.route.protected,
      real_data_requested: input.realDataRequested,
      reason_count: input.reasonCodes.length,
      required_permission: input.route.requiredPermission ?? null,
      runtime_decision: input.runtimeReadiness.decision,
      tenant_evaluated: input.tenantEvaluated,
      tenant_scoped: input.tenantScope.source === "server",
      tenant_source: input.tenantScope.source,
    },
    AUTH_ROUTE_GUARD_SAFE_METADATA_PROFILE,
  );
}

function routeRequiresTenantScope(route: AuthRouteGuardRoute): boolean {
  return route.requireActiveOrganization || Boolean(route.requiredPermission);
}

function allow(
  input: AuthRouteGuardInput,
  output: {
    readonly outcome: Extract<AuthRouteGuardOutcome, "allow_public" | "allow_scaffold">;
    readonly permissions: readonly OrganizationPermission[];
    readonly limitations: readonly string[];
  },
): AuthRouteGuardDecision {
  const tenantScope = input.tenantScope ?? { source: "none" as const };

  return {
    allowed: true,
    outcome: output.outcome,
    reasonCodes: [],
    requiredActions: [],
    limitations: output.limitations,
    permissions: output.permissions,
    canUseRealData: input.runtimeReadiness.canUseRealData,
    productionAllowed: input.runtimeReadiness.productionAllowed,
    tenantEvaluated: output.permissions.length > 0,
    auditSafeMetadata: createAuthRouteGuardSafeMetadata({
      route: input.route,
      tenantScope,
      runtimeReadiness: input.runtimeReadiness,
      outcome: output.outcome,
      allowed: true,
      reasonCodes: [],
      realDataRequested: input.realDataRequested === true,
      tenantEvaluated: output.permissions.length > 0,
    }),
  };
}

function deny(
  input: AuthRouteGuardInput,
  output: {
    readonly outcome: Exclude<AuthRouteGuardOutcome, "allow_public" | "allow_scaffold">;
    readonly reasonCodes: readonly AuthRouteGuardReason[];
    readonly requiredActions: readonly string[];
    readonly limitations: readonly string[];
    readonly permissions?: readonly OrganizationPermission[];
  },
): AuthRouteGuardDecision {
  const tenantScope = input.tenantScope ?? { source: "none" as const };

  return {
    allowed: false,
    outcome: output.outcome,
    reasonCodes: uniqueReasons(output.reasonCodes),
    requiredActions: uniqueStrings(output.requiredActions),
    limitations: uniqueStrings(output.limitations),
    permissions: output.permissions ?? [],
    canUseRealData: false,
    productionAllowed: false,
    tenantEvaluated: Boolean(output.permissions?.length),
    auditSafeMetadata: createAuthRouteGuardSafeMetadata({
      route: input.route,
      tenantScope,
      runtimeReadiness: input.runtimeReadiness,
      outcome: output.outcome,
      allowed: false,
      reasonCodes: output.reasonCodes,
      realDataRequested: input.realDataRequested === true,
      tenantEvaluated: Boolean(output.permissions?.length),
    }),
  };
}

function uniqueReasons(
  values: readonly AuthRouteGuardReason[],
): readonly AuthRouteGuardReason[] {
  return Array.from(new Set(values));
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
