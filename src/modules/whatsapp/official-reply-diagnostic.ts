export const WHATSAPP_OFFICIAL_REPLY_DIAGNOSTIC_PACKET_VERSION =
  "WHATSAPP_OFFICIAL_REPLY_DIAGNOSTIC_PACKET_V1";

export type OfficialWhatsAppReplyDiagnosticStatus =
  | "ready_for_live_reply_test"
  | "blocked_until_deploy_current"
  | "blocked_until_whatsapp_number_active"
  | "blocked_until_meta_messages_subscription"
  | "blocked_until_inbound_event_seen"
  | "blocked_until_outbound_config"
  | "blocked_until_pilot_allow_list"
  | "paused_until_incident_or_external_review";

export type OfficialWhatsAppReplyDiagnosticCheckStatus = "ready" | "blocked";

export type OfficialWhatsAppReplyDiagnosticCheckId =
  | "deploy_current"
  | "number_active"
  | "meta_messages_subscription"
  | "webhook_event_seen"
  | "send_enabled"
  | "outbound_ready"
  | "pilot_allow_list_configured"
  | "test_contact_allowed"
  | "no_open_incident";

export interface OfficialWhatsAppReplyDiagnosticInput {
  readonly deployedStatusEndpointReachable: boolean;
  readonly deployedStatusExposesPilotAllowList: boolean;
  readonly numberActiveOnWhatsApp: boolean;
  readonly metaMessagesSubscriptionEnabled: boolean;
  readonly inboundMessageEventSeenInLogs: boolean;
  readonly sendEnabled: boolean;
  readonly outboundReady: boolean;
  readonly pilotAllowListConfigured: boolean;
  readonly testContactAllowed: boolean;
  readonly noOpenIncident: boolean;
}

export interface OfficialWhatsAppReplyDiagnosticCheck {
  readonly id: OfficialWhatsAppReplyDiagnosticCheckId;
  readonly label: string;
  readonly owner: string;
  readonly status: OfficialWhatsAppReplyDiagnosticCheckStatus;
  readonly summary: string;
  readonly requiredBeforeAutoReply: true;
}

export interface OfficialWhatsAppReplyDiagnosticPacket {
  readonly version: typeof WHATSAPP_OFFICIAL_REPLY_DIAGNOSTIC_PACKET_VERSION;
  readonly status: OfficialWhatsAppReplyDiagnosticStatus;
  readonly providerFree: true;
  readonly externalApiCalled: false;
  readonly canExpectAutoReply: boolean;
  readonly canDebugAi: boolean;
  readonly rawPhoneLogged: false;
  readonly secretValuesLogged: false;
  readonly providerPayloadLogged: false;
  readonly checks: readonly OfficialWhatsAppReplyDiagnosticCheck[];
  readonly likelyCauses: readonly string[];
  readonly nextActions: readonly string[];
  readonly blockedActions: readonly string[];
  readonly safeSummary: {
    readonly canExpectAutoReply: boolean;
    readonly canDebugAi: boolean;
    readonly checkCount: number;
    readonly blockedCheckCount: number;
    readonly likelyCauseCount: number;
  };
}

export function buildOfficialWhatsAppReplyDiagnosticPacket(
  input: OfficialWhatsAppReplyDiagnosticInput,
): OfficialWhatsAppReplyDiagnosticPacket {
  const checks = buildChecks(input);
  const status = resolveStatus(input);
  const canExpectAutoReply = status === "ready_for_live_reply_test";
  const canDebugAi = false;
  const blockedCheckCount = checks.filter((check) => check.status === "blocked").length;

  return {
    version: WHATSAPP_OFFICIAL_REPLY_DIAGNOSTIC_PACKET_VERSION,
    status,
    providerFree: true,
    externalApiCalled: false,
    canExpectAutoReply,
    canDebugAi,
    rawPhoneLogged: false,
    secretValuesLogged: false,
    providerPayloadLogged: false,
    checks,
    likelyCauses: buildLikelyCauses(input),
    nextActions: buildNextActions(status),
    blockedActions: [
      "Nao depurar IA se nenhum evento inbound chegou no webhook.",
      "Nao colar token, app secret, payload ou telefone bruto em documento versionado.",
      "Nao liberar resposta real fora da allow-list de piloto.",
      "Nao trocar callback repetidamente antes de confirmar assinatura messages na Meta.",
    ],
    safeSummary: {
      canExpectAutoReply,
      canDebugAi,
      checkCount: checks.length,
      blockedCheckCount,
      likelyCauseCount: buildLikelyCauses(input).length,
    },
  };
}

