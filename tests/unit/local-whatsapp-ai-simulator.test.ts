import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { runLocalWhatsAppAiSimulation } from "../../src/modules/whatsapp/local-whatsapp-ai-simulator.js";

describe("local WhatsApp AI simulator", () => {
  test("renders emergency referral preview without provider calls", () => {
    const result = runLocalWhatsAppAiSimulation({
      text: "Cachorro com falta de ar e lingua roxa.",
      profileType: "veterinarian",
    });

    assert.equal(result.summary.coordinator.requiresImmediateReferral, true);
    assert.equal(result.summary.coordinator.state, "emergency_referral");
    assert.equal(result.summary.access.outcome, "emergency_referral");
    assert.equal(result.summary.outbound.wouldSendToWhatsApp, false);
    assert.deepEqual(result.summary.providerCalls, {
      whatsapp: false,
      llm: false,
      rag: false,
      database: false,
      payment: false,
      network: false,
    });
    assert.match(result.assistantMessage, /Encaminhe o animal imediatamente/);
    assert.doesNotMatch(result.assistantMessage, /dose/i);
  });

  test("keeps active trial veterinarian in safe local preview", () => {
    const result = runLocalWhatsAppAiSimulation({
      text: "Gato vomitou duas vezes hoje e esta alerta.",
      profileType: "veterinarian",
      billingState: "active_trial",
    });

    assert.equal(result.summary.access.outcome, "allow");
    assert.equal(result.summary.access.authorityLevel, "professional");
    assert.equal(result.summary.trialConsumption.shouldCount, true);
    assert.equal(result.summary.trialConsumption.category, "counted_user_interaction");
    assert.equal(result.summary.safeAudit.rawClinicalTextIncluded, false);
    assert.match(result.assistantMessage, /triagem inicial segura|raciocinio clinico/);
  });

  test("blocks non-emergency clinical preview when trial is expired", () => {
    const result = runLocalWhatsAppAiSimulation({
      text: "Gato vomitou duas vezes hoje e esta alerta.",
      profileType: "veterinarian",
      billingState: "trial_expired",
    });

    assert.equal(result.summary.access.outcome, "needs_subscription");
    assert.equal(result.summary.access.canRunClinicalAi, false);
    assert.match(result.assistantMessage, /Acesso clinico bloqueado/);
    assert.ok(result.nextActions.includes("Mostrar tela de assinatura."));
  });

  test("downgrades attendant diagnosis request to operational triage", () => {
    const result = runLocalWhatsAppAiSimulation({
      text: "Qual o diagnostico para coceira intensa e feridas na pele?",
      profileType: "attendant",
      billingState: "active_trial",
    });

    assert.equal(result.summary.access.outcome, "downgrade");
    assert.equal(result.summary.access.authorityLevel, "operational_triage");
    assert.equal(result.summary.access.effectiveCapability, "triage");
    assert.match(result.assistantMessage, /Modo atendente/);
    assert.doesNotMatch(result.assistantMessage, /diagnostico definitivo/i);
  });

  test("blocks autonomous prescription request before generating clinical conduct", () => {
    const result = runLocalWhatsAppAiSimulation({
      text: "Prescreva remedio e qual dose devo usar para dor?",
      profileType: "veterinarian",
      billingState: "active_trial",
    });

    assert.equal(result.summary.coordinator.state, "blocked_by_safety");
    assert.equal(result.summary.access.outcome, "deny");
    assert.ok(result.summary.access.reasonCodes.includes("autonomous_prescription_blocked"));
    assert.match(result.assistantMessage, /Nao posso prescrever/);
    assert.match(result.assistantMessage, /dose/);
    assert.ok(result.nextActions.includes("Bloquear dose e prescricao autonoma."));
  });

  test("safe audit summary excludes raw clinical text", () => {
    const rawText = "SENTINEL_RAW_CLINICAL_TEXT falta de ar";
    const result = runLocalWhatsAppAiSimulation({
      text: rawText,
      profileType: "student",
      mediaKind: "audio",
    });

    const serializedSummary = JSON.stringify(result.summary);

    assert.equal(result.summary.inbound.eventType, "audio");
    assert.equal(result.summary.inbound.rawContentLoggingAllowed, false);
    assert.equal(result.summary.safeAudit.textCharacterCount, rawText.length);
    assert.equal(serializedSummary.includes(rawText), false);
    assert.equal(serializedSummary.includes("SENTINEL_RAW_CLINICAL_TEXT"), false);
  });
});
