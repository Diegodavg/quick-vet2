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
const FALLBACK_SALT = "quickvet-whatsapp-trial-v1-fallback-salt";

const localTrialStore = new Map<string, WhatsAppFreeTrialRecord>();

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

  if (input.paidContacts.includes(normalizedContact)) {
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

function normalizePhone(value: string): string {
  return value.replace(/\D/g, "");
}

function buildContactHash(input: {
  readonly contactPhone: string;
  readonly salt?: string;
}): string {
  const salt = input.salt?.trim() || process.env.WHATSAPP_TRIAL_STORE_SALT?.trim() || FALLBACK_SALT;

  return createHash("sha256")
    .update(`${salt}:${input.contactPhone}`, "utf8")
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

function isNetlifyBlobsConfigured(): boolean {
  return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
