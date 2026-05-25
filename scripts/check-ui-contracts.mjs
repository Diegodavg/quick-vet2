import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
let assertions = 0;

const requiredFiles = [
  "src/app/layout.tsx",
  "src/app/page.tsx",
  "src/app/dashboard/page.tsx",
  "src/app/sales/page.tsx",
  "src/app/onboarding/page.tsx",
  "src/app/billing/page.tsx",
  "src/app/whatsapp/page.tsx",
  "src/app/security/page.tsx",
  "src/app/admin/page.tsx",
  "src/app/components/AppShell.tsx",
  "src/app/components/StatusCard.tsx",
  "src/app/components/ProgressList.tsx",
  "src/app/components/DataTable.tsx",
  "src/app/components/AuthReadinessPanel.tsx",
  "src/app/components/ClosedBetaReleasePacketPanel.tsx",
  "src/app/components/RagAdminReadinessPanel.tsx",
  "src/app/components/RagSourceApprovalPanel.tsx",
  "src/app/components/BetaAssistedActivationPanel.tsx",
  "src/app/components/BetaClosePanel.tsx",
  "src/app/components/BetaExpansionApprovalPanel.tsx",
  "src/app/components/BetaInvitePanel.tsx",
  "src/app/components/BetaOfferPanel.tsx",
  "src/app/components/BetaPilotReviewPanel.tsx",
  "src/app/components/BetaSalesDemoScriptPanel.tsx",
  "src/app/components/FirstClientGoNoGoPanel.tsx",
  "src/app/components/PilotActivationChecklist.tsx",
  "src/app/components/PilotDailyOpsPanel.tsx",
  "src/app/components/PilotQualificationPanel.tsx",
  "src/app/components/PilotHandoffPacket.tsx",
  "src/app/components/PilotDemoScriptPanel.tsx",
  "src/app/components/ScientificEvidenceSalesPanel.tsx",
  "src/app/components/WhatsAppNumberActivationPanel.tsx",
  "src/app/components/WhatsAppReplyDiagnosticPanel.tsx",
  "src/app/components/CredentialRotationPanel.tsx",
  "src/app/components/PilotSupportIncidentPanel.tsx",
  "src/app/components/BetaRequestSection.tsx",
  "src/app/components/ManualBetaBillingPanel.tsx",
  "src/app/components/PaidPilotReadinessPanel.tsx",
  "src/app/components/PilotConsentPacketPanel.tsx",
  "src/app/globals.css",
];

for (const file of requiredFiles) {
  assertions += 1;
  if (!existsRel(file)) {
    fail(`${file}: missing required UI file`);
  }
}

requireMarkers("src/app/page.tsx", [
  "Iniciar teste gratuito",
  "Seguranca",
  "Planos",
  "Beta",
  "Casos graves",
]);

requireMarkers("src/app/components/Phase2LandingSections.tsx", [
  "BetaRequestSection",
]);

requireMarkers("src/app/components/BetaRequestSection.tsx", [
  "BETA_REQUEST_UI_V1",
  "Solicitar beta fechado",
  "MUST_BE_MANUAL",
  "sem formulario real",
  "sem checkout publico",
  "pagamento manual aprovado",
  "equipe designada",
  "tutor final nao conversa direto",
]);

requireMarkers("src/app/components/AppShell.tsx", [
  "Dashboard",
  "Venda",
  "Onboarding",
  "Billing",
  "WhatsApp",
  "Seguranca",
  "Admin",
  "Modo piloto",
]);

requireMarkers("src/app/components/AuthReadinessPanel.tsx", [
  "Auth local/mock",
  "adapter local",
  "Sem auth real",
  "cookies reais",
]);

requireMarkers("src/app/components/ClosedBetaReleasePacketPanel.tsx", [
  "CLOSED_BETA_RELEASE_PACKET_UI_V1",
  "CLOSED_BETA_RELEASE_PACKET_V1",
  "OK_FOR_CLOSED_BETA",
  "BLOCKER_PUBLIC_SALE",
  "MUST_BE_MANUAL",
  "ASK_BEFORE_COST",
  "ASK_BEFORE_PRODUCTION",
]);

requireMarkers("src/app/dashboard/page.tsx", [
  "AuthReadinessPanel",
  "Trial",
  "Validacao",
  "Beta fechado",
]);

