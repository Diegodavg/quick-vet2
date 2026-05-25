export const WHATSAPP_OFFICIAL_NUMBER_ACTIVATION_PACKET_VERSION =
  "WHATSAPP_OFFICIAL_NUMBER_ACTIVATION_PACKET_V1";

export type OfficialWhatsAppNumberActivationState =
  | "blocked_until_number_added_to_waba"
  | "verified_not_active"
  | "blocked_until_manager_status_ready"
  | "blocked_until_manual_check"
  | "active_on_whatsapp_ready_for_webhook_test";

export type OfficialWhatsAppManagerStatus =
  | "not_listed"
  | "pending"
  | "connected"
  | "active"
  | "ready"
  | "blocked"
  | "unknown";

export type OfficialWhatsAppNumberActivationCheckId =
  | "phone_id_present"
  | "waba_present"
  | "verified_by_code"
  | "wa_me_reachable"
  | "manager_listed"
  | "manager_status_ready"
  | "tested_from_different_whatsapp";

export type OfficialWhatsAppNumberActivationCheckStatus = "ready" | "blocked";

export interface OfficialWhatsAppNumberActivationInput {
  readonly phoneNumberIdConfigured: boolean;
  readonly businessAccountIdConfigured: boolean;
  readonly verifiedByCode: boolean;
  readonly waMeConversationOpens?: boolean;
  readonly whatsappManagerListed: boolean;
  readonly managerStatus: OfficialWhatsAppManagerStatus;
  readonly testedFromDifferentWhatsApp: boolean;
}

export interface OfficialWhatsAppNumberActivationCheck {
  readonly id: OfficialWhatsAppNumberActivationCheckId;
  readonly label: string;
  readonly status: OfficialWhatsAppNumberActivationCheckStatus;
  readonly summary: string;
}

export interface OfficialWhatsAppNumberActivationPacket {
  readonly version: typeof WHATSAPP_OFFICIAL_NUMBER_ACTIVATION_PACKET_VERSION;
  readonly state: OfficialWhatsAppNumberActivationState;
  readonly providerFree: true;
  readonly externalApiCalled: false;
  readonly sendEnabledRequired: false;
  readonly rawPhoneLogged: false;
  readonly secretValuesLogged: false;
  readonly canTestWebhook: boolean;
  readonly canEnablePilotAutoReply: boolean;
  readonly checks: readonly OfficialWhatsAppNumberActivationCheck[];
  readonly nextActions: readonly string[];
  readonly blockedActions: readonly string[];
  readonly safeLog: {
    readonly phoneNumberIdConfigured: boolean;
    readonly businessAccountIdConfigured: boolean;
    readonly verifiedByCode: boolean;
    readonly waMeReachabilityKnown: boolean;
    readonly waMeConversationOpens: boolean;
    readonly whatsappManagerListed: boolean;
    readonly managerStatus: OfficialWhatsAppManagerStatus;
    readonly testedFromDifferentWhatsApp: boolean;
    readonly rawPhoneIncluded: false;
    readonly tokenIncluded: false;
    readonly providerPayloadIncluded: false;
  };
}

const readyManagerStatuses = new Set<OfficialWhatsAppManagerStatus>([
  "connected",
  "active",
  "ready",
]);

export function buildOfficialWhatsAppNumberActivationPacket(
  input: OfficialWhatsAppNumberActivationInput,
): OfficialWhatsAppNumberActivationPacket {
  const state = decideOfficialWhatsAppNumberActivationState(input);
  const canTestWebhook = state === "active_on_whatsapp_ready_for_webhook_test";
  const checks = buildChecks(input);

  return {
    version: WHATSAPP_OFFICIAL_NUMBER_ACTIVATION_PACKET_VERSION,
    state,
    providerFree: true,
    externalApiCalled: false,
    sendEnabledRequired: false,
    rawPhoneLogged: false,
    secretValuesLogged: false,
    canTestWebhook,
    canEnablePilotAutoReply: false,
    checks,
    nextActions: buildNextActions(state),
    blockedActions: [
      "Nao depurar IA, billing ou RAG enquanto o numero nao abre conversa no WhatsApp.",
      "Nao enviar mensagem real fora da allow-list de piloto.",
      "Nao registrar token, app secret, telefone bruto ou payload da Meta.",
      "Nao prometer venda publica automatica sem WhatsApp ativo e billing aprovado.",
    ],
    safeLog: {
      phoneNumberIdConfigured: input.phoneNumberIdConfigured,
      businessAccountIdConfigured: input.businessAccountIdConfigured,
      verifiedByCode: input.verifiedByCode,
      waMeReachabilityKnown: input.waMeConversationOpens !== undefined,
      waMeConversationOpens: input.waMeConversationOpens === true,
      whatsappManagerListed: input.whatsappManagerListed,
      managerStatus: input.managerStatus,
      testedFromDifferentWhatsApp: input.testedFromDifferentWhatsApp,
      rawPhoneIncluded: false,
      tokenIncluded: false,
      providerPayloadIncluded: false,
    },
  };
}

