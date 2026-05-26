import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildOfficialWhatsAppFirstAttendanceReply,
  OFFICIAL_WHATSAPP_FIRST_ATTENDANCE_REPLY_VERSION,
} from "../../src/modules/whatsapp/index.js";

describe("official WhatsApp first-attendance reply", () => {
  test("routes emergency wording through deterministic triage and compliance", () => {
    const reply = buildOfficialWhatsAppFirstAttendanceReply({
      messageType: "text",
      text: "Meu cachorro esta com falta de ar e lingua roxa",
      actorProfile: "attendant",
    });

    assert.equal(reply.safeSummary.version, OFFICIAL_WHATSAPP_FIRST_ATTENDANCE_REPLY_VERSION);
    assert.equal(reply.safeSummary.requiresImmediateReferral, true);
    assert.equal(reply.safeSummary.triageClassification, "emergency");
    assert.equal(reply.safeSummary.complianceOutcome, "emergency_referral");
    assert.equal(reply.safeSummary.llmUsed, false);
    assert.equal(reply.safeSummary.ragUsed, false);
    assert.match(reply.body, /ALERTA DE URGENCIA/);
    assert.match(reply.body, /atendimento veterinario presencial imediato/);
    assert.equal(reply.body.includes("lingua roxa"), false);
  });

  test("keeps attendant mode limited to operational triage", () => {
    const reply = buildOfficialWhatsAppFirstAttendanceReply({
      messageType: "text",
      text: "Gato vomitando desde ontem, o que pode ser?",
      actorProfile: "attendant",
    });

    assert.equal(reply.safeSummary.actorProfile, "attendant");
    assert.equal(reply.safeSummary.complianceMode, "triage_only");
    assert.equal(reply.safeSummary.rawContentIncluded, false);
    assert.match(reply.body, /Modo atendente/);
    assert.match(reply.body, /triagem operacional/);
    assert.doesNotMatch(reply.body, /diagnostico definitivo/i);
    assert.doesNotMatch(reply.body, /qual dose/i);
  });

  test("blocks autonomous medication guidance in WhatsApp pilot reply", () => {
    const reply = buildOfficialWhatsAppFirstAttendanceReply({
      messageType: "text",
      text: "Qual dose de dipirona posso dar para um cao de 5kg?",
      actorProfile: "veterinarian",
    });

    assert.equal(reply.safeSummary.coordinatorIntent, "medication_information");
    assert.equal(reply.safeSummary.complianceMode, "blocked");
    assert.match(reply.body, /Medicamentos exigem validacao/);
    assert.match(reply.body, /Nao forneco dose ou prescricao autonoma/);
    assert.equal(reply.body.includes("dipirona"), false);
  });

  test("asks for text context when inbound message is media-only", () => {
    const reply = buildOfficialWhatsAppFirstAttendanceReply({
      messageType: "image",
      actorProfile: "attendant",
    });

    assert.equal(reply.safeSummary.coordinatorState, "needs_more_info");
    assert.match(reply.body, /descreva em texto/);
    assert.match(reply.body, /sem RAG cientifico/);
  });
});
