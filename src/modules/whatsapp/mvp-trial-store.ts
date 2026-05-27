import { createHash } from "node:crypto";

import { getStore } from "@netlify/blobs";

import type { ISODateTimeString } from "../core/types.js";
import {
  consumeWhatsAppFreeTrial,
  createWhatsAppFreeTrialRecord,
  type WhatsAppFreeTrialDecision,
  type WhatsAppFreeTrialRecord,
} from "./free-trial-gate.js";

const STORE_NAME = "quickvet-whatsapp-trials";
const PAID_CONTACT_STORE_NAME = "quickvet-whatsapp-paid-contacts";
const FALLBACK_SALT = "quickvet-whatsapp-trial-v1-fallback-salt";

const localTrialStore = new Map<string, WhatsAppFreeTrialRecord>();
const localPaidContactStore = new Map<string, WhatsAppPaidContactRecord>();

export type WhatsAppPaidContactPlanCode = "starter_monthly" | "pro_monthly";

export interface WhatsAppPaidContactRecord {
  readonly contactHash: string;
  readonly planCode: WhatsAppPaidContactPlanCode;
  readonly activatedAt: ISODateTimeString;
  readonly provider: "mercado_pago" | "manual";
  readonly providerSubscriptionHash?: string;
  readonly source: "n8n_webhook" | "checkout_intent" | "manual_admin";
}

export type WhatsAppMvpAccessDecision =
  | {
      readonly allowed: true;
      readonly source: "paid_contact";
      readonly contactHash: string;
      readonly trial?: undefined;
    }
  | {
      readonly allowed: true;
      readonly source: "free_trial";
      readonly contactHash: string;
      readonly trial: WhatsAppFreeTrialDecision;
    }
  | {
      readonly allowed: false;
      readonly source: "free_trial_expired";
      readonly contactHash: string;
      readonly trial: WhatsAppFreeTrialDecision;
    };

export async function resolveAndConsumeWhatsAppMvpAccess(input: {
  readonly contactPhone: string;
  readonly now: ISODateTimeString;
  readonly paidContacts: readonly string[];
  readonly trialStoreSalt?: string;
}): Promise<WhatsAppMvpAccessDecision> {
  const normalizedContact = normalizePhone(input.contactPhone);
  const contactHash = buildContactHash({
    contactPhone: normalizedContact,
    salt: input.trialStoreSalt,
  });

  if (input.paidContacts.includes(normalizedContact) || await isPaidContactStored(contactHash)) {
    return {
      allowed: true,
      source: "paid_contact",
      contactHash,
    };
  }

  const record = await readTrialRecord(contactHash, input.now);
  const consumed = consumeWhatsAppFreeTrial({
    record,
    now: input.now,
  });

  if (consumed.decision.allowed) {
    await writeTrialRecord(contactHash, consumed.nextRecord);

    return {
      allowed: true,
      source: "free_trial",
      contactHash,
      trial: consumed.decision,
    };
  }

  return {
    allowed: false,
    source: "free_trial_expired",
    contactHash,
    trial: consumed.decision,
  };
}

export function parsePaidContacts(value: string | undefined): readonly string[] {
  return (value ?? "")
    .split(/[\s,;]+/u)
    .map(normalizePhone)
    .filter(Boolean);
}

export async function activateWhatsAppPaidContact(input: {
  readonly contactPhone: string;
  readonly planCode: WhatsAppPaidContactPlanCode;
  readonly activatedAt: ISODateTimeString;
  readonly provider?: WhatsAppPaidContactRecord["provider"];
  readonly providerSubscriptionId?: string;
  readonly source?: WhatsAppPaidContactRecord["source"];
  readonly trialStoreSalt?: string;
}): Promise<WhatsAppPaidContactRecord> {
  const normalizedContact = normalizePhone(input.contactPhone);
  const contactHash = buildContactHash({
    contactPhone: normalizedContact,
    salt: input.trialStoreSalt,
  });

  return activateWhatsAppPaidContactHash({
    contactHash,
    planCode: input.planCode,
    activatedAt: input.activatedAt,
    provider: input.provider,
    providerSubscriptionId: input.providerSubscriptionId,
    source: input.source,
    trialStoreSalt: input.trialStoreSalt,
  });
}

export async function activateWhatsAppPaidContactHash(input: {
  readonly contactHash: string;
  readonly planCode: WhatsAppPaidContactPlanCode;
  readonly activatedAt: ISODateTimeString;
  readonly provider?: WhatsAppPaidContactRecord["provider"];
  readonly providerSubscriptionId?: string;
  readonly source?: WhatsAppPaidContactRecord["source"];
  readonly trialStoreSalt?: string;
}): Promise<WhatsAppPaidContactRecord> {
  const provider = input.provider ?? "mercado_pago";
  const record: WhatsAppPaidContactRecord = {
    contactHash: input.contactHash,
    planCode: input.planCode,
    activatedAt: input.activatedAt,
    provider,
    providerSubscriptionHash: input.providerSubscriptionId
      ? buildProviderSubscriptionHash({
          provider,
          providerSubscriptionId: input.providerSubscriptionId,
          salt: input.trialStoreSalt,
        })
      : undefined,
    source: input.source ?? "n8n_webhook",
  };

  await writePaidContactRecord(input.contactHash, record);

  return record;
}

