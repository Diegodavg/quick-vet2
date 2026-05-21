import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  AUTH_SAFE_METADATA_ALLOWED_KEYS,
  AUTH_SAFE_METADATA_BOUNDARY,
  createAuthSafeMetadata,
  mergeAuthSafeMetadata,
  redactAuthSafeMetadata,
} from "../../src/modules/auth/index.js";
import { SAFE_METADATA_UNSAFE_STRING_REDACTION } from "../../src/modules/core/safe-metadata.js";

const RAW_PROVIDER_PAYLOAD = "{\"sub\":\"provider-user-123\",\"email\":\"vet@example.test\"}";
const PROVIDER_SUBJECT = "provider-user-123";
const SESSION_ID = "sess_auth_safe_metadata_fixture";
const EMAIL = "vet@example.test";
const PHONE = "+5500000000000";
const DISPLAY_NAME = "Dra Fixture";
const TOKEN = "Bearer synthetic-token";
const COOKIE = "qv_session=synthetic-cookie";
const CRMV = "12345-SP";
const CLINICAL_TEXT = "animal com dificuldade respiratoria";

describe("auth safe metadata", () => {
  test("keeps the auth safe metadata helper provider-free and payload-free", () => {
    assert.deepEqual(AUTH_SAFE_METADATA_BOUNDARY, {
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
      rawProviderPayloadAllowed: false,
      piiAllowed: false,
    });
  });

  test("exposes an explicit allow-list of auth metadata keys", () => {
    assert.ok(AUTH_SAFE_METADATA_ALLOWED_KEYS.includes("provider"));
    assert.ok(AUTH_SAFE_METADATA_ALLOWED_KEYS.includes("subjectPresent"));
    assert.ok(AUTH_SAFE_METADATA_ALLOWED_KEYS.includes("canAuthenticateUser"));
    assert.equal(AUTH_SAFE_METADATA_ALLOWED_KEYS.includes("providerSubject" as never), false);
    assert.equal(AUTH_SAFE_METADATA_ALLOWED_KEYS.includes("email" as never), false);
    assert.equal(AUTH_SAFE_METADATA_ALLOWED_KEYS.includes("token" as never), false);
  });

  test("keeps only codes counts booleans and safe provider enum-like values", () => {
    const metadata = createAuthSafeMetadata({
      surface: "auth_provider_selection",
      action: "select_provider",
      provider: "clerk",
      outcome: "real_adapter_unavailable",
      reasonCode: "real_adapter_not_implemented",
      reasonCount: 2,
      blockerCount: 1,
      providerFree: true,
      subjectPresent: true,
      subjectTrusted: false,
      canAuthenticateUser: false,
      canUseRealData: false,
      productionAllowed: false,
      rawProviderPayloadIncluded: false,
    });

    assert.deepEqual(metadata, {
      surface: "auth_provider_selection",
      action: "select_provider",
      provider: "clerk",
      outcome: "real_adapter_unavailable",
      reasonCode: "real_adapter_not_implemented",
      reasonCount: 2,
      blockerCount: 1,
      providerFree: true,
      subjectPresent: true,
      subjectTrusted: false,
      canAuthenticateUser: false,
      canUseRealData: false,
      productionAllowed: false,
      rawProviderPayloadIncluded: false,
    });
  });

  test("drops raw provider subject session identity claims PII credentials and clinical fields", () => {
    const result = redactAuthSafeMetadata({
      surface: "provider_identity_mapping",
      provider: "supabase",
      subjectPresent: true,
      providerSubject: PROVIDER_SUBJECT,
      subject: PROVIDER_SUBJECT,
      sessionId: SESSION_ID,
      identityId: "identity-auth-safe-fixture",
      providerClaims: { role: "admin" },
      userMetadata: { tenant: "org-fixture" },
      email: EMAIL,
      phoneNumber: PHONE,
      displayName: DISPLAY_NAME,
      authorization: TOKEN,
      cookie: COOKIE,
      crmvNumber: CRMV,
      rawProviderPayload: RAW_PROVIDER_PAYLOAD,
      clinicalNarrative: CLINICAL_TEXT,
    });
    const serialized = JSON.stringify(result.metadataRedacted);

    assert.deepEqual(result.metadataRedacted, {
      surface: "provider_identity_mapping",
      provider: "supabase",
      subjectPresent: true,
    });

    assert.deepEqual(
      new Set(result.forbiddenKeys),
      new Set([
        "providerSubject",
        "subject",
        "sessionId",
        "identityId",
        "providerClaims",
        "userMetadata",
        "email",
        "phoneNumber",
        "displayName",
        "authorization",
        "cookie",
        "crmvNumber",
        "rawProviderPayload",
        "clinicalNarrative",
      ]),
    );

    for (const unsafeValue of [
      PROVIDER_SUBJECT,
      SESSION_ID,
      EMAIL,
      PHONE,
      DISPLAY_NAME,
      TOKEN,
      COOKIE,
      CRMV,
      RAW_PROVIDER_PAYLOAD,
      CLINICAL_TEXT,
    ]) {
      assert.equal(serialized.includes(unsafeValue), false);
    }
  });

  test("redacts unsafe URL token or signature-like values even on allowed auth keys", () => {
    const metadata = createAuthSafeMetadata({
      surface: "https://unsafe.example.test/auth",
      action: "Bearer unsafe-token",
      provider: "x-signature unsafe-signature",
      reasonCode: "safe_reason",
    });

    assert.deepEqual(metadata, {
      surface: SAFE_METADATA_UNSAFE_STRING_REDACTION,
      action: SAFE_METADATA_UNSAFE_STRING_REDACTION,
      provider: SAFE_METADATA_UNSAFE_STRING_REDACTION,
      reasonCode: "safe_reason",
    });
  });

  test("merge keeps later safe values without reintroducing forbidden auth data", () => {
    const merged = mergeAuthSafeMetadata(
      {
        surface: "auth_provider_selection",
        providerSubject: PROVIDER_SUBJECT,
        token: TOKEN,
      },
      {
        surface: "provider_identity_mapping",
        provider: "authjs",
        decision: "blocked_before_real_data",
        canAuthenticateUser: false,
        rawProviderPayload: RAW_PROVIDER_PAYLOAD,
        phoneNumber: PHONE,
      },
    );
    const serialized = JSON.stringify(merged);

    assert.deepEqual(merged, {
      surface: "provider_identity_mapping",
      provider: "authjs",
      decision: "blocked_before_real_data",
      canAuthenticateUser: false,
    });
    assert.equal(serialized.includes(PROVIDER_SUBJECT), false);
    assert.equal(serialized.includes(TOKEN), false);
    assert.equal(serialized.includes(RAW_PROVIDER_PAYLOAD), false);
    assert.equal(serialized.includes(PHONE), false);
  });
});