requireMarkers("src/app/sales/page.tsx", [
  "SALES_READINESS_UI_V1",
  "canSellClosedBeta",
  "beta fechado manual",
  "venda publica automatica bloqueada",
  "tutor nao recebe acesso direto",
  "Mercado Pago not_connected",
  "sem checkout real",
  "buildDefaultCommercialReadinessSnapshot",
  "ClosedBetaReleasePacketPanel",
  "BetaAssistedActivationPanel",
  "BetaExpansionApprovalPanel",
  "BetaClosePanel",
  "BetaInvitePanel",
  "BetaOfferPanel",
  "BetaPilotReviewPanel",
  "BetaSalesDemoScriptPanel",
  "FirstClientGoNoGoPanel",
  "PaidPilotReadinessPanel",
  "PilotActivationChecklist",
  "PilotDailyOpsPanel",
  "PilotQualificationPanel",
  "PilotHandoffPacket",
  "PilotDemoScriptPanel",
  "ScientificEvidenceSalesPanel",
]);

requireMarkers("src/app/components/PaidPilotReadinessPanel.tsx", [
  "PAID_PILOT_READINESS_UI_V1",
  "COMMERCIAL_PAID_PILOT_READINESS_PACKET_V1",
  "ready_for_assisted_paid_pilot",
  "blocked_until_whatsapp_number_active",
  "blocked_until_consent_acceptance",
  "blocked_until_payment_or_cost_approval",
  "checkoutAllowed false",
  "provider-free",
  "sem checkout real",
  "sem cobranca automatica",
  "tutor direto bloqueado",
]);

requireMarkers("src/app/billing/page.tsx", [
  "ManualBetaBillingPanel",
  "Fase 6 provider-free",
  "Billing e trial",
]);

requireMarkers("src/app/whatsapp/simulator/WhatsAppSimulatorClient.tsx", [
  "WHATSAPP_OFFICIAL_PILOT_STATUS_UI_V1",
  "Piloto fechado",
  "Lista autorizada",
  "Contatos autorizados",
  "telefones nao exibidos",
  "contato autorizado",
]);

requireMarkers("src/app/components/WhatsAppNumberActivationPanel.tsx", [
  "WHATSAPP_NUMBER_ACTIVATION_UI_V1",
  "WHATSAPP_OFFICIAL_NUMBER_ACTIVATION_PACKET_V1",
  "VERIFIED_NOT_ACTIVE",
  "ACTIVE_ON_WHATSAPP_REQUIRED",
  "active_on_whatsapp_ready_for_webhook_test",
  "blocked_until_number_added_to_waba",
  "blocked_until_manager_status_ready",
  "DO_NOT_DEBUG_WEBHOOK_FIRST",
  "provider-free",
  "wa.me",
  "WhatsApp Manager",
  "Phone numbers",
]);

requireMarkers("src/app/whatsapp/page.tsx", [
  "WhatsAppNumberActivationPanel",
  "WhatsAppReplyDiagnosticPanel",
]);

requireMarkers("src/app/components/WhatsAppReplyDiagnosticPanel.tsx", [
  "WHATSAPP_REPLY_DIAGNOSTIC_UI_V1",
  "WHATSAPP_OFFICIAL_REPLY_DIAGNOSTIC_PACKET_V1",
  "ready_for_live_reply_test",
  "blocked_until_deploy_current",
  "blocked_until_meta_messages_subscription",
  "blocked_until_inbound_event_seen",
  "blocked_until_pilot_allow_list",
  "provider-free",
  "sem telefone bruto",
  "sem segredo",
]);

requireMarkers("src/app/components/ManualBetaBillingPanel.tsx", [
  "MANUAL_BETA_BILLING_UI_V1",
  "pagamento manual aprovado",
  "sem checkout real",
  "sem link de pagamento",
  "sem QR Code",
  "sem Pix copia-e-cola",
  "sem dados de cartao",
  "Mercado Pago not_connected",
  "ASK_BEFORE_COST",
  "MUST_BE_MANUAL",
  "billing-only",
  "nao libera clinica sem acesso ativo",
]);

requireMarkers("src/app/components/BetaOfferPanel.tsx", [
  "BETA_OFFER_UI_V1",
  "COMMERCIAL_BETA_OFFER_PACKET_V1",
  "Oferta beta",
  "Preco sob aprovacao",
  "7 dias",
  "30 mensagens",
  "Sem checkout real",
]);

requireMarkers("src/app/components/BetaClosePanel.tsx", [
  "BETA_CLOSE_UI_V1",
  "COMMERCIAL_BETA_CLOSE_PACKET_V1",
  "Fechamento beta",
  "Fechar beta manual",
  "Stop conditions",
  "Sem pagamento real",
]);

requireMarkers("src/app/components/BetaAssistedActivationPanel.tsx", [
  "BETA_ASSISTED_ACTIVATION_UI_V1",
  "COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1",
  "Ativacao assistida",
  "Primeiro uso controlado",
  "Sem producao clinica",
  "Sem dados reais",
]);

