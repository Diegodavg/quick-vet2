import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const schemaPath = join(rootDir, "prisma/schema.prisma");
const failures = [];
let assertions = 0;

if (!existsSync(schemaPath)) {
  fail("prisma/schema.prisma is missing");
} else {
  const schema = readFileSync(schemaPath, "utf8");

  requireText(schema, "datasource db", "Prisma datasource exists");
  requireText(schema, 'provider = "postgresql"', "PostgreSQL provider is declared");
  requireText(schema, 'url      = env("DATABASE_URL")', "DATABASE_URL is used");

  for (const model of [
    "User",
    "Organization",
    "Membership",
    "ClinicalProfile",
    "ClinicalProfileEvidence",
    "TrialAccount",
    "TrialUsageEvent",
    "Subscription",
    "SubscriptionEvent",
    "FileRecord",
    "AuditLog",
  ]) {
    requireRegex(schema, new RegExp(`model\\s+${model}\\b`), `model ${model} exists`);
  }

  for (const enumName of [
    "AuthProvider",
    "MembershipRole",
    "ClinicalProfileType",
    "ValidationStatus",
    "TrialStatus",
    "BillingProvider",
    "FilePurpose",
    "AuditCategory",
    "AuditSeverity",
  ]) {
    requireRegex(schema, new RegExp(`enum\\s+${enumName}\\b`), `enum ${enumName} exists`);
  }

  requireModelContains(schema, "Membership", "@@unique([organizationId, userId])");
  requireModelContains(schema, "ClinicalProfile", "@@unique([organizationId, userId])");
  requireModelContains(schema, "TrialAccount", "organizationId    String      @unique");
  requireModelContains(schema, "TrialUsageEvent", "idempotencyKey");
  requireModelContains(schema, "TrialUsageEvent", "providerMessageIdHash");
  requireModelContains(schema, "TrialUsageEvent", "correlationId");
  requireModelContains(schema, "SubscriptionEvent", "providerEventId   String          @unique");
  requireModelContains(schema, "FileRecord", "@@unique([storageProvider, bucket, objectKey])");
  requireModelContains(schema, "AuditLog", "metadataRedacted");

  for (const tenantModel of [
    "Membership",
    "ClinicalProfile",
    "TrialAccount",
    "TrialUsageEvent",
    "Subscription",
    "FileRecord",
  ]) {
    requireModelContains(schema, tenantModel, "organizationId");
  }

  requireText(schema, "ASSISTANT_REPLY", "assistant reply usage kind is represented");
  requireRegex(schema, /counted\s+Boolean\s+@default\(false\)/, "trial usage counted flag defaults to false");
  requireText(schema, "messagesConsumed", "trial counter exists for MVP read model");
  requireText(schema, "checksumSha256", "file hash metadata exists");
  requireText(schema, "retentionUntil", "file retention metadata exists");
  requireNoText(schema, "password", "schema must not store passwords");
  requireNoText(schema, "cardNumber", "schema must not store card numbers");
  requireNoText(schema, "rawPrompt", "schema must not store raw prompts");
}

const migrationDir = join(rootDir, "prisma/migrations");
assertions += 1;
if (existsSync(migrationDir)) {
  fail("prisma/migrations must not exist during planning-only phase");
}

if (failures.length > 0) {
  console.error("Prisma schema static check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`Prisma schema static check passed (${assertions} assertions).`);

function requireText(content, text, label) {
  assertions += 1;
  if (!content.includes(text)) {
    fail(`${label}: missing "${text}"`);
  }
}

function requireNoText(content, text, label) {
  assertions += 1;
  if (content.toLowerCase().includes(text.toLowerCase())) {
    fail(`${label}: found forbidden marker "${text}"`);
  }
}

function requireRegex(content, pattern, label) {
  assertions += 1;
  if (!pattern.test(content)) {
    fail(`${label}: missing ${pattern}`);
  }
}

function requireModelContains(schema, modelName, marker) {
  assertions += 1;
  const body = getModelBody(schema, modelName);
  if (!body) {
    fail(`model ${modelName}: missing body`);
    return;
  }
  if (!body.includes(marker)) {
    fail(`model ${modelName}: missing "${marker}"`);
  }
}

function getModelBody(schema, modelName) {
  const startPattern = new RegExp(`model\\s+${modelName}\\s+\\{`, "m");
  const match = startPattern.exec(schema);
  if (!match) {
    return undefined;
  }

  const start = match.index + match[0].length;
  let depth = 1;
  for (let index = start; index < schema.length; index += 1) {
    const char = schema[index];
    if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return schema.slice(start, index);
      }
    }
  }

  return undefined;
}

function fail(message) {
  failures.push(message);
}