export function buildDefaultOfficialWhatsAppNumberActivationPacket(): OfficialWhatsAppNumberActivationPacket {
  return buildOfficialWhatsAppNumberActivationPacket({
    phoneNumberIdConfigured: true,
    businessAccountIdConfigured: true,
    verifiedByCode: true,
    waMeConversationOpens: false,
    whatsappManagerListed: true,
    managerStatus: "pending",
    testedFromDifferentWhatsApp: true,
  });
}

function decideOfficialWhatsAppNumberActivationState(
  input: OfficialWhatsAppNumberActivationInput,
): OfficialWhatsAppNumberActivationState {
  if (
    !input.phoneNumberIdConfigured ||
    !input.businessAccountIdConfigured ||
    !input.whatsappManagerListed
  ) {
    return "blocked_until_number_added_to_waba";
  }

  if (input.verifiedByCode && input.waMeConversationOpens === false) {
    return "verified_not_active";
  }

  if (!readyManagerStatuses.has(input.managerStatus)) {
    return "blocked_until_manager_status_ready";
  }

  if (input.waMeConversationOpens !== true || !input.testedFromDifferentWhatsApp) {
    return "blocked_until_manual_check";
  }

  return "active_on_whatsapp_ready_for_webhook_test";
}

function buildChecks(
  input: OfficialWhatsAppNumberActivationInput,
): readonly OfficialWhatsAppNumberActivationCheck[] {
  return [
    {
      id: "phone_id_present",
      label: "Phone Number ID",
      status: input.phoneNumberIdConfigured ? "ready" : "blocked",
      summary: "O numero precisa ter Phone Number ID configurado no ambiente seguro.",
    },
    {
      id: "waba_present",
      label: "WABA correta",
      status: input.businessAccountIdConfigured && input.whatsappManagerListed ? "ready" : "blocked",
      summary: "O numero precisa estar listado na conta WhatsApp Business correta.",
    },
    {
      id: "verified_by_code",
      label: "Codigo Meta",
      status: input.verifiedByCode ? "ready" : "blocked",
      summary: "Receber codigo prova posse do telefone, mas nao prova conversa ativa.",
    },
    {
      id: "wa_me_reachable",
      label: "wa.me abre conversa",
      status: input.waMeConversationOpens === true ? "ready" : "blocked",
      summary: "O teste deve abrir conversa a partir de outro WhatsApp.",
    },
    {
      id: "manager_listed",
      label: "WhatsApp Manager",
      status: input.whatsappManagerListed ? "ready" : "blocked",
      summary: "O numero precisa aparecer em Phone numbers na WABA esperada.",
    },
    {
      id: "manager_status_ready",
      label: "Status pronto",
      status: readyManagerStatuses.has(input.managerStatus) ? "ready" : "blocked",
      summary: "Status aceito: connected, active ou ready.",
    },
    {
      id: "tested_from_different_whatsapp",
      label: "Teste externo",
      status: input.testedFromDifferentWhatsApp ? "ready" : "blocked",
      summary: "Nao testar pelo proprio numero oficial como remetente.",
    },
  ];
}

function buildNextActions(
  state: OfficialWhatsAppNumberActivationState,
): readonly string[] {
  if (state === "active_on_whatsapp_ready_for_webhook_test") {
    return [
      "Testar webhook publico com evento controlado.",
      "Configurar allow-list de piloto em ambiente secreto.",
      "Manter envio real bloqueado ate aprovacao de custo e contato autorizado.",
    ];
  }

  if (state === "verified_not_active") {
    return [
      "Resolver ativacao em WhatsApp Manager > Phone numbers.",
      "Confirmar que wa.me abre conversa normal a partir de outro WhatsApp.",
      "Nao repetir callback, verify token ou depuracao de IA ate esse gate ficar verde.",
    ];
  }

  if (state === "blocked_until_number_added_to_waba") {
    return [
      "Confirmar que o numero esta na WABA correta.",
      "Configurar Phone Number ID e Business Account ID somente em ambiente seguro.",
      "Nao versionar telefone bruto, token ou app secret.",
    ];
  }

  if (state === "blocked_until_manager_status_ready") {
    return [
      "Aguardar ou corrigir status do numero no WhatsApp Manager.",
      "Repetir teste wa.me depois que o status estiver connected, active ou ready.",
      "Registrar apenas status operacional sem dados sensiveis.",
    ];
  }

  return [
    "Executar checklist manual de wa.me, WABA e teste por outro WhatsApp.",
    "Registrar somente flags booleanas e status operacional.",
    "Manter webhook e auto-resposta em modo controlado.",
  ];
}