export function buildDefaultOfficialWhatsAppReplyDiagnosticPacket(): OfficialWhatsAppReplyDiagnosticPacket {
  return buildOfficialWhatsAppReplyDiagnosticPacket({
    deployedStatusEndpointReachable: true,
    deployedStatusExposesPilotAllowList: false,
    numberActiveOnWhatsApp: true,
    metaMessagesSubscriptionEnabled: false,
    inboundMessageEventSeenInLogs: false,
    sendEnabled: true,
    outboundReady: true,
    pilotAllowListConfigured: false,
    testContactAllowed: false,
    noOpenIncident: true,
  });
}

function resolveStatus(
  input: OfficialWhatsAppReplyDiagnosticInput,
): OfficialWhatsAppReplyDiagnosticStatus {
  if (!input.noOpenIncident) {
    return "paused_until_incident_or_external_review";
  }

  if (!input.deployedStatusEndpointReachable || !input.deployedStatusExposesPilotAllowList) {
    return "blocked_until_deploy_current";
  }

  if (!input.numberActiveOnWhatsApp) {
    return "blocked_until_whatsapp_number_active";
  }

  if (!input.metaMessagesSubscriptionEnabled) {
    return "blocked_until_meta_messages_subscription";
  }

  if (!input.inboundMessageEventSeenInLogs) {
    return "blocked_until_inbound_event_seen";
  }

  if (!input.sendEnabled || !input.outboundReady) {
    return "blocked_until_outbound_config";
  }

  if (!input.pilotAllowListConfigured || !input.testContactAllowed) {
    return "blocked_until_pilot_allow_list";
  }

  return "ready_for_live_reply_test";
}

function buildChecks(
  input: OfficialWhatsAppReplyDiagnosticInput,
): readonly OfficialWhatsAppReplyDiagnosticCheck[] {
  return [
    buildCheck({
      id: "no_open_incident",
      label: "Sem incidente aberto",
      owner: "support-lead",
      ready: input.noOpenIncident,
      summary: "Incidente de privacidade, Meta ou seguranca pausa teste vivo ate revisao.",
    }),
    buildCheck({
      id: "deploy_current",
      label: "Deploy atual",
      owner: "platform",
      ready: input.deployedStatusEndpointReachable && input.deployedStatusExposesPilotAllowList,
      summary: "Endpoint publico deve expor os campos seguros de allow-list do piloto.",
    }),
    buildCheck({
      id: "number_active",
      label: "Numero ativo",
      owner: "whatsapp-specialist",
      ready: input.numberActiveOnWhatsApp,
      summary: "O numero precisa abrir conversa normal antes de investigar IA.",
    }),
    buildCheck({
      id: "meta_messages_subscription",
      label: "Assinatura messages",
      owner: "whatsapp-specialist",
      ready: input.metaMessagesSubscriptionEnabled,
      summary: "A Meta precisa enviar eventos messages para o callback publico.",
    }),
    buildCheck({
      id: "webhook_event_seen",
      label: "Evento no webhook",
      owner: "operator",
      ready: input.inboundMessageEventSeenInLogs,
      summary: "Sem evento nos logs, o problema esta antes da IA e da resposta.",
    }),
    buildCheck({
      id: "send_enabled",
      label: "Envio habilitado",
      owner: "billing-specialist",
      ready: input.sendEnabled,
      summary: "Envio real precisa estar ligado somente para piloto autorizado.",
    }),
    buildCheck({
      id: "outbound_ready",
      label: "Outbound pronto",
      owner: "platform",
      ready: input.outboundReady,
      summary: "Token e Phone Number ID precisam estar configurados em ambiente seguro.",
    }),
    buildCheck({
      id: "pilot_allow_list_configured",
      label: "Allow-list",
      owner: "security-reviewer",
      ready: input.pilotAllowListConfigured,
      summary: "Lista vazia aceita webhook, mas nao envia resposta automatica.",
    }),
    buildCheck({
      id: "test_contact_allowed",
      label: "Contato autorizado",
      owner: "support-lead",
      ready: input.testContactAllowed,
      summary: "O celular de teste precisa estar autorizado sem aparecer em logs.",
    }),
  ];
}

