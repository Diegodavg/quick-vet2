import type {
  ISODateTimeString,
  OrganizationId,
} from "../core/types.js";
import {
  buildBillingIdempotencyKey,
  createBillingAuditSafeMetadata,
  createBillingReferenceAuditMetadata,
  createProviderEventId,
  createProviderSubscriptionId,
  QUICKVET_PRO_PLAN_CODE,
  QUICKVET_STARTER_PLAN_CODE,
} from "./billing-policy.js";
import type {
  BillingCurrency,
  BillingPlan,
  BillingPlanCode,
  BillingProvider,
  BillingProviderEvent,
  BillingProviderEventAction,
  BillingProviderPaymentId,
  BillingProviderPaymentStatus,
  BillingWebhookEnvelope,
  BillingWebhookSignatureState,
} from "./types.js";

export const MERCADO_PAGO_BILLING_PROVIDER: BillingProvider = "mercado_pago";

export const MERCADO_PAGO_CONTRACT_BOUNDARY = {
  provider: MERCADO_PAGO_BILLING_PROVIDER,
  sdkCallsAllowed: false,
  apiCallsAllowed: false,
  credentialsAllowed: false,
  rawWebhookStorageAllowed: false,
  deterministicContractsOnly: true,
} as const;

export interface MercadoPagoPreapprovalPlanPayload {
  readonly reason: string;
  readonly auto_recurring: {
    readonly frequency: 1;
    readonly frequency_type: "months";
    readonly transaction_amount: number;
    readonly currency_id: BillingCurrency;
  };
  readonly back_url: string;
}

export interface MercadoPagoPendingPreapprovalPayload {
  readonly reason: string;
  readonly preapproval_plan_id?: string;
  readonly external_reference: string;
  readonly payer_email: string;
  readonly auto_recurring: {
    readonly frequency: 1;
    readonly frequency_type: "months";
    readonly transaction_amount: number;
    readonly currency_id: BillingCurrency;
  };
  readonly back_url: string;
  readonly status: "pending";
}

export type MercadoPagoCheckoutPlanSlug = "starter" | "pro";

export type MercadoPagoAccessTokenStatus =
  | "missing"
  | "production_access_token"
  | "test_access_token"
  | "unexpected_shape";

export type MercadoPagoCheckoutRedirectStatus =
  | "ready"
  | "unsupported_plan"
  | "missing_plan_id";

export interface MercadoPagoCheckoutRedirectDecision {
  readonly ok: boolean;
  readonly status: MercadoPagoCheckoutRedirectStatus;
  readonly planSlug?: MercadoPagoCheckoutPlanSlug;
  readonly planCode?: BillingPlanCode;
  readonly redirectUrl?: string;
  readonly missingConfig?: readonly string[];
  readonly safeMetadata: Readonly<Record<string, string | boolean | number | null>>;
}

export type MercadoPagoContractPaymentStatus =
  | "approved"
  | "authorized"
  | "paid"
  | "accredited"
  | "pending"
  | "in_process"
  | "rejected"
  | "cancelled"
  | "canceled"
  | "refunded"
  | "charged_back"
  | "unknown";

export interface MercadoPagoWebhookContractInput {
  readonly providerEventId: string;
  readonly eventType: string;
  readonly receivedAt: ISODateTimeString;
  readonly occurredAt?: ISODateTimeString;
  readonly organizationId?: OrganizationId;
  readonly providerSubscriptionId?: string;
  readonly providerPaymentId?: string;
  readonly planCode?: BillingPlanCode;
  readonly amountCents?: number;
  readonly currency?: BillingCurrency;
  readonly paymentStatus?: MercadoPagoContractPaymentStatus;
  readonly action?: BillingProviderEventAction;
  readonly signaturePresent?: boolean;
  readonly deliveryAttempt?: number;
  readonly safeMetadata?: Readonly<Record<string, unknown>>;
}

export function buildMercadoPagoPreapprovalPlanPayload(input: {
  readonly plan: BillingPlan;
  readonly backUrl: string;
  readonly productName?: string;
}): MercadoPagoPreapprovalPlanPayload {
  if (input.plan.provider !== MERCADO_PAGO_BILLING_PROVIDER) {
    throw new Error("unsupported_billing_provider_for_mercado_pago_plan");
  }

  if (input.plan.interval !== "monthly") {
    throw new Error("unsupported_billing_interval_for_mercado_pago_plan");
  }

  return {
    reason: `${buildMercadoPagoPlanReason(input.productName ?? "QuickVet Pro", input.plan.displayName)} - assinatura mensal`,
    auto_recurring: {
      frequency: 1,
      frequency_type: "months",
      transaction_amount: centsToMercadoPagoAmount(input.plan.amountCents),
      currency_id: input.plan.currency,
    },
    back_url: input.backUrl,
  };
}

