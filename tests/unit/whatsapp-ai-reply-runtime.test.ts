import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  resolveWhatsAppAiReplyRuntimeConfig,
  WHATSAPP_AI_REPLY_RUNTIME_VERSION,
} from "../../src/modules/whatsapp/index.js";

describe("WhatsApp AI reply runtime", () => {
  test("defaults to deterministic reply without provider calls or cost", () => {
    const config = resolveWhatsAppAiReplyRuntimeConfig({});

    assert.equal(config.safeStatus.version, WHATSAPP_AI_REPLY_RUNTIME_VERSION);
    assert.equal(config.safeStatus.mode, "deterministic");
    assert.equal(config.safeStatus.deterministicReplyReady, true);
    assert.equal(config.safeStatus.openAiReplyReady, false);
    assert.equal(config.safeStatus.providerCallPerformed, false);
    assert.equal(config.safeStatus.rawKeyExposed, false);
  });

  test("keeps OpenAI blocked until key and cost approval are both present", () => {
    const missingKey = resolveWhatsAppAiReplyRuntimeConfig({
      WHATSAPP_AI_REPLY_MODE: "openai",
      WHATSAPP_AI_COST_APPROVED: "true",
    });
    const missingCostApproval = resolveWhatsAppAiReplyRuntimeConfig({
      OPENAI_API_KEY: "synthetic-openai-key",
      WHATSAPP_AI_REPLY_MODE: "openai",
    });

    assert.equal(missingKey.safeStatus.openAiReplyReady, false);
    assert.deepEqual(missingKey.safeStatus.missingConfig, ["OPENAI_API_KEY"]);
    assert.equal(missingCostApproval.safeStatus.openAiKeyConfigured, true);
    assert.equal(missingCostApproval.safeStatus.openAiReplyReady, false);
    assert.deepEqual(missingCostApproval.safeStatus.missingConfig, [
      "WHATSAPP_AI_COST_APPROVED",
    ]);
    assert.equal(JSON.stringify(missingCostApproval.safeStatus).includes("synthetic-openai-key"), false);
  });

  test("marks OpenAI reply ready only after explicit cost gate approval", () => {
    const config = resolveWhatsAppAiReplyRuntimeConfig({
      OPENAI_API_KEY: "synthetic-openai-key",
      OPENAI_MODEL: "gpt-4.1-mini",
      WHATSAPP_AI_COST_APPROVED: "true",
      WHATSAPP_AI_REPLY_MODE: "openai",
    });

    assert.equal(config.safeStatus.openAiKeyConfigured, true);
    assert.equal(config.safeStatus.openAiModelConfigured, true);
    assert.equal(config.safeStatus.openAiCostApproved, true);
    assert.equal(config.safeStatus.openAiReplyReady, true);
    assert.equal(config.safeStatus.realAiCostGate, "approved");
    assert.equal(config.safeStatus.selectedModel, "gpt-4.1-mini");
    assert.equal(JSON.stringify(config.safeStatus).includes("synthetic-openai-key"), false);
  });
});
