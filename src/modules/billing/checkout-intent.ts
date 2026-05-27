import { createHash, randomBytes } from "node:crypto";

import { getStore } from "@netlify/blobs";

import type { ISODateTimeString } from "../core/types.js";
import { buildWhatsAppMvpContactHash } from "../whatsapp/index.js";
import {
  INITIAL_BILLING_PLANS,
  QUICKVET_PRO_PLAN_CODE,
  QUICKVET_STARTER_PLAN_CODE,
} from "./billing-policy.js";
import type { BillingPlan, BillingPlanCode } from "./types.js";
import {
  type MercadoPagoCheckoutPlanSlug,
  normalizeCheckoutPlanSlug,
} from "./mercado-pago-contracts.js";

const STORE_NAME = "quickvet-billing-checkout-intents";
const FALLBACK_SALT = "quickvet-billing-checkout-intent-v1-fallback-salt";

const localIntentStore = new Map<string, BillingCheckoutIntentRecord>();
const localProviderSubscriptionIndex = new Map<string, string>();

export type BillingCheckoutIntentStatus =
  | "created"
  | "provider_subscription_created"
  | "activated";

export interface BillingCheckoutIntentRecord {
  readonly intentId: string;
  readonly planSlug: MercadoPagoCheckoutPlanSlug;
  readonly planCode: BillingPlanCode;
  readonly provider: "mercado_pago";
  readonly contactHash: string;
  readonly contactLast4: string;
  readonly payerEmailHash: string;
  readonly customerNameHash: string;
  readonly createdAt: ISODateTimeString;
  readonly status: BillingCheckoutIntentStatus;
  readonly providerSubscriptionHash?: string;
  readonly providerSubscriptionLinkedAt?: ISODateTimeString;
  readonly activatedAt?: ISODateTimeString;
}

export interface BillingCheckoutIntentActivationLookup {
  readonly checkoutIntentId?: string;
  readonly providerSubscriptionId?: string;
  readonly salt?: string;
}

interface ProviderSubscriptionIndexRecord {
  readonly intentId: string;
  readonly providerSubscriptionHash: string;
  readonly linkedAt: ISODateTimeString;
}

export function resolveBillingCheckoutPlan(
  value: string | null | undefined,
): { readonly planSlug: MercadoPagoCheckoutPlanSlug; readonly plan: BillingPlan } | undefined {
  const planSlug = normalizeCheckoutPlanSlug(value);

  if (!planSlug) {
    return undefined;
  }

  const planCode = planSlug === "starter" ? QUICKVET_STARTER_PLAN_CODE : QUICKVET_PRO_PLAN_CODE;
  const plan = INITIAL_BILLING_PLANS.find((candidate) => candidate.code === planCode && candidate.active);

  if (!plan) {
    return undefined;
  }

  return {
    planSlug,
    plan,
  };
}

export async function createBillingCheckoutIntent(input: {
  readonly planSlug: MercadoPagoCheckoutPlanSlug;
  readonly contactPhone: string;
  readonly payerEmail: string;
  readonly customerName: string;
  readonly createdAt: ISODateTimeString;
  readonly salt?: string;
}): Promise<BillingCheckoutIntentRecord> {
  const plan = resolveBillingCheckoutPlan(input.planSlug)?.plan;

  if (!plan) {
    throw new Error("unsupported_checkout_intent_plan");
  }

  const normalizedContact = normalizePhone(input.contactPhone);
  const normalizedEmail = normalizeEmail(input.payerEmail);
  const normalizedName = normalizeName(input.customerName);

  if (!isValidContactPhone(normalizedContact)) {
    throw new Error("invalid_checkout_intent_contact_phone");
  }

  if (!isValidEmail(normalizedEmail)) {
    throw new Error("invalid_checkout_intent_email");
  }

  if (normalizedName.length < 2) {
    throw new Error("invalid_checkout_intent_customer_name");
  }

  const record: BillingCheckoutIntentRecord = {
    intentId: createIntentId(),
    planSlug: input.planSlug,
    planCode: plan.code,
    provider: "mercado_pago",
    contactHash: buildWhatsAppMvpContactHash({
      contactPhone: normalizedContact,
      salt: input.salt,
    }),
    contactLast4: normalizedContact.slice(-4),
    payerEmailHash: buildSafeHash({
      kind: "payer_email",
      value: normalizedEmail,
      salt: input.salt,
    }),
    customerNameHash: buildSafeHash({
      kind: "customer_name",
      value: normalizedName,
      salt: input.salt,
    }),
    createdAt: input.createdAt,
    status: "created",
  };

  await writeCheckoutIntent(record);

  return record;
}

export async function linkBillingCheckoutIntentToProviderSubscription(input: {
  readonly intentId: string;
  readonly providerSubscriptionId: string;
  readonly linkedAt: ISODateTimeString;
  readonly salt?: string;
}): Promise<BillingCheckoutIntentRecord | undefined> {
  const record = await readCheckoutIntent(input.intentId);

  if (!record) {
    return undefined;
  }

  const providerSubscriptionHash = buildProviderSubscriptionHash({
    providerSubscriptionId: input.providerSubscriptionId,
    salt: input.salt,
  });
  const nextRecord: BillingCheckoutIntentRecord = {
    ...record,
    status: "provider_subscription_created",
    providerSubscriptionHash,
    providerSubscriptionLinkedAt: input.linkedAt,
  };

  await writeCheckoutIntent(nextRecord);
  await writeProviderSubscriptionIndex({
    intentId: nextRecord.intentId,
    providerSubscriptionHash,
    linkedAt: input.linkedAt,
  });

  return nextRecord;
}