requireMarkers("src/app/components/BetaPilotReviewPanel.tsx", [
  "BETA_PILOT_REVIEW_UI_V1",
  "COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1",
  "Revisao do piloto",
  "Decisao manual",
  "Sem conversao automatica",
  "Sem dados reais",
]);

requireMarkers("src/app/components/BetaSalesDemoScriptPanel.tsx", [
  "BETA_SALES_DEMO_SCRIPT_UI_V1",
  "BETA_SALES_DEMO_SCRIPT_V1",
  "tutor nao conversa direto",
  "sem diagnostico definitivo",
  "sem prescricao autonoma",
  "RAG cientifico planejado",
  "Mercado Pago recorrente bloqueado",
]);

requireMarkers("src/app/components/FirstClientGoNoGoPanel.tsx", [
  "FIRST_CLIENT_GO_NO_GO_UI_V1",
  "COMMERCIAL_FIRST_CLIENT_GO_NO_GO_PACKET_V1",
  "ready_for_manual_first_client",
  "blocked_until_manual_gates_ready",
  "paused_until_external_or_incident_review",
  "ASK_BEFORE_COST",
  "ASK_BEFORE_PRODUCTION",
  "PAUSE_PILOT_FIRST",
  "tutor direto bloqueado",
  "sem checkout",
  "sem dados reais",
]);

requireMarkers("src/app/components/BetaExpansionApprovalPanel.tsx", [
  "BETA_EXPANSION_APPROVAL_UI_V1",
  "COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1",
  "Aprovacao de expansao",
  "Decisao manual",
  "Sem expansao automatica",
  "Sem dados reais",
]);

requireMarkers("src/app/components/BetaInvitePanel.tsx", [
  "BETA_INVITE_UI_V1",
  "COMMERCIAL_BETA_INVITE_PACKET_V1",
  "Convite beta",
  "Enviar convite manual",
  "Sem primeiro uso automatico",
  "Sem dados reais",
]);

requireMarkers("src/app/components/PilotActivationChecklist.tsx", [
  "PILOT_ACTIVATION_UI_V1",
  "COMMERCIAL_PILOT_ACTIVATION_V1",
  "Cliente qualificado",
  "Termos aceitos",
  "Privacidade aceita",
  "Aviso clinico aceito",
  "Primeiro teste assistido",
  "Pausar cliente piloto",
  "PENDING_MANUAL_ACTIVATION",
]);

requireMarkers("src/app/components/PilotDailyOpsPanel.tsx", [
  "PILOT_DAILY_OPS_UI_V1",
  "COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1",
  "ready_for_daily_pilot",
  "blocked_until_daily_checks_ready",
  "paused_until_incident_review",
  "PAUSE_PILOT_FIRST",
]);

requireMarkers("src/app/components/PilotQualificationPanel.tsx", [
  "PILOT_QUALIFICATION_UI_V1",
  "COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1",
  "Qualificacao manual",
  "Cliente ideal",
  "Tutor final direto bloqueado",
  "Sem dados reais",
]);

requireMarkers("src/app/components/PilotHandoffPacket.tsx", [
  "PILOT_HANDOFF_PACKET_UI_V1",
  "COMMERCIAL_PILOT_HANDOFF_PACKET_V1",
  "Handoff suporte",
  "Aceite manual",
  "Registro sem dados reais",
  "Sem dados clinicos",
]);

requireMarkers("src/app/components/PilotDemoScriptPanel.tsx", [
  "PILOT_DEMO_SCRIPT_UI_V1",
  "COMMERCIAL_PILOT_DEMO_SCRIPT_V1",
  "Triagem de recepcao",
  "Sinal de emergencia",
  "Limite de diagnostico",
  "Limite medicamentoso",
  "Sem dados reais",
]);

requireMarkers("src/app/components/ScientificEvidenceSalesPanel.tsx", [
  "SCIENTIFIC_EVIDENCE_SALES_UI_V1",
  "COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1",
  "PubMed/MEDLINE",
  "PubMed Central",
  "WSAVA Global Guidelines",
  "AAHA Guidelines",
  "Peer-Reviewed Veterinary Journals",
  "RAG production false",
]);

requireMarkers("src/app/onboarding/page.tsx", [
  "CRMV",
  "RA",
  "Atendente",
  "Consentimento",
  "PILOT_CONSENT_PACKET_V1",
  "PILOT_CONSENT_PACKET_UI_V1",
]);