export function buildMercadoPagoPendingPreapprovalPayload(input: {
  readonly plan: BillingPlan;
  readonly payerEmail: string;
  readonly externalReference: string;
  readonly backUrl: string;
  readonly preapprovalPlanId?: string;
  readonly productName?: string;
}): MercadoPagoPendingPreapprovalPayload {
  if (input.plan.provider !== MERCADO_PAGO_BILLING_PROVIDER) {
    throw new Error("unsupported_billing_provider_for_mercado_pago_preapproval");
  }

  if (input.plan.interval !== "monthly") {
    throw new Error("unsupported_billing_interval_for_mercado_pago_preapproval");
  }

  return {
    reason: `${buildMercadoPagoPlanReason(input.productName ?? "QuickVet Pro", input.plan.displayName)} - assinatura mensal`,
    ...(input.preapprovalPlanId?.trim()
      ? { preapproval_plan_id: input.preapprovalPlanId.trim() }
      : {}),
    external_reference: input.externalReference,
    payer_email: input.payerEmail.trim().toLowerCase(),
    auto_recurring: {
      frequency: 1,
      frequency_type: "months",
      transaction_amount: centsToMercadoPagoAmount(input.plan.amountCents),
      currency_id: input.plan.currency,
    },
    back_url: input.backUrl,
    status: "pending",
  };
}

export function resolveMercadoPagoCheckoutRedirect(input: {
  readonly planSlug: string | null | undefined;
  readonly starterPlanId?: string;
  readonly proPlanId?: string;
}): MercadoPagoCheckoutRedirectDecision {
  const planSlug = normalizeCheckoutPlanSlug(input.planSlug);

  if (!planSlug) {
    return {
      ok: false,
      status: "unsupported_plan",
      missingConfig: [],
      safeMetadata: {
        status: "unsupported_plan",
        plan_supported: false,
        plan_id_configured: false,
      },
    };
  }

  const planId = planSlug === "starter" ? input.starterPlanId?.trim() : input.proPlanId?.trim();
  const planCode = planSlug === "starter" ? QUICKVET_STARTER_PLAN_CODE : QUICKVET_PRO_PLAN_CODE;
  const missingConfig =
    planId && planId.length > 0
      ? []
      : [planSlug === "starter" ? "MERCADO_PAGO_STARTER_PLAN_ID" : "MERCADO_PAGO_PRO_PLAN_ID"];

  if (missingConfig.length > 0) {
    return {
      ok: false,
      status: "missing_plan_id",
      planSlug,
      planCode,
      missingConfig,
      safeMetadata: {
        status: "missing_plan_id",
        plan_supported: true,
        plan_slug: planSlug,
        plan_id_configured: false,
      },
    };
  }

  const readyPlanId = planId as string;

  return {
    ok: true,
    status: "ready",
    planSlug,
    planCode,
    redirectUrl: buildMercadoPagoCheckoutUrl(readyPlanId),
    missingConfig,
    safeMetadata: {
      status: "ready",
      plan_supported: true,
      plan_slug: planSlug,
      plan_id_configured: true,
    },
  };
}

export function classifyMercadoPagoAccessToken(value: string | null | undefined): MercadoPagoAccessTokenStatus {
  const normalized = value?.trim();

  if (!normalized) {
    return "missing";
  }

  if (normalized.startsWith("APP_USR-")) {
    return "production_access_token";
  }

  if (normalized.startsWith("TEST-")) {
    return "test_access_token";
  }

  return "unexpected_shape";
}

export function buildMercadoPagoWebhookEnvelope(
  input: MercadoPagoWebhookContractInput,
): BillingWebhookEnvelope {
  const providerEventId = createProviderEventId(input.providerEventId);
  const providerSubscriptionId = input.providerSubscriptionId
    ? createProviderSubscriptionId(input.providerSubscriptionId)
    : undefined;

  return {
    provider: MERCADO_PAGO_BILLING_PROVIDER,
    providerEventId,
    idempotencyKey: buildBillingIdempotencyKey({
      provider: MERCADO_PAGO_BILLING_PROVIDER,
      providerEventId,
      providerSubscriptionId,
    }),
    eventType: input.eventType,
    receivedAt: input.receivedAt,
    occurredAt: input.occurredAt,
    providerSubscriptionId,
    providerPaymentId: input.providerPaymentId
      ? (input.providerPaymentId as BillingProviderPaymentId)
      : undefined,
    signatureState: getSignatureState(input.signaturePresent),
    deliveryAttempt: input.deliveryAttempt,
    auditSafeMetadata: createBillingAuditSafeMetadata({
      ...input.safeMetadata,
      provider: MERCADO_PAGO_BILLING_PROVIDER,
      event_type: input.eventType,
      payment_status: input.paymentStatus ?? "unknown",
      signature_present: input.signaturePresent ?? false,
      delivery_attempt: input.deliveryAttempt ?? 1,
      contract_mode: "provider_free",
    }),
  };
}

