import {
  createAuditSafeMetadata,
  evaluateAuditEventPolicy,
} from "../audit/index.js";
import type {
  AuditCorrelationId,
  AuditEventAction,
  AuditEventOutcome,
  AuditEventPolicyDecision,
  AuditSafeMetadata,
  AuditTargetRef,
  AuditTenantScopeSource,
} from "../audit/index.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../core/types.js";
import { redactAuthSafeMetadata } from "./auth-safe-metadata.js";
import type { AuthSafeMetadata } from "./auth-safe-metadata.js";

export type AuthAuditEventAction =
  | "auth.login_failed_pre_tenant"
  | "auth.provider_callback_rejected"
  | "auth.logout";

export type AuthAuditEventDecision =
  | "auth_audit_event_ready"
  | "blocked_before_audit"
  | "must_ask_user";

export type AuthAuditEventBlockerCode =
  | "auth_metadata_forbidden_keys"
  | "auth_metadata_unknown_keys"
  | "raw_provider_payload_included"
  | "raw_subject_included"
  | "pii_included"
  | "clinical_data_included"
  | "credential_included"
  | "audit_metadata_not_minimized"
  | "audit_policy_denied"
  | "cost_or_credentials_required"
  | "real_data_requested"
  | "production_requested";

export interface AuthAuditEventContractInput {
  readonly action: AuthAuditEventAction;
  readonly occurredAt: ISODateTimeString;
  readonly authMetadata?: Readonly<Record<string, unknown>>;
  readonly organizationId?: OrganizationId;
  readonly actorUserId?: UserId;
  readonly target?: AuditTargetRef;
  readonly outcome?: AuditEventOutcome;
  readonly reasonCode?: string;
  readonly correlationId?: AuditCorrelationId;
  readonly tenantScopeSource?: AuditTenantScopeSource;
  readonly costApprovalRequired?: boolean;
  readonly realDataRequested?: boolean;
  readonly productionUseRequested?: boolean;
  readonly localEvidence?: readonly string[];
}

export interface AuthAuditEventBlocker {
  readonly code: AuthAuditEventBlockerCode;
  readonly requiredAction: string;
  readonly blocksAppend: boolean;
  readonly blocksRealData: boolean;
  readonly blocksProduction: boolean;
}

export interface AuthAuditEventSafeSummary {
  readonly action: AuthAuditEventAction;
  readonly decision: AuthAuditEventDecision;
  readonly blockerCount: number;
  readonly localEvidenceCount: number;
  readonly authMetadataAccepted: boolean;
  readonly auditPolicyAllowed: boolean;
  readonly auditEventReady: boolean;
  readonly providerFree: true;
  readonly databaseRequired: false;
  readonly networkRequired: false;
  readonly sdkRequired: false;
  readonly credentialsRequired: false;
  readonly eventPersisted: false;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly rawProviderPayloadIncluded: false;
  readonly rawSubjectIncluded: false;
  readonly piiIncluded: false;
  readonly clinicalDataIncluded: false;
  readonly credentialIncluded: false;
}

export interface AuthAuditEventContractResult {
  readonly action: AuthAuditEventAction;
  readonly decision: AuthAuditEventDecision;
  readonly canContinueLocally: boolean;
  readonly mustAskUserNow: boolean;
  readonly eventReady: boolean;
  readonly canUseRealData: false;
  readonly productionAllowed: false;
  readonly eventPersisted: false;
  readonly authSafeMetadata: AuthSafeMetadata;
  readonly auditSafeMetadata: AuditSafeMetadata;
  readonly auditPolicyDecision?: AuditEventPolicyDecision;
  readonly blockers: readonly AuthAuditEventBlocker[];
  readonly requiredActions: readonly string[];
  readonly safeSummary: AuthAuditEventSafeSummary;
}

export const AUTH_AUDIT_EVENT_CONTRACT_BOUNDARY = {
  providerFree: true,
  databaseRequired: false,
  networkRequired: false,
  sdkRequired: false,
  credentialsRequired: false,
  realUserDataRequired: false,
  realTenantDataRequired: false,
  realClinicalDataRequired: false,
  eventPersisted: false,
  appendOnlyRequired: true,
  rawAuthMetadataAllowed: false,
  rawProviderPayloadAllowed: false,
  piiAllowed: false,
  clinicalDataAllowed: false,
  deterministicOnly: true,
} as const;