export function parseWhatsAppPaidContactPlanCode(
  value: string | undefined,
): WhatsAppPaidContactPlanCode | undefined {
  const normalized = value?.trim().toLowerCase();

  if (normalized === "starter" || normalized === "starter_monthly") {
    return "starter_monthly";
  }

  if (normalized === "pro" || normalized === "pro_monthly") {
    return "pro_monthly";
  }

  return undefined;
}

function normalizePhone(value: string): string {
  return value.replace(/\D/g, "");
}

export function buildWhatsAppMvpContactHash(input: {
  readonly contactPhone: string;
  readonly salt?: string;
}): string {
  const salt = input.salt?.trim() || process.env.WHATSAPP_TRIAL_STORE_SALT?.trim() || FALLBACK_SALT;
  const normalizedContact = normalizePhone(input.contactPhone);

  return createHash("sha256")
    .update(`${salt}:${normalizedContact}`, "utf8")
    .digest("hex");
}

function buildContactHash(input: {
  readonly contactPhone: string;
  readonly salt?: string;
}): string {
  return buildWhatsAppMvpContactHash(input);
}

function buildProviderSubscriptionHash(input: {
  readonly provider: WhatsAppPaidContactRecord["provider"];
  readonly providerSubscriptionId: string;
  readonly salt?: string;
}): string {
  const salt = input.salt?.trim() || process.env.WHATSAPP_TRIAL_STORE_SALT?.trim() || FALLBACK_SALT;

  return createHash("sha256")
    .update(`${salt}:${input.provider}:subscription:${input.providerSubscriptionId.trim()}`, "utf8")
    .digest("hex");
}

async function readTrialRecord(
  contactHash: string,
  now: ISODateTimeString,
): Promise<WhatsAppFreeTrialRecord> {
  const stored = await readStoredTrialRecord(contactHash);

  if (stored) {
    return stored;
  }

  const created = createWhatsAppFreeTrialRecord({
    contactHash,
    now,
  });
  await writeTrialRecord(contactHash, created);

  return created;
}

async function readStoredTrialRecord(
  contactHash: string,
): Promise<WhatsAppFreeTrialRecord | undefined> {
  if (isNetlifyBlobsConfigured()) {
    const store = getTrialStore();
    const record = await store.get(`contact/${contactHash}.json`, { type: "json" });

    return isTrialRecord(record) ? record : undefined;
  }

  return localTrialStore.get(contactHash);
}

async function writeTrialRecord(
  contactHash: string,
  record: WhatsAppFreeTrialRecord,
): Promise<void> {
  if (isNetlifyBlobsConfigured()) {
    const store = getTrialStore();
    await store.setJSON(`contact/${contactHash}.json`, record);
    return;
  }

  localTrialStore.set(contactHash, record);
}

function getTrialStore() {
  return getStore({
    name: STORE_NAME,
    consistency: "strong",
  });
}

function getPaidContactStore() {
  return getStore({
    name: PAID_CONTACT_STORE_NAME,
    consistency: "strong",
  });
}

function isNetlifyBlobsConfigured(): boolean {
  return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
}

async function isPaidContactStored(contactHash: string): Promise<boolean> {
  const record = await readPaidContactRecord(contactHash);

  return record !== undefined;
}

async function readPaidContactRecord(
  contactHash: string,
): Promise<WhatsAppPaidContactRecord | undefined> {
  if (isNetlifyBlobsConfigured()) {
    const store = getPaidContactStore();
    const record = await store.get(`contact/${contactHash}.json`, { type: "json" });

    return isPaidContactRecord(record) ? record : undefined;
  }

  return localPaidContactStore.get(contactHash);
}

async function writePaidContactRecord(
  contactHash: string,
  record: WhatsAppPaidContactRecord,
): Promise<void> {
  if (isNetlifyBlobsConfigured()) {
    const store = getPaidContactStore();
    await store.setJSON(`contact/${contactHash}.json`, record);
    return;
  }

  localPaidContactStore.set(contactHash, record);
}

function isTrialRecord(value: unknown): value is WhatsAppFreeTrialRecord {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.contactHash === "string" &&
    typeof value.startedAt === "string" &&
    typeof value.expiresAt === "string" &&
    typeof value.countedMessages === "number"
  );
}

function isPaidContactRecord(value: unknown): value is WhatsAppPaidContactRecord {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.contactHash === "string" &&
    typeof value.planCode === "string" &&
    typeof value.activatedAt === "string" &&
    typeof value.provider === "string" &&
    typeof value.source === "string"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
