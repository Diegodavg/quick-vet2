import type {
  PilotConsentDocument,
  PilotConsentDocumentId,
  PilotConsentPacket,
  PilotConsentPacketStatus,
} from "./types.js";

const REQUIRED_CONSENT_DOCUMENTS = [
  {
    id: "terms_of_use",
    label: "Termos de uso",
    summary: "Define uso profissional, beta fechado, responsabilidades e limites do produto.",
  },
  {
    id: "privacy_policy",
    label: "Politica de privacidade",
    summary: "Explica finalidade, LGPD, retencao, exclusao, exportacao e protecao de dados.",
  },
  {
    id: "clinical_disclaimer",
    label: "Aviso clinico",
    summary: "Reforca que o produto nao substitui consulta presencial, diagnostico ou prescricao.",
  },
  {
    id: "data_processing_consent",
    label: "Consentimento de dados",
    summary: "Autoriza tratamento de dados estritamente dentro da finalidade aprovada.",
  },
  {
    id: "beta_notice",
    label: "Ciencia de beta",
    summary: "Deixa claro que ha piloto assistido, suporte e pausas operacionais.",
  },
  {
    id: "support_processing_notice",
    label: "Suporte e incidente",
    summary: "Autoriza registro minimizado para suporte, auditoria e investigacao de incidente.",
  },
] as const satisfies readonly Omit<PilotConsentDocument, "status" | "version" | "requiredBeforePilot">[];

const PILOT_CONSENT_ALLOWED_MANUAL_RECORDS = [
  "codigo interno da organizacao piloto",
  "categoria de perfil autorizado",
  "versao dos documentos aceitos",
  "data e hora do aceite",
  "origem do aceite como onboarding manual",
  "status de aceite sem texto clinico ou dado pessoal bruto",
] as const;

const PILOT_CONSENT_FORBIDDEN_DATA = [
  "nome email telefone CPF CRMV RA documento pessoal ou assinatura em tela publica",
  "texto clinico bruto conversa real exame imagem audio PDF laudo tutor animal ou paciente",
  "token segredo webhook header payload provider ou chave de API",
  "dado financeiro Pix boleto cartao checkout comprovante ou pagador",
  "conteudo integral dos termos assinado fora do cofre documental aprovado",
] as const;

const PILOT_CONSENT_ASSIGNED_AGENTS = [
  "privacy-reviewer",
  "security-reviewer",
  "clinical-safety-reviewer",
  "operator",
  "support-lead",
] as const;

export function buildPilotConsentPacket(input: {
  readonly acceptedDocumentIds?: readonly PilotConsentDocumentId[];
  readonly documentVersions?: Partial<Record<PilotConsentDocumentId, string>>;
} = {}): PilotConsentPacket {
  const acceptedDocumentIds = new Set(input.acceptedDocumentIds ?? []);
  const documentVersions = input.documentVersions ?? {};
  const documents = REQUIRED_CONSENT_DOCUMENTS.map((document) => {
    const version = documentVersions[document.id] ?? null;

    return {
      ...document,
      requiredBeforePilot: true,
      status: acceptedDocumentIds.has(document.id) ? "accepted" : "missing",
      version,
    };
  }) satisfies readonly PilotConsentDocument[];
  const missingDocuments = documents
    .filter((document) => document.status === "missing" || !document.version)
    .map((document) => document.label);
  const hasMissingVersion = documents.some((document) => !document.version);
  const canStartPilotAfterConsent = missingDocuments.length === 0;
  const status: PilotConsentPacketStatus = hasMissingVersion
    ? "blocked_until_document_versions"
    : canStartPilotAfterConsent
      ? "ready_for_manual_acceptance"
      : "blocked_until_required_acceptance";

  return {
    marker: "PILOT_CONSENT_PACKET_V1",
    status,
    canStartPilotAfterConsent,
    providerFree: true,
    realDataAllowed: false,
    documents,
    missingDocuments,
    allowedManualRecords: PILOT_CONSENT_ALLOWED_MANUAL_RECORDS,
    forbiddenData: PILOT_CONSENT_FORBIDDEN_DATA,
    assignedAgents: PILOT_CONSENT_ASSIGNED_AGENTS,
    nextActions: buildPilotConsentNextActions({
      canStartPilotAfterConsent,
      hasMissingVersion,
      missingDocuments,
    }),
    safeSummary: {
      canStartPilotAfterConsent,
      documentCount: documents.length,
      missingDocumentCount: missingDocuments.length,
      assignedAgentCount: PILOT_CONSENT_ASSIGNED_AGENTS.length,
      forbiddenDataCount: PILOT_CONSENT_FORBIDDEN_DATA.length,
    },
  };
}

export function buildDefaultPilotConsentPacket(): PilotConsentPacket {
  return buildPilotConsentPacket({
    acceptedDocumentIds: ["terms_of_use", "privacy_policy"],
    documentVersions: {
      terms_of_use: "terms-2026-05-25",
      privacy_policy: "privacy-2026-05-25",
      clinical_disclaimer: "clinical-disclaimer-2026-05-25",
      data_processing_consent: "data-consent-2026-05-25",
      beta_notice: "beta-notice-2026-05-25",
      support_processing_notice: "support-notice-2026-05-25",
    },
  });
}

function buildPilotConsentNextActions(input: {
  readonly canStartPilotAfterConsent: boolean;
  readonly hasMissingVersion: boolean;
  readonly missingDocuments: readonly string[];
}): readonly string[] {
  if (input.canStartPilotAfterConsent) {
    return [
      "Registrar aceite minimizado antes do primeiro uso assistido.",
      "Conferir perfil autorizado e organizacao antes de liberar canal.",
      "Manter dados pessoais, clinicos, arquivos, provider e pagamento fora desta tela.",
    ];
  }

  if (input.hasMissingVersion) {
    return [
      "Definir versao de todos os documentos antes de coletar aceite.",
      "Revisar termos, privacidade, aviso clinico e consentimento com privacy-reviewer.",
      "Nao iniciar piloto enquanto versoes documentais estiverem incompletas.",
    ];
  }

  return [
    "Coletar os aceites faltantes antes de iniciar piloto.",
    ...input.missingDocuments.slice(0, 3).map((document) => `Pendente: ${document}.`),
    "Usar somente demo sintetica ate todos os aceites obrigatorios estarem prontos.",
  ];
}
