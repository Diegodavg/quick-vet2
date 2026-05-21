import {
  LocalAuthAdapter,
  type LocalAuthAdapterOptions,
} from "./local-auth-adapter.js";
import { createAuthSafeMetadata } from "./auth-safe-metadata.js";
import type { AuthSafeMetadata } from "./auth-safe-metadata.js";
import type {
  LocalAuthGuardDecision,
  LocalAuthGuardFailureCode,
  LocalAuthRuntimeGuardInput,
} from "./local-auth-guard.js";
import { evaluateLocalAuthRuntimeGuard } from "./local-auth-guard.js";
import {
  buildAuthProviderError,
  type AuthProviderAdapter,
  type AuthProviderSessionRequest,
  type AuthProviderSessionResult,
  type AuthProviderSignOutRequest,
  type AuthProviderSignOutResult,
  type AuthProviderUserResult,
} from "./provider-adapter.js";
import {
  buildDefaultRealAuthAdapterContractInput,
  evaluateRealAuthAdapterContract,
  type RealAuthAdapterContractBlockerCode,
  type RealAuthAdapterContractInput,
  type RealAuthAdapterContractResult,
  type RealAuthProvider,
} from "./real-auth-adapter-contract.js";
import type { AuthProvider } from "./types.js";

export type AuthProviderSelectionOutcome =
  | "local_adapter_selected"
  | "real_adapter_unavailable"
  | "selection_blocked";

export type AuthProviderSelectionAdapterKind =
  | "local_dev"
  | "unavailable_real"
  | "none";

export type AuthProviderSelectionReasonCode =
  | LocalAuthGuardFailureCode
  | RealAuthAdapterContractBlockerCode
  | "unsupported_provider"
  | "provider_contract_mismatch"
  | "real_adapter_not_implemented";

export interface AuthProviderSelectionInput {
  readonly requestedProvider: AuthProvider;
  readonly localRuntimeGuard?: LocalAuthRuntimeGuardInput;
  readonly localAdapterOptions?: Omit<LocalAuthAdapterOptions, "runtimeGuard">;
  readonly realAuthContract?: RealAuthAdapterContractInput;
}

export interface AuthProviderSelectionSafeSummary {
  readonly provider: AuthProvider;
  readonly outcome: AuthProviderSelectionOutcome;
  readonly adapterKind: AuthProviderSelectionAdapterKind;
  readonly reasonCount: number;
  readonly providerFree: true;
  readonly middlewareInstalled: false;
  readonly realSdkInstalled: false;
  readonly canUseRealData: false;
}

export interface AuthProviderSelectionDecision {
  readonly provider: AuthProvider;
  readonly outcome: AuthProviderSelectionOutcome;
  readonly adapterKind: AuthProviderSelectionAdapterKind;
  readonly adapter?: AuthProviderAdapter;
  readonly realAuthContract?: RealAuthAdapterContractResult;
  readonly localAuthGuard?: LocalAuthGuardDecision;
  readonly reasonCodes: readonly AuthProviderSelectionReasonCode[];
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly middlewareInstalled: false;
  readonly realSdkInstalled: false;
  readonly safeSummary: AuthProviderSelectionSafeSummary;
  readonly auditSafeMetadata: AuthSafeMetadata;
}

export const AUTH_PROVIDER_SELECTION_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  networkRequired: false,
  sdkRequired: false,
  credentialsRequired: false,
  realUserDataRequired: false,
  realTenantDataRequired: false,
  realClinicalDataRequired: false,
  middlewareInstalled: false,
  deterministicOnly: true,
} as const;

const REAL_AUTH_PROVIDERS = new Set<AuthProvider>(["clerk", "supabase", "authjs"]);

export function selectAuthProviderAdapter(
  input: AuthProviderSelectionInput,
): AuthProviderSelectionDecision {
  if (input.requestedProvider === "local_dev") {
    return selectLocalAuthAdapter(input);
  }

  if (REAL_AUTH_PROVIDERS.has(input.requestedProvider)) {
    return selectUnavailableRealAuthAdapter(input.requestedProvider as RealAuthProvider, input);
  }

  return blockedSelection({
    provider: input.requestedProvider,
    reasonCodes: ["unsupported_provider"],
    requiredActions: [
      "Choose local_dev for deterministic local work or a supported real provider candidate.",
    ],
    limitations: ["No auth adapter was selected."],
  });
}

export class UnavailableRealAuthAdapter implements AuthProviderAdapter {
  readonly provider: RealAuthProvider;
  readonly contract: RealAuthAdapterContractResult;