function buildCheck(input: {
  readonly id: OfficialWhatsAppReplyDiagnosticCheckId;
  readonly label: string;
  readonly owner: string;
  readonly ready: boolean;
  readonly summary: string;
}): OfficialWhatsAppReplyDiagnosticCheck {
  return {
    id: input.id,
    label: input.label,
    owner: input.owner,
    status: input.ready ? "ready" : "blocked",
    summary: input.summary,
    requiredBeforeAutoReply: true,
  };
}

function buildLikelyCauses(input: OfficialWhatsAppReplyDiagnosticInput): readonly string[] {
  const causes: string[] = [];

  if (!input.deployedStatusExposesPilotAllowList) {
    causes.push("deploy publico parece estar atrasado em relacao ao codigo local");
  }

  if (!input.metaMessagesSubscriptionEnabled) {
    causes.push("webhook da Meta pode nao estar inscrito no evento messages");
  }

  if (!input.inboundMessageEventSeenInLogs) {
    causes.push("mensagem pode nao estar chegando no endpoint publico");
  }

  if (!input.pilotAllowListConfigured || !input.testContactAllowed) {
    causes.push("contato de teste pode estar fora da allow-list de piloto");
  }

  if (!input.noOpenIncident) {
    causes.push("piloto deve ficar pausado enquanto houver incidente ou revisao externa aberta");
  }

  return causes.length > 0 ? causes : ["todos os gates tecnicos estao prontos para teste vivo"];
}

function buildNextActions(
  status: OfficialWhatsAppReplyDiagnosticStatus,
): readonly string[] {
  if (status === "ready_for_live_reply_test") {
    return [
      "Enviar uma mensagem simples de texto pelo contato autorizado.",
      "Verificar resposta segura do piloto e status de envio na Meta.",
      "Registrar somente metadados minimizados do teste.",
    ];
  }

  if (status === "blocked_until_deploy_current") {
    return [
      "Publicar o ultimo commit antes de concluir o teste vivo.",
      "Confirmar que o status publico mostra campos seguros de allow-list.",
      "Nao mexer na IA enquanto o deploy publico estiver atrasado.",
    ];
  }

  if (status === "blocked_until_meta_messages_subscription") {
    return [
      "Na Meta, confirmar webhook subscribed em messages.",
      "Manter o callback publico igual ao configurado no app.",
      "Enviar nova mensagem e verificar logs do webhook.",
    ];
  }

  if (status === "blocked_until_inbound_event_seen") {
    return [
      "Verificar logs da funcao publica do webhook.",
      "Confirmar se a mensagem saiu de outro WhatsApp e chegou como evento messages.",
      "Nao depurar resposta da IA ate existir evento recebido.",
    ];
  }

  if (status === "blocked_until_pilot_allow_list") {
    return [
      "Adicionar o contato profissional de teste na allow-list secreta do ambiente.",
      "Reiniciar ou republicar ambiente se a plataforma exigir.",
      "Testar novamente sem registrar telefone bruto em codigo ou docs.",
    ];
  }

  if (status === "blocked_until_outbound_config") {
    return [
      "Conferir envio habilitado e outbound pronto no ambiente publico.",
      "Nao enviar trafego real fora do piloto autorizado.",
      "Testar novamente com mensagem de texto simples.",
    ];
  }

  if (status === "paused_until_incident_or_external_review") {
    return [
      "Pausar teste vivo ate encerrar revisao externa ou incidente.",
      "Registrar somente metadados minimos da ocorrencia.",
      "Retomar apenas com responsavel tecnico e clinico cientes.",
    ];
  }

  return [
    "Confirmar que o numero abre conversa por wa.me.",
    "Confirmar WABA correta e status pronto para mensagens.",
    "So depois testar webhook e auto-resposta.",
  ];
}