export async function resolveBillingCheckoutIntentForActivation(
  input: BillingCheckoutIntentActivationLookup,
): Promise<BillingCheckoutIntentRecord | undefined> {
  const directIntentId = input.checkoutIntentId?.trim();

  if (directIntentId) {
    const direct = await readCheckoutIntent(directIntentId);

    if (direct) {
      return direct;
    }
  }

  const providerSubscriptionId = input.providerSubscriptionId?.trim();

  if (!providerSubscriptionId) {
    return undefined;
  }

  const providerSubscriptionHash = buildProviderSubscriptionHash({
    providerSubscriptionId,
    salt: input.salt,
  });
  const index = await readProviderSubscriptionIndex(providerSubscriptionHash);

  return index ? readCheckoutIntent(index.intentId) : undefined;
}

export async function markBillingCheckoutIntentActivated(input: {
  readonly intentId: string;
  readonly activatedAt: ISODateTimeString;
}): Promise<BillingCheckoutIntentRecord | undefined> {
  const record = await readCheckoutIntent(input.intentId);

  if (!record) {
    return undefined;
  }

  const nextRecord: BillingCheckoutIntentRecord = {
    ...record,
    status: "activated",
    activatedAt: input.activatedAt,
  };

  await writeCheckoutIntent(nextRecord);

  return nextRecord;
}

function normalizePhone(value: string): string {
  return value.replace(/\D/g, "");
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function isValidContactPhone(value: string): boolean {
  return value.length >= 10 && value.length <= 15;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value) && value.length <= 160;
}

function createIntentId(): string {
  return `qv_${Date.now().toString(36)}_${randomBytes(16).toString("base64url")}`;
}

function buildProviderSubscriptionHash(input: {
  readonly providerSubscriptionId: string;
  readonly salt?: string;
}): string {
  return buildSafeHash({
    kind: "mercado_pago_subscription",
    value: input.providerSubscriptionId.trim(),
    salt: input.salt,
  });
}

function buildSafeHash(input: {
  readonly kind: string;
  readonly value: string;
  readonly salt?: string;
}): string {
  const salt =
    input.salt?.trim() ||
    process.env.BILLING_CHECKOUT_INTENT_SALT?.trim() ||
    process.env.WHATSAPP_TRIAL_STORE_SALT?.trim() ||
    FALLBACK_SALT;

  return createHash("sha256")
    .update(`${salt}:${input.kind}:${input.value}`, "utf8")
    .digest("hex");
}

async function readCheckoutIntent(
  intentId: string,
): Promise<BillingCheckoutIntentRecord | undefined> {
  if (isNetlifyBlobsConfigured()) {
    const store = getCheckoutIntentStore();
    const record = await store.get(`intent/${intentId}.json`, { type: "json" });

    return isCheckoutIntentRecord(record) ? record : undefined;
  }

  return localIntentStore.get(intentId);
}

async function writeCheckoutIntent(record: BillingCheckoutIntentRecord): Promise<void> {
  if (isNetlifyBlobsConfigured()) {
    const store = getCheckoutIntentStore();
    await store.setJSON(`intent/${record.intentId}.json`, record);
    return;
  }

  localIntentStore.set(record.intentId, record);
}

async function readProviderSubscriptionIndex(
  providerSubscriptionHash: string,
): Promise<ProviderSubscriptionIndexRecord | undefined> {
  if (isNetlifyBlobsConfigured()) {
    const store = getCheckoutIntentStore();
    const record = await store.get(`provider-subscription/${providerSubscriptionHash}.json`, {
      type: "json",
    });

    return isProviderSubscriptionIndexRecord(record) ? record : undefined;
  }

  const intentId = localProviderSubscriptionIndex.get(providerSubscriptionHash);

  return intentId
    ? {
        intentId,
        providerSubscriptionHash,
        linkedAt: new Date(0).toISOString() as ISODateTimeString,
      }
    : undefined;
}

async function writeProviderSubscriptionIndex(
  record: ProviderSubscriptionIndexRecord,
): Promise<void> {
  if (isNetlifyBlobsConfigured()) {
    const store = getCheckoutIntentStore();
    await store.setJSON(`provider-subscription/${record.providerSubscriptionHash}.json`, record);
    return;
  }

  localProviderSubscriptionIndex.set(record.providerSubscriptionHash, record.intentId);
}

function getCheckoutIntentStore() {
  return getStore({
    name: STORE_NAME,
    consistency: "strong",
  });
}

function isNetlifyBlobsConfigured(): boolean {
  return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
}

function isCheckoutIntentRecord(value: unknown): value is BillingCheckoutIntentRecord {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.intentId === "string" &&
    (value.planSlug === "starter" || value.planSlug === "pro") &&
    typeof value.planCode === "string" &&
    value.provider === "mercado_pago" &&
    typeof value.contactHash === "string" &&
    typeof value.contactLast4 === "string" &&
    typeof value.payerEmailHash === "string" &&
    typeof value.customerNameHash === "string" &&
    typeof value.createdAt === "string" &&
    typeof value.status === "string"
  );
}

function isProviderSubscriptionIndexRecord(value: unknown): value is ProviderSubscriptionIndexRecord {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.intentId === "string" &&
    typeof value.providerSubscriptionHash === "string" &&
    typeof value.linkedAt === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