  constructor(input: {
    readonly provider: RealAuthProvider;
    readonly contract: RealAuthAdapterContractResult;
  }) {
    this.provider = input.provider;
    this.contract = input.contract;
  }

  async getSession(request: AuthProviderSessionRequest = {}): Promise<AuthProviderSessionResult> {
    void request;

    return {
      ok: false,
      provider: this.provider,
      error: this.sessionUnavailableError(),
    };
  }

  async requireUser(request: AuthProviderSessionRequest = {}): Promise<AuthProviderUserResult> {
    void request;

    return {
      ok: false,
      provider: this.provider,
      error: this.sessionUnavailableError(),
    };
  }

  async signOut(request: AuthProviderSignOutRequest = {}): Promise<AuthProviderSignOutResult> {
    void request;

    return {
      ok: false,
      provider: this.provider,
      error: buildAuthProviderError({
        code: "unsupported_operation",
        message: "Real auth sign-out is unavailable until the provider adapter is implemented.",
        recoverable: false,
        requiredActions: this.requiredActions(),
      }),
    };
  }

  private sessionUnavailableError() {
    return buildAuthProviderError({
      code: "session_unavailable",
      message: "Real auth provider adapter is intentionally unavailable in provider-free mode.",
      recoverable: false,
      requiredActions: this.requiredActions(),
    });
  }

  private requiredActions(): readonly string[] {
    return uniqueStrings([
      "Do not install or call a real auth SDK in this provider-free selection layer.",
      "Complete the real auth adapter ADR, credentials, cost approval, LGPD review, and integration tests first.",
      ...this.contract.requiredActions,
    ]);
  }
}

export function createUnavailableRealAuthAdapter(input: {
  readonly provider: RealAuthProvider;
  readonly contract?: RealAuthAdapterContractResult;
}): UnavailableRealAuthAdapter {
  const contract =
    input.contract ??
    evaluateRealAuthAdapterContract(buildDefaultRealAuthAdapterContractInput(input.provider));

  return new UnavailableRealAuthAdapter({
    provider: input.provider,
    contract,
  });
}

function selectLocalAuthAdapter(
  input: AuthProviderSelectionInput,
): AuthProviderSelectionDecision {
  const guard = evaluateLocalAuthRuntimeGuard(input.localRuntimeGuard);

  if (!guard.allowed) {
    return blockedSelection({
      provider: "local_dev",
      localAuthGuard: guard,
      reasonCodes: [guard.code],
      requiredActions: guard.requiredActions,
      limitations: ["Local auth adapter is blocked for this runtime."],
    });
  }

  const adapter = new LocalAuthAdapter({
    ...input.localAdapterOptions,
    runtimeGuard: input.localRuntimeGuard,
  });

  return selected({
    provider: "local_dev",
    outcome: "local_adapter_selected",
    adapterKind: "local_dev",
    adapter,
    localAuthGuard: guard,
    reasonCodes: [],
    requiredActions: [],
    limitations: [
      "Local auth uses deterministic fixtures only and must not process real user, tenant, clinical, billing, file, or WhatsApp data.",
    ],
  });
}

function selectUnavailableRealAuthAdapter(
  provider: RealAuthProvider,
  input: AuthProviderSelectionInput,
): AuthProviderSelectionDecision {
  const contractInput =
    input.realAuthContract ?? buildDefaultRealAuthAdapterContractInput(provider);

  if (contractInput.provider !== provider) {
    return blockedSelection({
      provider,
      reasonCodes: ["provider_contract_mismatch"],
      requiredActions: [
        "Evaluate the real auth contract for the same provider requested by the selection layer.",
      ],
      limitations: ["No real auth adapter was selected."],
    });
  }

  const contract = evaluateRealAuthAdapterContract(contractInput);
  const adapter = createUnavailableRealAuthAdapter({ provider, contract });

  return selected({
    provider,
    outcome: "real_adapter_unavailable",
    adapterKind: "unavailable_real",
    adapter,
    realAuthContract: contract,
    reasonCodes: uniqueReasons([
      "real_adapter_not_implemented",
      ...contract.blockers.map((blocker) => blocker.code),
    ]),
    requiredActions: uniqueStrings([
      "Keep the real provider adapter unavailable until SDK, credentials, cost approval, LGPD review, and integration tests are complete.",
      ...contract.requiredActions,
    ]),
    limitations: [
      "The returned real provider adapter is a fail-closed placeholder and cannot authenticate real users.",
    ],
  });
}