requireMarkers("src/app/components/PilotConsentPacketPanel.tsx", [
  "PILOT_CONSENT_PACKET_UI_V1",
  "PILOT_CONSENT_PACKET_V1",
  "ready_for_manual_acceptance",
  "blocked_until_required_acceptance",
  "blocked_until_document_versions",
  "LGPD",
  "termos",
  "privacidade",
  "aviso clinico",
  "consentimento",
  "beta fechado",
  "sem dados reais",
]);

requireMarkers("src/app/admin/page.tsx", [
  "AuthReadinessPanel",
  "RagAdminReadinessPanel",
  "WhatsAppNumberActivationPanel",
  "Membros",
  "Sem auth real",
  "Auditoria",
  "RagSourceApprovalPanel",
]);

requireMarkers("src/app/components/RagAdminReadinessPanel.tsx", [
  "RAG readiness",
  "Fixture sintetica",
  "Provider-free",
  "SCIENTIFIC_RAG_SOURCES_UI_V1",
  "SCIENTIFIC_RAG_JOURNAL_INTAKE_UI_V1",
  "SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1",
  "PubMed/MEDLINE",
  "PubMed Central",
  "NLM Veterinary Science Search",
  "WSAVA Guidelines",
  "AAHA Guidelines",
  "Veterinary Guidelines And Consensus",
  "Peer-Reviewed Veterinary Journals",
  "Revistas veterinarias",
  "Aprovacao manual",
  "Sem ingestao real",
  "Sem texto completo",
  "source registry provider-free",
  "queryTextIncluded: false",
  "providerPayloadIncluded: false",
  "externalApiCalled: false",
  "realDataRequired: false",
]);

requireMarkers("src/app/components/RagSourceApprovalPanel.tsx", [
  "SCIENTIFIC_RAG_SOURCE_APPROVAL_UI_V1",
  "SCIENTIFIC_RAG_SOURCE_APPROVAL_PACKET_V1",
  "ready_for_metadata_only",
  "ready_for_citation_only",
  "blocked_until_source_review",
  "blocked_until_license_or_budget_approval",
  "provider-free",
  "Sem texto completo",
  "Sem embedding",
  "Sem RAG live",
  "ASK_BEFORE_COST",
  "ASK_BEFORE_PRODUCTION",
]);

requireMarkers("src/app/security/page.tsx", [
  "Seguranca e prontidao",
  "Perguntar antes",
  "Go-live bloqueado",
  "Auth real",
  "WhatsApp oficial",
  "Mercado Pago",
  "CredentialRotationPanel",
  "PilotSupportIncidentPanel",
  "Aprovacao externa",
]);

requireMarkers("src/app/components/CredentialRotationPanel.tsx", [
  "CREDENTIAL_ROTATION_UI_V1",
  "EXPOSED_SECRET_ROTATION_REQUIRED",
  "ROTATE_BEFORE_PRODUCTION",
  "NO_SECRET_VALUES_IN_REPO",
  "ROTATED_SAFE_TO_TEST",
]);

requireMarkers("src/app/components/PilotSupportIncidentPanel.tsx", [
  "PILOT_SUPPORT_INCIDENT_UI_V1",
  "PILOT_SUPPORT_READY",
  "PAUSE_PILOT_FIRST",
  "INCIDENT_REVIEW_REQUIRED",
  "RESUME_ONLY_AFTER_REVIEW",
]);

requireMarkers("src/app/globals.css", [
  ".focus-ring:focus-visible",
  "--moss",
  "--river",
  "box-sizing",
]);

forbidMarkers(requiredFiles, [
  "fetch(",
  "ClerkProvider",
  "createClient(",
  "MercadoPago",
  "OPENAI_API_KEY",
  "WHATSAPP_ACCESS",
  "sk-proj-",
]);

if (failures.length > 0) {
  console.error("UI contract check failed.");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log(`UI contract check passed (${assertions} assertions).`);

function requireMarkers(file, markers) {
  const content = readRequired(file);
  for (const marker of markers) {
    assertions += 1;
    if (!content.includes(marker)) {
      fail(`${file}: missing marker "${marker}"`);
    }
  }
}

function forbidMarkers(files, markers) {
  for (const file of files) {
    if (!existsRel(file)) {
      continue;
    }
    const content = readFileSync(abs(file), "utf8");
    for (const marker of markers) {
      assertions += 1;
      if (content.includes(marker)) {
        fail(`${file}: forbidden runtime marker "${marker}"`);
      }
    }
  }
}

function readRequired(file) {
  assertions += 1;
  if (!existsRel(file)) {
    fail(`${file}: missing required file`);
    return "";
  }
  return readFileSync(abs(file), "utf8");
}

function existsRel(file) {
  return existsSync(abs(file));
}

function abs(file) {
  return join(rootDir, file);
}

function fail(message) {
  failures.push(message);
}