const BLOCKER_ACTIONS: Record<AuthAuditEventBlockerCode, string> = {
  auth_metadata_forbidden_keys:
    "Pass auth events through AuthSafeMetadata before building an audit event.",
  auth_metadata_unknown_keys:
    "Remove non-auth-safe keys before audit event construction.",
  raw_provider_payload_included:
    "Never audit raw provider payloads, tokens, cookies, headers, webhook bodies, or claims.",
  raw_subject_included:
    "Never audit raw provider subject, subject-derived ids, session id, identity id, or user id in auth metadata.",
  pii_included:
    "Never audit email, phone, display name, CRMV, RA, tutor, animal, clinic, or institutional identifiers in auth metadata.",
  clinical_data_included:
    "Auth audit events cannot include clinical text, WhatsApp messages, exams, images, PDFs, prompts, or RAG content.",
  credential_included:
    "Remove tokens, cookies, authorization headers, client secrets, API keys, signatures, and credentials before audit.",
  audit_metadata_not_minimized:
    "Use minimized AuthSafeMetadata only; audit events must contain codes, counts, booleans, and safe enums.",
  audit_policy_denied:
    "Satisfy the audit policy before appending the event, including tenant scope and correlation requirements.",
  cost_or_credentials_required:
    "Ask the user before paid provider features, live credentials, hosted tenants, or production auth traffic.",
  real_data_requested:
    "Ask the user before auditing real users, organizations, sessions, memberships, clinical profiles, or provider traffic.",
  production_requested:
    "Ask the user before enabling production auth audit writes or real customer traffic.",
};

export function evaluateAuthAuditEventContract(
  input: AuthAuditEventContractInput,
): AuthAuditEventContractResult {
  const authMetadataRedaction = redactAuthSafeMetadata(input.authMetadata);
  const authSafeMetadata = authMetadataRedaction.metadataRedacted;
  const initialBlockers = buildAuthAuditEventBlockers({
    input,
    authSafeMetadata,
    forbiddenKeyCount: authMetadataRedaction.forbiddenKeys.length,
    droppedKeyCount: authMetadataRedaction.droppedKeys.length,
  });
  const mustAskUserNow = initialBlockers.some((blocker) =>
    blocker.code === "cost_or_credentials_required" ||
    blocker.code === "real_data_requested" ||
    blocker.code === "production_requested",
  );
  const auditSafeMetadata = buildAuditSafeMetadata({
    input,
    authSafeMetadata,
  });
  const auditPolicyDecision = initialBlockers.length === 0
    ? evaluateAuditEventPolicy({
        action: input.action satisfies AuditEventAction,
        occurredAt: input.occurredAt,
        organizationId: input.organizationId,
        actorUserId: input.actorUserId,
        target: sanitizeAuthAuditTarget(input.target),
        outcome: input.outcome,
        reasonCode: resolveReasonCode(input, authSafeMetadata),
        correlationId: input.correlationId,
        tenantScopeSource: input.tenantScopeSource,
        metadata: auditSafeMetadata,
      })
    : undefined;
  const auditPolicyBlockers =
    auditPolicyDecision && !auditPolicyDecision.allowed
      ? [blocker("audit_policy_denied")]
      : [];
  const blockers = [...initialBlockers, ...auditPolicyBlockers];
  const decision = resolveAuthAuditEventDecision({
    blockers,
    mustAskUserNow,
  });
  const eventReady = decision === "auth_audit_event_ready" && auditPolicyDecision?.allowed === true;

  return {
    action: input.action,
    decision,
    canContinueLocally: !mustAskUserNow,
    mustAskUserNow,
    eventReady,
    canUseRealData: false,
    productionAllowed: false,
    eventPersisted: false,
    authSafeMetadata,
    auditSafeMetadata,
    auditPolicyDecision,
    blockers,
    requiredActions: uniqueStrings(blockers.map((item) => item.requiredAction)),
    safeSummary: {
      action: input.action,
      decision,
      blockerCount: blockers.length,
      localEvidenceCount: input.localEvidence?.length ?? 0,
      authMetadataAccepted: initialBlockers.length === 0,
      auditPolicyAllowed: auditPolicyDecision?.allowed === true,
      auditEventReady: eventReady,
      providerFree: true,
      databaseRequired: false,
      networkRequired: false,
      sdkRequired: false,
      credentialsRequired: false,
      eventPersisted: false,
      canUseRealData: false,
      productionAllowed: false,
      rawProviderPayloadIncluded: false,
      rawSubjectIncluded: false,
      piiIncluded: false,
      clinicalDataIncluded: false,
      credentialIncluded: false,
    },
  };
}