export function buildMercadoPagoProviderEvent(
  input: MercadoPagoWebhookContractInput,
): BillingProviderEvent {
  const envelope = buildMercadoPagoWebhookEnvelope(input);
  const action = input.action ?? inferMercadoPagoEventAction(input);

  return {
    provider: MERCADO_PAGO_BILLING_PROVIDER,
    providerEventId: envelope.providerEventId,
    idempotencyKey: envelope.idempotencyKey,
    action,
    eventType: envelope.eventType,
    receivedAt: envelope.receivedAt,
    occurredAt: envelope.occurredAt,
    organizationId: input.organizationId,
    providerSubscriptionId: envelope.providerSubscriptionId,
    providerPaymentId: envelope.providerPaymentId,
    providerPaymentStatus: normalizePaymentStatus(input.paymentStatus),
    planCode: input.planCode,
    amountCents: input.amountCents,
    currency: input.currency,
    auditSafeMetadata: createBillingAuditSafeMetadata({
      ...envelope.auditSafeMetadata,
      ...createBillingReferenceAuditMetadata({
        organizationId: input.organizationId,
        provider: MERCADO_PAGO_BILLING_PROVIDER,
        providerEventId: envelope.providerEventId,
        idempotencyKey: envelope.idempotencyKey,
      }),
      inferred_action: action,
      provider_subscription_present: envelope.providerSubscriptionId !== undefined,
      provider_payment_present: envelope.providerPaymentId !== undefined,
    }),
  };
}

export function inferMercadoPagoEventAction(
  input: Pick<MercadoPagoWebhookContractInput, "eventType" | "paymentStatus">,
): BillingProviderEventAction {
  const eventType = input.eventType.toLowerCase();
  const paymentStatus = input.paymentStatus?.toLowerCase() ?? "unknown";

  if (isApprovedPaymentStatus(paymentStatus)) {
    return eventType.includes("subscription") ? "subscription_active" : "payment_approved";
  }

  if (paymentStatus === "pending" || paymentStatus === "in_process") {
    return "payment_pending";
  }

  if (isRejectedPaymentStatus(paymentStatus)) {
    return "payment_rejected";
  }

  if (eventType.includes("cancel")) {
    return "subscription_canceled";
  }

  if (eventType.includes("past_due") || eventType.includes("overdue")) {
    return "subscription_past_due";
  }

  if (eventType.includes("block") || eventType.includes("suspend")) {
    return "subscription_blocked";
  }

  if (eventType.includes("subscription") || eventType.includes("preapproval")) {
    return "subscription_updated";
  }

  return "webhook_unknown";
}

export function isMercadoPagoPaymentApprovedEvent(event: BillingProviderEvent): boolean {
  return (
    event.provider === MERCADO_PAGO_BILLING_PROVIDER &&
    (event.action === "payment_approved" || event.action === "subscription_active")
  );
}

function getSignatureState(signaturePresent: boolean | undefined): BillingWebhookSignatureState {
  if (signaturePresent === true) {
    return "present_unverified_contract_only";
  }

  if (signaturePresent === false) {
    return "missing_contract_only";
  }

  return "not_applicable_contract_only";
}

function normalizePaymentStatus(
  status: MercadoPagoContractPaymentStatus | undefined,
): BillingProviderPaymentStatus {
  if (!status) {
    return "unknown";
  }

  if (status === "paid" || status === "accredited") {
    return "approved";
  }

  if (status === "cancelled") {
    return "canceled";
  }

  return status;
}

function isApprovedPaymentStatus(status: string): boolean {
  return status === "approved" || status === "authorized" || status === "paid" || status === "accredited";
}

function isRejectedPaymentStatus(status: string): boolean {
  return (
    status === "rejected" ||
    status === "cancelled" ||
    status === "canceled" ||
    status === "refunded" ||
    status === "charged_back"
  );
}

function centsToMercadoPagoAmount(amountCents: number): number {
  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    throw new Error("invalid_mercado_pago_plan_amount");
  }

  return Number((Math.round(amountCents) / 100).toFixed(2));
}

function buildMercadoPagoPlanReason(productName: string, planName: string): string {
  const safeProductName = productName.trim();
  const safePlanName = planName.trim();

  if (safeProductName.toLowerCase().endsWith(safePlanName.toLowerCase())) {
    return safeProductName;
  }

  return `${safeProductName} ${safePlanName}`;
}

export function normalizeCheckoutPlanSlug(
  value: string | null | undefined,
): MercadoPagoCheckoutPlanSlug | undefined {
  const normalized = value?.trim().toLowerCase();

  if (normalized === "starter" || normalized === "pro") {
    return normalized;
  }

  return undefined;
}

function buildMercadoPagoCheckoutUrl(planId: string): string {
  return `https://www.mercadopago.com.br/subscriptions/checkout?preapproval_plan_id=${encodeURIComponent(planId)}`;
}