function selected(input: {
  readonly provider: AuthProvider;
  readonly outcome: Exclude<AuthProviderSelectionOutcome, "selection_blocked">;
  readonly adapterKind: Exclude<AuthProviderSelectionAdapterKind, "none">;
  readonly adapter: AuthProviderAdapter;
  readonly realAuthContract?: RealAuthAdapterContractResult;
  readonly localAuthGuard?: LocalAuthGuardDecision;
  readonly reasonCodes: readonly AuthProviderSelectionReasonCode[];
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
}): AuthProviderSelectionDecision {
  return {
    provider: input.provider,
    outcome: input.outcome,
    adapterKind: input.adapterKind,
    adapter: input.adapter,
    realAuthContract: input.realAuthContract,
    localAuthGuard: input.localAuthGuard,
    reasonCodes: uniqueReasons(input.reasonCodes),
    requiredActions: uniqueStrings(input.requiredActions),
    limitations: uniqueStrings(input.limitations),
    canUseRealData: false,
    productionAllowed: false,
    middlewareInstalled: false,
    realSdkInstalled: false,
    safeSummary: safeSummary({
      provider: input.provider,
      outcome: input.outcome,
      adapterKind: input.adapterKind,
      reasonCodes: input.reasonCodes,
    }),
    auditSafeMetadata: authProviderSelectionSafeMetadata({
      provider: input.provider,
      outcome: input.outcome,
      adapterKind: input.adapterKind,
      reasonCodes: input.reasonCodes,
      localAuthGuard: input.localAuthGuard,
    }),
  };
}

function blockedSelection(input: {
  readonly provider: AuthProvider;
  readonly localAuthGuard?: LocalAuthGuardDecision;
  readonly reasonCodes: readonly AuthProviderSelectionReasonCode[];
  readonly requiredActions: readonly string[];
  readonly limitations: readonly string[];
}): AuthProviderSelectionDecision {
  return {
    provider: input.provider,
    outcome: "selection_blocked",
    adapterKind: "none",
    localAuthGuard: input.localAuthGuard,
    reasonCodes: uniqueReasons(input.reasonCodes),
    requiredActions: uniqueStrings(input.requiredActions),
    limitations: uniqueStrings(input.limitations),
    canUseRealData: false,
    productionAllowed: false,
    middlewareInstalled: false,
    realSdkInstalled: false,
    safeSummary: safeSummary({
      provider: input.provider,
      outcome: "selection_blocked",
      adapterKind: "none",
      reasonCodes: input.reasonCodes,
    }),
    auditSafeMetadata: authProviderSelectionSafeMetadata({
      provider: input.provider,
      outcome: "selection_blocked",
      adapterKind: "none",
      reasonCodes: input.reasonCodes,
      localAuthGuard: input.localAuthGuard,
    }),
  };
}

function safeSummary(input: {
  readonly provider: AuthProvider;
  readonly outcome: AuthProviderSelectionOutcome;
  readonly adapterKind: AuthProviderSelectionAdapterKind;
  readonly reasonCodes: readonly AuthProviderSelectionReasonCode[];
}): AuthProviderSelectionSafeSummary {
  return {
    provider: input.provider,
    outcome: input.outcome,
    adapterKind: input.adapterKind,
    reasonCount: uniqueReasons(input.reasonCodes).length,
    providerFree: true,
    middlewareInstalled: false,
    realSdkInstalled: false,
    canUseRealData: false,
  };
}

function uniqueReasons(
  values: readonly AuthProviderSelectionReasonCode[],
): readonly AuthProviderSelectionReasonCode[] {
  return Array.from(new Set(values));
}

function authProviderSelectionSafeMetadata(input: {
  readonly provider: AuthProvider;
  readonly outcome: AuthProviderSelectionOutcome;
  readonly adapterKind: AuthProviderSelectionAdapterKind;
  readonly reasonCodes: readonly AuthProviderSelectionReasonCode[];
  readonly localAuthGuard?: LocalAuthGuardDecision;
}): AuthSafeMetadata {
  return createAuthSafeMetadata({
    surface: "auth_provider_selection",
    action: "select_provider_adapter",
    provider: input.provider,
    outcome: input.outcome,
    adapterKind: input.adapterKind,
    reasonCount: uniqueReasons(input.reasonCodes).length,
    providerFree: true,
    localAuthAllowed: input.localAuthGuard?.allowed ?? false,
    middlewareInstalled: false,
    realSdkInstalled: false,
    canAuthenticateUser: false,
    canUseRealData: false,
    productionAllowed: false,
    rawProviderPayloadIncluded: false,
    piiIncluded: false,
    clinicalDataIncluded: false,
    credentialIncluded: false,
  });
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
