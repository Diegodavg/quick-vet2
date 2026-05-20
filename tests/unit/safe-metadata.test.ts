import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  PROVIDER_FREE_SAFE_METADATA_BOUNDARY,
  SAFE_METADATA_LONG_STRING_REDACTION,
  SAFE_METADATA_UNSAFE_STRING_REDACTION,
  createSafeMetadata,
  isForbiddenSafeMetadataKey,
  mergeSafeMetadata,
  redactSafeMetadata,
} from "../../src/modules/core/safe-metadata.js";
import type { SafeMetadataProfile } from "../../src/modules/core/safe-metadata.js";

type TestMetadataKey =
  | "reasonCode"
  | "outcome"
  | "provider"
  | "quantity"
  | "counted"
  | "nullable"
  | "empty"
  | "nested"
  | "invalidNumber"
  | "list";

const TEST_METADATA_PROFILE = {
  profileName: "unit-test",
  allowedKeys: [
    "reasonCode",
    "outcome",
    "provider",
    "quantity",
    "counted",
    "nullable",
    "empty",
    "nested",
    "invalidNumber",
    "list",
  ],
  maxStringLength: 24,
} as const satisfies SafeMetadataProfile<TestMetadataKey>;

const UNSAFE_METADATA = {
  rawClinicalText: "synthetic raw clinical fixture",
  modelPrompt: "synthetic prompt fixture",
  paymentPayload: "synthetic payment payload fixture",
  fileContent: "synthetic file fixture",
  providerPayload: "synthetic provider payload fixture",
  accessToken: "synthetic secret fixture",
  callbackUrl: "https://fixture.example.test/callback",
} as const;

describe("safe metadata helper", () => {
  test("keeps the central helper provider-free database-free network-free and deterministic", () => {
    assert.deepEqual(PROVIDER_FREE_SAFE_METADATA_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      networkRequired: false,
      realDataRequired: false,
      deterministicOnly: true,
    });
  });

  test("removes raw clinical prompt payment file provider payload secret and URL keys", () => {
    const result = redactSafeMetadata(
      {
        reasonCode: " safe_reason ",
        provider: "synthetic-provider-id",
        counted: true,
        ...UNSAFE_METADATA,
      },
      TEST_METADATA_PROFILE,
    );

    assert.deepEqual(result.metadataRedacted, {
      reasonCode: "safe_reason",
      provider: "synthetic-provider-id",
      counted: true,
    });
    assert.deepEqual(new Set(result.forbiddenKeys), new Set(Object.keys(UNSAFE_METADATA)));
    assert.deepEqual(result.droppedKeys, []);
  });

  test("fails closed by allow-list and normalizes only deterministic scalar values", () => {
    const result = redactSafeMetadata(
      {
        reasonCode: " normalized_reason ",
        quantity: 2,
        counted: false,
        nullable: null,
        outcome: "ok",
        unsupportedLabel: "must_drop",
        empty: " ",
        nested: { unsafe: true },
        invalidNumber: Number.POSITIVE_INFINITY,
        list: ["unsafe"],
      },
      TEST_METADATA_PROFILE,
    );

    assert.deepEqual(result.metadataRedacted, {
      reasonCode: "normalized_reason",
      quantity: 2,
      counted: false,
      nullable: null,
      outcome: "ok",
    });
    assert.deepEqual(
      new Set(result.allowedKeys),
      new Set(["reasonCode", "quantity", "counted", "nullable", "outcome"]),
    );
    assert.deepEqual(
      new Set(result.droppedKeys),
      new Set(["unsupportedLabel", "empty", "nested", "invalidNumber", "list"]),
    );
    assert.deepEqual(result.forbiddenKeys, []);
  });

  test("redacts overlong allowed strings with a deterministic marker", () => {
    const result = redactSafeMetadata(
      {
        reasonCode: "this string is too long for the test profile",
        outcome: "short",
      },
      TEST_METADATA_PROFILE,
    );

    assert.deepEqual(result.metadataRedacted, {
      reasonCode: SAFE_METADATA_LONG_STRING_REDACTION,
      outcome: "short",
    });
    assert.deepEqual(result.redactedKeys, ["reasonCode"]);
  });

  test("redacts unsafe URL token and signature-like values even on allowed keys", () => {
    const result = redactSafeMetadata(
      {
        reasonCode: "https://fixture.example.test/callback",
        outcome: "Bearer synthetic-token",
        provider: "x-signature synthetic-signature",
        quantity: 1,
      },
      TEST_METADATA_PROFILE,
    );

    assert.deepEqual(result.metadataRedacted, {
      reasonCode: SAFE_METADATA_UNSAFE_STRING_REDACTION,
      outcome: SAFE_METADATA_UNSAFE_STRING_REDACTION,
      provider: SAFE_METADATA_UNSAFE_STRING_REDACTION,
      quantity: 1,
    });
    assert.deepEqual(new Set(result.redactedKeys), new Set(["reasonCode", "outcome", "provider"]));
  });

  test("safe metadata creation and merge do not reintroduce dangerous keys", () => {
    const first = createSafeMetadata(
      {
        reasonCode: "initial_reason",
        clinicalText: "synthetic clinical fixture",
      },
      TEST_METADATA_PROFILE,
    );
    const merged = mergeSafeMetadata(
      TEST_METADATA_PROFILE,
      first,
      {
        reasonCode: " final_reason ",
        counted: true,
        paymentPayload: "synthetic payment fixture",
        providerPayload: "synthetic provider payload fixture",
        callbackUrl: "https://fixture.example.test/download",
        accessToken: "synthetic-token",
      },
    );
    const serialized = JSON.stringify(merged);

    assert.deepEqual(merged, {
      reasonCode: "final_reason",
      counted: true,
    });

    for (const unsafeValue of Object.values(UNSAFE_METADATA)) {
      assert.equal(serialized.includes(unsafeValue), false);
    }

    for (const key of ["clinicalText", "paymentPayload", "providerPayload", "callbackUrl", "accessToken"]) {
      assert.equal(key in merged, false);
    }
  });

  test("supports module-specific forbidden markers on top of the shared corpus", () => {
    const profile = {
      ...TEST_METADATA_PROFILE,
      additionalForbiddenKeyMarkers: ["debug"],
    } as const satisfies SafeMetadataProfile<TestMetadataKey>;

    assert.equal(isForbiddenSafeMetadataKey("debugLabel", profile), true);

    const result = redactSafeMetadata(
      {
        debugLabel: "synthetic debug value",
        reasonCode: "safe",
      },
      profile,
    );

    assert.deepEqual(result.metadataRedacted, {
      reasonCode: "safe",
    });
    assert.deepEqual(result.forbiddenKeys, ["debugLabel"]);
  });
});