export function buildDefaultAuthAuditEventContractInput(
  action: AuthAuditEventAction = "auth.provider_callback_rejected",
): AuthAuditEventContractInput {
  return {
    action,
    occurredAt: "2026-05-21T12:00:00.000Z" as ISODateTimeString,
    authMetadata: {
      surface: "auth_audit_event",
      providerFree: true,
      auditMetadataOnly: true,
      canUseRealData: false,
      productionAllowed: false,
      rawProviderPayloadIncluded: false,
      rawSubjectIncluded: false,
      piiIncluded: false,
      clinicalDataIncluded: false,
      credentialIncluded: false,
    },
    localEvidence: [
      "auth safe metadata",
      "audit event policy",
      "append-only audit contract",
    ],
  };
}

function buildAuthAuditEventBlockers(input: {
  readonly input: AuthAuditEventContractInput;
  readonly authSafeMetadata: AuthSafeMetadata;
  readonly forbiddenKeyCount: number;
  readonly droppedKeyCount: number;
}): readonly AuthAuditEventBlocker[] {
  const blockers: AuthAuditEventBlocker[] = [];

  if (input.forbiddenKeyCount > 0) {
    blockers.push(blocker("auth_metadata_forbidden_keys"));
  }

  if (input.droppedKeyCount > 0) {
    blockers.push(blocker("auth_metadata_unknown_keys"));
  }

  if (input.authSafeMetadata.rawProviderPayloadIncluded === true) {
    blockers.push(blocker("raw_provider_payload_included"));
  }

  if (input.authSafeMetadata.rawSubjectIncluded === true) {
    blockers.push(blocker("raw_subject_included"));
  }

  if (input.authSafeMetadata.piiIncluded === true) {
    blockers.push(blocker("pii_included"));
  }

  if (input.authSafeMetadata.clinicalDataIncluded === true) {
    blockers.push(blocker("clinical_data_included"));
  }

  if (input.authSafeMetadata.credentialIncluded === true) {
    blockers.push(blocker("credential_included"));
  }

  if (input.authSafeMetadata.auditMetadataOnly !== true) {
    blockers.push(blocker("audit_metadata_not_minimized"));
  }

  if (input.input.costApprovalRequired || input.authSafeMetadata.costApprovalRequired === true) {
    blockers.push(blocker("cost_or_credentials_required"));
  }

  if (
    input.input.realDataRequested ||
    input.authSafeMetadata.realDataRequested === true ||
    input.authSafeMetadata.canUseRealData === true
  ) {
    blockers.push(blocker("real_data_requested"));
  }

  if (
    input.input.productionUseRequested ||
    input.authSafeMetadata.productionAllowed === true
  ) {
    blockers.push(blocker("production_requested"));
  }

  return blockers;
}

function buildAuditSafeMetadata(input: {
  readonly input: AuthAuditEventContractInput;
  readonly authSafeMetadata: AuthSafeMetadata;
}): AuditSafeMetadata {
  return createAuditSafeMetadata({
    reasonCode: resolveReasonCode(input.input, input.authSafeMetadata),
    outcome: input.input.outcome ?? stringValue(input.authSafeMetadata.outcome),
    provider:
      stringValue(input.authSafeMetadata.provider) ??
      stringValue(input.authSafeMetadata.providerCandidate),
    routeFamily: stringValue(input.authSafeMetadata.routeKind),
    permission: stringValue(input.authSafeMetadata.requiredPermission),
    targetFamily: input.input.target?.type ?? "auth_session",
  });
}

function resolveReasonCode(
  input: AuthAuditEventContractInput,
  authSafeMetadata: AuthSafeMetadata,
): string {
  return (
    input.reasonCode ??
    stringValue(authSafeMetadata.reasonCode) ??
    stringValue(authSafeMetadata.decision) ??
    stringValue(authSafeMetadata.outcome) ??
    "auth_audit_event"
  );
}

function sanitizeAuthAuditTarget(
  target: AuditTargetRef | undefined,
): AuditTargetRef | undefined {
  if (!target) {
    return undefined;
  }

  return {
    type: target.type,
    organizationId: target.organizationId,
  };
}

function resolveAuthAuditEventDecision(input: {
  readonly blockers: readonly AuthAuditEventBlocker[];
  readonly mustAskUserNow: boolean;
}): AuthAuditEventDecision {
  if (input.mustAskUserNow) {
    return "must_ask_user";
  }

  if (input.blockers.length > 0) {
    return "blocked_before_audit";
  }

  return "auth_audit_event_ready";
}

function blocker(code: AuthAuditEventBlockerCode): AuthAuditEventBlocker {
  return {
    code,
    requiredAction: BLOCKER_ACTIONS[code],
    blocksAppend: true,
    blocksRealData: true,
    blocksProduction: true,
  };
}

function stringValue(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  return value.trim().length > 0 ? value : undefined;
}

function uniqueStrings(values: readonly string[]): readonly string[] {
  return Array.from(new Set(values));
}
