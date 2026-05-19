export type LocalAuthRuntimeCategory = "development" | "test" | "production_like" | "unknown";

export type LocalAuthGuardFailureCode =
  | "local_auth_environment_required"
  | "local_auth_explicit_enable_required"
  | "local_auth_blocked_in_production_like_environment"
  | "local_auth_environment_unknown";

export interface LocalAuthRuntimeGuardInput {
  readonly runtimeEnvironment?: string;
  readonly allowLocalAuth?: boolean;
  readonly source?: string;
}

export interface LocalAuthGuardAllowedDecision {
  readonly allowed: true;
  readonly provider: "local_dev";
  readonly runtimeCategory: Exclude<LocalAuthRuntimeCategory, "production_like" | "unknown">;
  readonly requiredActions: readonly [];
  readonly safeAuditEventType: "auth.local_adapter_allowed";
}

export interface LocalAuthGuardDeniedDecision {
  readonly allowed: false;
  readonly provider: "local_dev";
  readonly code: LocalAuthGuardFailureCode;
  readonly runtimeCategory: LocalAuthRuntimeCategory;
  readonly recoverable: false;
  readonly message: string;
  readonly requiredActions: readonly string[];
  readonly safeAuditEventType: "auth.local_adapter_blocked_in_production";
}

export type LocalAuthGuardDecision = LocalAuthGuardAllowedDecision | LocalAuthGuardDeniedDecision;

export class LocalAuthProductionGuardError extends Error {
  readonly code: LocalAuthGuardFailureCode;
  readonly decision: LocalAuthGuardDeniedDecision;

  constructor(decision: LocalAuthGuardDeniedDecision) {
    super(decision.message);
    this.name = "LocalAuthProductionGuardError";
    this.code = decision.code;
    this.decision = decision;
  }
}

export function evaluateLocalAuthRuntimeGuard(
  input: LocalAuthRuntimeGuardInput = {},
): LocalAuthGuardDecision {
  const runtimeCategory = getLocalAuthRuntimeCategory(input.runtimeEnvironment);

  if (!input.runtimeEnvironment?.trim()) {
    return denyLocalAuth({
      code: "local_auth_environment_required",
      runtimeCategory,
      message: "Local development auth requires an explicit runtime environment input.",
      requiredActions: [
        "Pass runtimeEnvironment from the framework bootstrap layer.",
        "Use a real auth provider in production.",
      ],
    });
  }

  if (runtimeCategory === "production_like") {
    return denyLocalAuth({
      code: "local_auth_blocked_in_production_like_environment",
      runtimeCategory,
      message: "Local development auth is blocked in production-like runtimes.",
      requiredActions: [
        "Configure a real auth provider before serving protected routes.",
        "Do not fall back to local_dev when a real provider is missing or unavailable.",
      ],
    });
  }

  if (runtimeCategory === "unknown") {
    return denyLocalAuth({
      code: "local_auth_environment_unknown",
      runtimeCategory,
      message: "Local development auth is blocked for unknown runtime environments.",
      requiredActions: [
        "Map the runtime to development or test before enabling local auth.",
        "Use a real auth provider for hosted or shared environments.",
      ],
    });
  }

  if (input.allowLocalAuth !== true) {
    return denyLocalAuth({
      code: "local_auth_explicit_enable_required",
      runtimeCategory,
      message: "Local development auth must be explicitly enabled for development or test runtime.",
      requiredActions: [
        "Set allowLocalAuth to true only in local development or deterministic tests.",
        "Keep local_dev disabled for production, preview, and staging.",
      ],
    });
  }

  return {
    allowed: true,
    provider: "local_dev",
    runtimeCategory,
    requiredActions: [],
    safeAuditEventType: "auth.local_adapter_allowed",
  };
}

export function assertLocalAuthRuntimeAllowed(
  input: LocalAuthRuntimeGuardInput = {},
): LocalAuthGuardAllowedDecision {
  const decision = evaluateLocalAuthRuntimeGuard(input);

  if (!decision.allowed) {
    throw new LocalAuthProductionGuardError(decision);
  }

  return decision;
}

export function isLocalAuthRuntimeAllowed(input: LocalAuthRuntimeGuardInput = {}): boolean {
  return evaluateLocalAuthRuntimeGuard(input).allowed;
}

export function getLocalAuthRuntimeCategory(runtimeEnvironment?: string): LocalAuthRuntimeCategory {
  const normalized = runtimeEnvironment?.trim().toLowerCase();

  if (!normalized) {
    return "unknown";
  }

  if (["development", "dev", "local"].includes(normalized)) {
    return "development";
  }

  if (["test", "testing", "ci"].includes(normalized)) {
    return "test";
  }

  if (
    [
      "production",
      "prod",
      "staging",
      "stage",
      "preview",
      "vercel",
      "netlify",
      "render",
      "railway",
      "fly",
      "heroku",
    ].includes(normalized)
  ) {
    return "production_like";
  }

  return "unknown";
}

function denyLocalAuth(input: {
  readonly code: LocalAuthGuardFailureCode;
  readonly runtimeCategory: LocalAuthRuntimeCategory;
  readonly message: string;
  readonly requiredActions: readonly string[];
}): LocalAuthGuardDeniedDecision {
  return {
    allowed: false,
    provider: "local_dev",
    code: input.code,
    runtimeCategory: input.runtimeCategory,
    recoverable: false,
    message: input.message,
    requiredActions: input.requiredActions,
    safeAuditEventType: "auth.local_adapter_blocked_in_production",
  };
}
