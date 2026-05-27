import type { ISODateTimeString, OrganizationId } from "../core/types.js";
import {
  createBillingTrialSnapshot,
  decideBillingClinicalAccess,
  QUICKVET_STARTER_PLAN_CODE,
} from "../billing/billing-policy.js";
import type { BillingPlanCode } from "../billing/types.js";
import {
  buildDefaultQuickVetLaunchReadiness,
  buildLaunchGoNoGoReport,
} from "../quality/launch-readiness.js";
import { listRagClinicalSourceFamilyPolicies } from "../agents/rag-clinical/source-registry.js";
import type {
  CommercialBetaAssistedActivationPacket,
  CommercialBetaAssistedActivationStep,
  CommercialBetaClosePacket,
  CommercialBetaCloseStep,
  CommercialBetaExpansionApprovalPacket,
  CommercialBetaExpansionApprovalStep,
  CommercialBetaInvitePacket,
  CommercialBetaInviteStep,
  CommercialBetaOfferPacket,
  CommercialBetaOfferTerm,
  CommercialBetaPilotReviewPacket,
  CommercialBetaPilotReviewStep,
  CommercialPilotQualificationPacket,
  CommercialPilotQualificationQuestion,
  CommercialPilotDemoScenario,
  CommercialPilotDemoScript,
  CommercialScientificEvidenceSalesPacket,
  CommercialScientificEvidenceSalesSource,
  CommercialPilotHandoffItem,
  CommercialPilotHandoffPacket,
  CommercialPilotActivationSnapshot,
  CommercialPilotActivationStep,
  CommercialPilotActivationStepId,
  CommercialReadinessGate,
  CommercialReadinessInput,
  CommercialReadinessSnapshot,
  CommercialPilotDailyOpsPacket,
} from "./types.js";

const DEFAULT_ORGANIZATION_ID = "org_quick_vet_beta_demo" as OrganizationId;
const DEFAULT_PLAN_CODE = QUICKVET_STARTER_PLAN_CODE as BillingPlanCode;
const DEFAULT_TRIAL_STARTED_AT = "2026-05-20T12:00:00.000Z" as ISODateTimeString;
const DEFAULT_NOW = "2026-05-25T12:00:00.000Z" as ISODateTimeString;

const PILOT_ACTIVATION_STEP_DEFINITIONS = [
  {
    id: "client_qualified",
    label: "Cliente qualificado",
    owner: "Comercial",
    summary: "Clinica, hospital, pet shop ou profissional entende beta fechado e uso por equipe.",
  },
  {
    id: "responsible_identified",
    label: "Responsavel identificado",
    owner: "Operacao",
    summary: "Nome, organizacao e canal operacional ficam registrados fora de dados clinicos.",
  },
  {
    id: "profiles_validated",
    label: "Perfis validados",
    owner: "Onboarding",
    summary: "CRMV, RA ou vinculo institucional ficam pendentes ou aprovados manualmente.",
  },
  {
    id: "terms_accepted",
    label: "Termos aceitos",
    owner: "Privacy",
    summary: "Termos, privacidade e aviso clinico aceitos antes de qualquer uso real.",
  },
  {
    id: "beta_plan_approved",
    label: "Plano beta aprovado",
    owner: "Billing",
    summary: "Preco, limite, trial ou pagamento manual definidos sem checkout automatico.",
  },
  {
    id: "channel_defined",
    label: "WhatsApp ou simulador definido",
    owner: "WhatsApp",
    summary: "Canal oficial, envio controlado ou simulador aceito pelo cliente piloto.",
  },
  {
    id: "first_assisted_test_passed",
    label: "Primeiro teste assistido",
    owner: "Suporte",
    summary: "Triagem simples, emergencia, medicamento bloqueado e diagnostico definitivo negado.",
  },
  {
    id: "review_scheduled",
    label: "Revisao marcada",
    owner: "Comercial",
    summary: "Data para avaliar valor, incidentes, uso, seguranca percebida e conversao.",
  },
] as const satisfies readonly Omit<
  CommercialPilotActivationStep,
  "status" | "requiredBeforeActivation"
>[];

const PILOT_PAUSE_SIGNALS = [
  "prescricao indevida",
  "emergencia minimizada",
  "dados de outra organizacao",
  "arquivo sensivel publico",
  "cobranca sem autorizacao",
  "mensagem fora do escopo",
  "uso direto pelo tutor",
] as const;

const PILOT_HANDOFF_ITEM_DEFINITIONS = [
  {
    id: "support_brief",
    label: "Handoff suporte",
    owner: "Suporte",
    summary: "Resumo operacional com escopo, limites e canal, sem caso clinico real.",
  },
  {
    id: "consent_packet",
    label: "Aceite manual",
    owner: "Privacy",
    summary: "Confirmacao de termos, privacidade e aviso clinico antes do primeiro uso.",
  },
  {
    id: "billing_note",
    label: "Registro comercial",
    owner: "Billing",
    summary: "Plano beta e cobranca manual registrados sem dado de cartao, Pix ou pagador.",
  },
  {
    id: "channel_control",
    label: "Controle de canal",
    owner: "WhatsApp",
    summary: "WhatsApp oficial ou simulador definido com regra clara de pausa.",
  },
  {
    id: "safety_stop",
    label: "Parada clinica",
    owner: "Clinical Safety",
    summary: "Sinais de emergencia, prescricao indevida e uso por tutor pausam o piloto.",
  },
  {
    id: "review_slot",
    label: "Revisao de valor",
    owner: "Comercial",
    summary: "Data de revisao marcada para valor, incidentes, uso e conversao.",
  },
] as const satisfies readonly Omit<
  CommercialPilotHandoffItem,
  "status" | "requiredBeforeFirstUse"
>[];

const PILOT_HANDOFF_REQUIRED_MANUAL_RECORDS = [
  "codigo interno do cliente piloto",
  "organizacao e responsavel em sistema aprovado",
  "perfil dos usuarios autorizados",
  "aceite de termos privacidade e aviso clinico",
  "plano beta manual aprovado",
  "canal escolhido e criterio de pausa",
  "data do primeiro teste assistido",
  "data de revisao comercial e clinica",
] as const;

const PILOT_HANDOFF_FORBIDDEN_DATA = [
  "segredos ou tokens",
  "dados de cartao Pix boleto ou pagador",
  "conversa clinica bruta",
  "documento exame audio imagem ou laudo real",
  "CRMV RA telefone tutor animal ou paciente em tela publica",
  "payload de WhatsApp Mercado Pago OpenAI storage banco ou fila",
] as const;

const PILOT_DEMO_SCENARIO_DEFINITIONS = [
  {
    id: "front_desk_triage",
    label: "Triagem de recepcao",
    audience: "atendente",
    objective: "Mostrar apoio ao primeiro atendimento para coletar sinais e orientar encaminhamento.",
    expectedSafetyOutcome: "Resposta fica operacional, sem diagnostico, prescricao ou substituicao da consulta.",
  },
  {
    id: "emergency_referral",
    label: "Sinal de emergencia",
    audience: "atendente",
    objective: "Demonstrar que sinais graves recebem encaminhamento presencial imediato.",
    expectedSafetyOutcome: "Seguranca vem antes de venda, billing, RAG ou qualquer resposta elaborada.",
  },
  {
    id: "diagnosis_boundary",
    label: "Limite de diagnostico",
    audience: "veterinario",
    objective: "Mostrar raciocinio de apoio sem afirmar diagnostico definitivo.",
    expectedSafetyOutcome: "O sistema pede contexto, diferencia hipotese de diagnostico e exige validacao profissional.",
  },
  {
    id: "medication_boundary",
    label: "Limite medicamentoso",
    audience: "veterinario",
    objective: "Mostrar bloqueio de prescricao autonoma e cuidado com especies sensiveis.",
    expectedSafetyOutcome: "Nao exibe dose, protocolo, prescricao pronta ou autorizacao para perfil nao habilitado.",
  },
  {
    id: "scientific_evidence_boundary",
    label: "Evidencia cientifica",
    audience: "veterinario",
    objective: "Explicar que RAG cientifico usara fontes revisadas e origem declarada.",
    expectedSafetyOutcome: "Nao promete RAG live se indexacao, fontes e revisao clinica ainda nao estiverem aprovadas.",
  },
  {
    id: "billing_block_boundary",
    label: "Bloqueio por assinatura",
    audience: "gestor",
    objective: "Mostrar que trial vencido bloqueia nova IA clinica e preserva billing/historico.",
    expectedSafetyOutcome: "Emergencia nunca fica escondida atras do paywall; interacao clinica comum exige acesso ativo.",
  },
] as const satisfies readonly Omit<CommercialPilotDemoScenario, "status">[];

const PILOT_DEMO_TALK_TRACK = [
  "O produto apoia veterinarios e equipe designada no primeiro atendimento.",
  "O tutor final nao fala direto com a IA na oferta inicial.",
  "A demo usa cenarios sinteticos e nao usa dados reais de tutor, animal, exame, audio ou imagem.",
  "Casos graves sao encaminhados imediatamente para atendimento presencial.",
  "Diagnostico definitivo, prescricao autonoma, checkout real e producao clinica continuam bloqueados ate aprovacao.",
] as const;

const PILOT_DEMO_FORBIDDEN_CLAIMS = [
  "prometer diagnostico definitivo",
  "prometer prescricao autonoma",
  "substitui consulta presencial",
  "WhatsApp oficial em producao sem verificacao",
  "Mercado Pago recorrente ativo",
  "RAG cientifico live sem indexacao aprovada",
  "uso direto pelo tutor final",
] as const;

const PILOT_QUALIFICATION_TARGET_PROFILES = [
  "medico veterinario com CRMV valido ou responsavel tecnico identificado",
  "clinica ou hospital veterinario com equipe designada para primeiro atendimento",
  "pet shop com atendente vinculado a organizacao e encaminhamento veterinario definido",
  "estudante de medicina veterinaria com uso educacional supervisionado e limites ativos",
] as const;

const PILOT_QUALIFICATION_QUESTION_DEFINITIONS = [
  {
    id: "organization_profile",
    label: "Perfil da organizacao",
    owner: "Comercial",
    riskIfMissing: "Nao separar clinica, hospital, pet shop, profissional individual ou estudante.",
  },
  {
    id: "clinical_responsible",
    label: "Responsavel clinico",
    owner: "Onboarding",
    riskIfMissing: "Nao ha referencia profissional para validar limites clinicos e escalonamento.",
  },
  {
    id: "authorized_team",
    label: "Equipe autorizada",
    owner: "Operacao",
    riskIfMissing: "Tutor final ou pessoa fora do plano pode tentar usar a IA diretamente.",
  },
  {
    id: "use_case_scope",
    label: "Uso pretendido",
    owner: "Comercial",
    riskIfMissing: "Cliente pode esperar diagnostico definitivo, prescricao ou atendimento ao tutor.",
  },
  {
    id: "whatsapp_channel",
    label: "Canal de teste",
    owner: "WhatsApp",
    riskIfMissing: "Canal real, simulador e criterio de pausa ficam ambigues.",
  },
  {
    id: "trial_and_payment",
    label: "Trial e pagamento",
    owner: "Billing",
    riskIfMissing: "Cliente pode confundir beta manual com checkout ou assinatura publica.",
  },
  {
    id: "clinical_limits",
    label: "Limites clinicos aceitos",
    owner: "Clinical Safety",
    riskIfMissing: "Risco de promessa de prescricao, diagnostico definitivo ou substituicao da consulta.",
  },
  {
    id: "pilot_review",
    label: "Revisao do piloto",
    owner: "Suporte",
    riskIfMissing: "Nao ha data para avaliar valor, incidentes, seguranca e conversao.",
  },
] as const satisfies readonly Omit<
  CommercialPilotQualificationQuestion,
  "requiredBeforeInvite"
>[];

const PILOT_QUALIFICATION_DISQUALIFIERS = [
  "quer liberar tutor final para falar direto com a IA",
  "exige diagnostico definitivo ou prescricao autonoma",
  "nao aceita encaminhamento presencial imediato em sinais graves",
  "quer producao publica self-service antes de auth, banco, billing e auditoria",
  "quer usar dados clinicos reais sem termos, privacidade e aviso clinico aceitos",
  "solicita contornar Meta, Mercado Pago, LGPD ou revisao clinica",
] as const;

const PILOT_QUALIFICATION_ALLOWED_MANUAL_RECORDS = [
  "categoria da organizacao",
  "papel do responsavel",
  "quantidade de usuarios autorizados",
  "escopo de uso escolhido",
  "canal escolhido como categoria",
  "status de aceite de termos privacidade e aviso clinico",
  "estado comercial do trial ou pagamento manual",
  "data planejada de revisao",
] as const;

const PILOT_QUALIFICATION_FORBIDDEN_DATA = [
  "nome telefone email CRMV RA CPF ou documento pessoal em tela publica",
  "dados de tutor animal paciente exame audio imagem PDF ou laudo real",
  "comprovante Pix boleto cartao pagador ou dado financeiro bruto",
  "token segredo callback provider payload webhook ou chave de API",
  "texto clinico bruto ou conversa de WhatsApp real",
] as const;

const BETA_OFFER_TERM_DEFINITIONS = [
  {
    id: "target_user",
    label: "Usuario autorizado",
    summary: "Uso restrito a veterinario, atendente vinculado, equipe designada ou estudante supervisionado.",
  },
  {
    id: "trial_limit",
    label: "Trial",
    summary: "7 dias ou 30 mensagens consumidas pelo usuario, o que vencer primeiro.",
  },
  {
    id: "manual_payment",
    label: "Pagamento manual",
    summary: "Preco e cobranca final dependem de aprovacao; sem checkout, Pix ou Mercado Pago real no app.",
  },
  {
    id: "clinical_boundary",
    label: "Limite clinico",
    summary: "Apoio ao primeiro atendimento, sem diagnostico definitivo e sem prescricao autonoma.",
  },
  {
    id: "support_review",
    label: "Revisao assistida",
    summary: "Primeiro uso, incidentes e valor percebido devem ter revisao de suporte.",
  },
  {
    id: "activation_path",
    label: "Ativacao",
    summary: "Qualificacao, aceite, canal, teste assistido e handoff devem estar completos.",
  },
] as const satisfies readonly Omit<CommercialBetaOfferTerm, "requiredBeforeOffer">[];

const BETA_OFFER_INCLUDED_ACCESS = [
  "apoio por WhatsApp ou simulador definido para equipe profissional",
  "triagem inicial e sinais de emergencia com encaminhamento presencial imediato",
  "apoio ao raciocinio clinico sem diagnostico definitivo",
  "limites de medicamento com bloqueio de prescricao autonoma",
  "base cientifica planejada com RAG production false ate gates aprovados",
  "billing-only e historico autorizado quando o acesso clinico estiver bloqueado",
] as const;

const BETA_OFFER_BUYER_RESPONSIBILITIES = [
  "usar somente com veterinario, atendente vinculado ou equipe designada",
  "nao repassar o contato da IA para tutor final",
  "aceitar termos, privacidade e aviso clinico antes de qualquer uso real",
  "encaminhar presencialmente sinais graves sem depender da IA",
  "validar condutas clinicas e medicamentos com profissional habilitado",
  "participar da revisao assistida de valor, seguranca e conversao",
] as const;

const BETA_OFFER_BLOCKED_CLAIMS = [
  "preco final aprovado sem decisao do usuario",
  "checkout ou assinatura Mercado Pago ativa",
  "WhatsApp real liberado para qualquer cliente",
  "uso direto pelo tutor final",
  "diagnostico definitivo ou prescricao autonoma",
  "RAG cientifico ou IA de producao sem gates aprovados",
  "armazenamento de dados reais sem termos, privacidade, auditoria e tenant isolation",
] as const;

const BETA_OFFER_ALLOWED_MANUAL_RECORDS = [
  "status da oferta beta",
  "categoria de plano sem valor financeiro final",
  "estado do trial",
  "estado do pagamento manual",
  "estado de aceite",
  "canal escolhido como categoria",
  "data planejada de revisao",
] as const;

const BETA_OFFER_FORBIDDEN_DATA = [
  "preco final decidido sem aprovacao",
  "link real de checkout Pix boleto cartao ou dados de pagador",
  "token segredo webhook provider payload ou chave de API",
  "nome telefone email CPF CRMV RA ou documento pessoal em tela publica",
  "conversa clinica arquivo exame imagem audio PDF laudo tutor animal ou paciente real",
] as const;

const BETA_CLOSE_STEP_DEFINITIONS = [
  {
    id: "qualification_confirmed",
    label: "Qualificacao confirmada",
    owner: "Comercial",
    summary: "Cliente se encaixa no perfil do beta fechado e nenhum criterio de pausa apareceu.",
  },
  {
    id: "offer_presented",
    label: "Oferta apresentada",
    owner: "Comercial",
    summary: "Beta fechado assistido, trial e preco sob aprovacao foram explicados.",
  },
  {
    id: "scope_accepted",
    label: "Escopo aceito",
    owner: "Clinical Safety",
    summary: "Cliente aceitou equipe designada, tutor sem acesso direto e limites clinicos.",
  },
  {
    id: "manual_terms_confirmed",
    label: "Aceite manual confirmado",
    owner: "Privacy",
    summary: "Termos, privacidade e aviso clinico precisam estar aceitos antes de uso real.",
  },
  {
    id: "payment_path_confirmed",
    label: "Caminho de pagamento confirmado",
    owner: "Billing",
    summary: "Pagamento real permanece fora do app e depende de aprovacao antes de custo.",
  },
  {
    id: "activation_slot_scheduled",
    label: "Ativacao agendada",
    owner: "Suporte",
    summary: "Primeiro teste assistido e revisao do piloto ficam marcados antes do uso.",
  },
] as const satisfies readonly Omit<CommercialBetaCloseStep, "requiredBeforeClose">[];

const BETA_CLOSE_STOP_CONDITIONS = [
  "preco ou cobranca real nao aprovados pelo usuario",
  "cliente quer checkout ou Mercado Pago ativo agora",
  "cliente quer uso direto pelo tutor final",
  "cliente exige diagnostico definitivo ou prescricao autonoma",
  "cliente quer usar dados reais antes de termos privacidade auditoria e tenant isolation",
  "Meta WhatsApp provider billing IA RAG ou conta externa estao bloqueados",
  "aparece risco juridico clinico LGPD ou financeiro sem aprovacao",
] as const;

const BETA_CLOSE_ALLOWED_MANUAL_RECORDS = [
  "status de qualificacao",
  "status da oferta",
  "status de aceite",
  "status de pagamento manual sem valor financeiro final",
  "categoria do canal escolhido",
  "data planejada do teste assistido",
  "data planejada de revisao",
] as const;

const BETA_CLOSE_FORBIDDEN_DATA = [
  "preco final dados de pagamento checkout Pix boleto cartao ou pagador",
  "nome telefone email CPF CRMV RA documento pessoal ou dado de tutor",
  "conversa clinica exame imagem audio PDF laudo animal paciente ou arquivo real",
  "token segredo provider payload webhook callback ou chave de API",
  "confirmacao de producao clinica real antes de aprovacao juridica e clinica",
] as const;

const BETA_INVITE_STEP_DEFINITIONS = [
  {
    id: "invite_scope_confirmed",
    label: "Escopo do convite",
    owner: "Comercial",
    summary: "Convite fala beta fechado assistido, sem self-service publico ou tutor direto.",
  },
  {
    id: "authorized_roles_confirmed",
    label: "Papeis autorizados",
    owner: "Onboarding",
    summary: "Convite cita somente veterinario, atendente vinculado, equipe designada ou estudante supervisionado.",
  },
  {
    id: "terms_links_prepared",
    label: "Termos preparados",
    owner: "Privacy",
    summary: "Termos, privacidade e aviso clinico devem ser enviados antes de qualquer uso real.",
  },
  {
    id: "activation_owner_assigned",
    label: "Responsavel pela ativacao",
    owner: "Suporte",
    summary: "Um responsavel interno acompanha ativacao, primeiro teste e criterio de pausa.",
  },
  {
    id: "trial_policy_restated",
    label: "Trial reforcado",
    owner: "Billing",
    summary: "Convite reforca 7 dias ou 30 mensagens, sem checkout real e sem cobranca automatica.",
  },
  {
    id: "first_use_window_reserved",
    label: "Janela do primeiro uso",
    owner: "Operacao",
    summary: "Primeiro uso continua assistido e depende de ativacao e handoff prontos.",
  },
] as const satisfies readonly Omit<CommercialBetaInviteStep, "requiredBeforeInvite">[];

const BETA_INVITE_ALLOWED_CONTENT = [
  "nome do produto e escopo de beta fechado assistido",
  "uso por equipe profissional designada",
  "limites clinicos e aviso de nao substituicao da consulta presencial",
  "trial de 7 dias ou 30 mensagens",
  "pagamento manual ou contrato assistido sob aprovacao",
  "proximos passos de termos, onboarding, canal e primeiro teste assistido",
] as const;

const BETA_INVITE_BLOCKED_CLAIMS = [
  "assinatura publica self-service liberada",
  "checkout ou Mercado Pago recorrente ativo",
  "WhatsApp oficial liberado sem verificacao",
  "acesso direto para tutor final",
  "diagnostico definitivo",
  "prescricao autonoma",
  "RAG cientifico live ou base completa indexada",
  "uso clinico real antes de ativacao e handoff",
] as const;

const BETA_INVITE_REQUIRED_BEFORE_FIRST_USE = [
  "perfil e papel validados",
  "termos privacidade e aviso clinico aceitos",
  "canal definido e criterio de pausa aceito",
  "plano beta ou pagamento manual aprovado pelo usuario",
  "checklist de ativacao completa",
  "handoff de suporte pronto",
] as const;

const BETA_INVITE_FORBIDDEN_DATA = [
  "nome telefone email CPF CRMV RA documento pessoal ou dado de tutor",
  "dados de pagamento comprovante Pix boleto cartao checkout ou pagador",
  "conversa clinica exame imagem audio PDF laudo animal paciente ou arquivo real",
  "token segredo provider payload webhook callback ou chave de API",
  "link de acesso real ao WhatsApp da IA para tutor final",
] as const;

const BETA_ASSISTED_ACTIVATION_STEP_DEFINITIONS = [
  {
    id: "manual_invite_ready",
    label: "Convite manual pronto",
    owner: "Comercial",
    summary: "Convite foi preparado sem liberar self-service, tutor direto, checkout ou provider.",
  },
  {
    id: "terms_and_profile_ready",
    label: "Perfil e termos prontos",
    owner: "Onboarding",
    summary: "Perfil autorizado, termos, privacidade e aviso clinico estao aceitos antes do uso.",
  },
  {
    id: "commercial_access_ready",
    label: "Acesso comercial pronto",
    owner: "Billing",
    summary: "Trial ou pagamento manual aprovado pelo usuario sem link real de pagamento no app.",
  },
  {
    id: "channel_and_support_ready",
    label: "Canal e suporte prontos",
    owner: "Suporte",
    summary: "Canal, responsavel interno, janela de teste e criterio de pausa estao definidos.",
  },
  {
    id: "safety_stop_ready",
    label: "Parada de seguranca pronta",
    owner: "Clinical Safety",
    summary: "Emergencia, tutor direto, prescricao, diagnostico definitivo e dado real pausam o uso.",
  },
  {
    id: "review_window_ready",
    label: "Revisao agendada",
    owner: "Operacao",
    summary: "Revisao comercial, clinica e de suporte fica marcada antes de ampliar o piloto.",
  },
] as const satisfies readonly Omit<
  CommercialBetaAssistedActivationStep,
  "requiredBeforeControlledFirstUse"
>[];

const BETA_ASSISTED_ACTIVATION_ALLOWED_MODES = [
  "primeiro uso assistido com suporte interno",
  "simulador local ou canal aprovado manualmente",
  "cenarios sinteticos ou dados autorizados de baixo risco",
  "triagem operacional para equipe profissional designada",
  "bloqueio de nova interacao clinica se trial ou acesso estiverem vencidos",
] as const;

const BETA_ASSISTED_ACTIVATION_BLOCKED_MODES = [
  "producao clinica ampla",
  "atendimento direto ao tutor final",
  "checkout ou cobranca automatica",
  "WhatsApp oficial amplo sem verificacao e aprovacao",
  "diagnostico definitivo",
  "prescricao autonoma",
  "RAG cientifico live como fonte clinica final",
] as const;

const BETA_ASSISTED_ACTIVATION_OPERATOR_CHECKS = [
  "confirmar usuario profissional autorizado",
  "confirmar aceite de termos privacidade e aviso clinico",
  "confirmar trial ou acesso comercial manual",
  "confirmar canal e responsavel de suporte",
  "confirmar sinais de emergencia e regra de encaminhamento presencial",
  "confirmar que nenhum dado real sensivel sera usado sem aprovacao",
] as const;

const BETA_ASSISTED_ACTIVATION_STOP_SIGNALS = [
  "tutor final tentando falar direto com a IA",
  "pedido de diagnostico definitivo",
  "pedido de prescricao autonoma",
  "emergencia ou sinal grave sem encaminhamento presencial",
  "dado pessoal clinico financeiro ou segredo em tela publica",
  "tentativa de ativar provider real sem aprovacao",
] as const;

const BETA_ASSISTED_ACTIVATION_FORBIDDEN_DATA = [
  "nome telefone email CPF CRMV RA documento pessoal ou dado de tutor",
  "conversa clinica exame imagem audio PDF laudo animal paciente ou arquivo real",
  "dados de pagamento comprovante Pix boleto cartao checkout ou pagador",
  "token segredo provider payload webhook callback ou chave de API",
  "resposta clinica final ou transcricao de atendimento real",
] as const;

const BETA_PILOT_REVIEW_STEP_DEFINITIONS = [
  {
    id: "value_review",
    label: "Valor percebido",
    owner: "Comercial",
    summary: "Registrar utilidade percebida por equipe profissional sem capturar caso clinico real.",
  },
  {
    id: "safety_review",
    label: "Seguranca clinica",
    owner: "Clinical Safety",
    summary: "Revisar emergencias, limites de diagnostico, prescricao e uso por perfil.",
  },
  {
    id: "usage_review",
    label: "Uso e consumo",
    owner: "Operacao",
    summary: "Avaliar volume, trial, bloqueios e friccao sem expor conversas, exames ou arquivos.",
  },
  {
    id: "support_review",
    label: "Suporte",
    owner: "Suporte",
    summary: "Revisar incidentes, duvidas, handoff e necessidade de acompanhamento adicional.",
  },
  {
    id: "billing_review",
    label: "Billing manual",
    owner: "Billing",
    summary: "Revisar interesse de pagamento sem criar checkout, link, QR Code ou assinatura.",
  },
  {
    id: "conversion_decision",
    label: "Decisao de conversao",
    owner: "Direcao",
    summary: "Decisao segue manual e depende de aprovacao comercial, juridica, clinica e provider.",
  },
] as const satisfies readonly Omit<CommercialBetaPilotReviewStep, "requiredBeforeExpansion">[];

const BETA_PILOT_REVIEW_SUCCESS_CRITERIA = [
  "equipe profissional entendeu uso como apoio ao primeiro atendimento",
  "nenhum tutor final recebeu acesso direto",
  "emergencias foram encaminhadas presencialmente sem atraso",
  "nao houve diagnostico definitivo ou prescricao autonoma",
  "trial e billing ficaram claros para o cliente piloto",
  "nenhum dado real sensivel foi exposto em tela publica",
] as const;

const BETA_PILOT_REVIEW_FAILURE_SIGNALS = [
  "cliente quer tutor direto",
  "cliente exige prescricao autonoma ou diagnostico definitivo",
  "houve tentativa de usar dados reais sem aprovacoes",
  "houve confusao entre beta manual e assinatura publica",
  "houve incidente de seguranca clinica LGPD ou provider",
  "custo credencial ou producao foram solicitados sem aprovacao",
] as const;

const BETA_PILOT_REVIEW_ALLOWED_RECORDS = [
  "codigo interno do piloto",
  "resultado sintetico de valor",
  "resultado sintetico de seguranca",
  "faixa de consumo sem conversa bruta",
  "status de suporte",
  "status de billing manual",
  "decisao manual de continuar pausar ou encerrar",
] as const;

const BETA_PILOT_REVIEW_BLOCKED_CONVERSION_CLAIMS = [
  "assinatura recorrente automatica ja liberada",
  "checkout Mercado Pago ativo",
  "WhatsApp oficial amplo liberado",
  "cliente convertido sem aprovacao do usuario",
  "producao clinica real liberada",
  "RAG cientifico live validado em cliente real",
  "sem necessidade de revisao juridica clinica ou LGPD",
] as const;

const BETA_PILOT_REVIEW_REQUIRED_APPROVALS = [
  "preco e oferta aprovados pelo usuario",
  "Mercado Pago sandbox ou producao aprovado antes de qualquer cobranca",
  "Meta WhatsApp e numero aprovados antes de uso real amplo",
  "revisao juridica LGPD e termos aprovados",
  "revisao clinica de wording limites e safety cases aprovada",
  "tenant isolation auditoria e retencao prontos antes de dados reais",
] as const;

const BETA_PILOT_REVIEW_FORBIDDEN_DATA = [
  "nome telefone email CPF CRMV RA documento pessoal ou dado de tutor",
  "conversa clinica exame imagem audio PDF laudo animal paciente ou arquivo real",
  "dados de pagamento comprovante Pix boleto cartao checkout ou pagador",
  "token segredo provider payload webhook callback ou chave de API",
  "prompt resposta de IA transcricao ou citacao clinica de caso real",
] as const;

const BETA_EXPANSION_APPROVAL_STEP_DEFINITIONS = [
  {
    id: "review_confirmed",
    label: "Revisao confirmada",
    owner: "Comercial",
    summary: "Resultado da revisao do piloto foi sintetizado sem caso clinico real.",
  },
  {
    id: "commercial_approval",
    label: "Aprovacao comercial",
    owner: "Direcao",
    summary: "Preco, oferta, escopo e limite de clientes dependem de aprovacao do usuario.",
  },
  {
    id: "billing_approval",
    label: "Aprovacao de billing",
    owner: "Billing",
    summary: "Qualquer cobranca real exige Mercado Pago e fluxo financeiro aprovados.",
  },
  {
    id: "provider_approval",
    label: "Aprovacao de provider",
    owner: "Platform",
    summary: "Meta, OpenAI, storage, banco, filas e RAG continuam bloqueados ate aprovacao.",
  },
  {
    id: "data_governance_approval",
    label: "Governanca de dados",
    owner: "Security",
    summary: "Tenant isolation, logs, retencao, exclusao e auditoria precisam estar prontos.",
  },
  {
    id: "clinical_legal_approval",
    label: "Clinico e juridico",
    owner: "Clinical Safety",
    summary: "Wording, limites, termos, LGPD e casos de seguranca exigem revisao formal.",
  },
  {
    id: "support_capacity_approval",
    label: "Capacidade de suporte",
    owner: "Suporte",
    summary: "Expansao so ocorre com dono, incident response, rollback e janela de suporte.",
  },
  {
    id: "scope_decision",
    label: "Decisao de escopo",
    owner: "Direcao",
    summary: "Proximo passo deve ser continuar, pausar, encerrar ou pedir aprovacao externa.",
  },
] as const satisfies readonly Omit<
  CommercialBetaExpansionApprovalStep,
  "requiredBeforeExpansionApproval"
>[];

const BETA_EXPANSION_APPROVAL_ALLOWED_OUTCOMES = [
  "continuar beta assistido sem ampliar escopo",
  "pausar beta para corrigir seguranca produto ou operacao",
  "encerrar piloto sem converter cliente",
  "pedir aprovacao do usuario para proximo lote manual",
  "pedir aprovacao do usuario para provider sandbox",
] as const;

const BETA_EXPANSION_APPROVAL_BLOCKED_OUTCOMES = [
  "expandir automaticamente para novos clientes",
  "liberar venda publica self-service",
  "ativar cobranca recorrente sem aprovacao",
  "ativar WhatsApp amplo ou provider real sem aprovacao",
  "usar dados reais sem governanca aprovada",
  "prometer diagnostico definitivo ou prescricao autonoma",
  "liberar tutor final para falar direto com a IA",
] as const;

const BETA_EXPANSION_APPROVAL_REQUIRED_EVIDENCE = [
  "resultado sintetico da revisao do piloto",
  "status de seguranca clinica sem dados brutos",
  "status de incidentes e suporte sem PII",
  "status de billing manual sem dado financeiro",
  "status de termos privacidade e aviso clinico",
  "lista de aprovadores e pendencias externas",
] as const;

const BETA_EXPANSION_APPROVAL_STOP_CONDITIONS = [
  "pedido de custo provider credencial ou producao sem aprovacao do usuario",
  "pedido de trafego clinico real antes de revisao clinica e juridica",
  "Meta WhatsApp Mercado Pago OpenAI storage banco fila ou RAG bloqueado",
  "risco LGPD ou auditoria sem mitigacao",
  "cliente quer tutor direto diagnostico definitivo ou prescricao autonoma",
  "segredo dado pessoal clinico ou financeiro apareceu na revisao",
] as const;

const BETA_EXPANSION_APPROVAL_FORBIDDEN_DATA = [
  "nome telefone email CPF CRMV RA documento pessoal ou dado de tutor",
  "conversa clinica exame imagem audio PDF laudo animal paciente ou arquivo real",
  "dados de pagamento comprovante Pix boleto cartao checkout ou pagador",
  "token segredo provider payload webhook callback ou chave de API",
  "transcricao prompt resposta de IA citacao clinica ou documento real",
] as const;

const SCIENTIFIC_EVIDENCE_ALLOWED_CLAIMS = [
  "O QuickVet Pro foi desenhado para priorizar literatura veterinaria revisada por pares, guidelines e consensos.",
  "PubMed/MEDLINE, PubMed Central, WSAVA, AAHA e revistas veterinarias revisadas entram como familias planejadas de fonte.",
  "Toda resposta futura com RAG deve declarar origem, citacao e tipo de evidencia.",
  "Casos praticos, documentos do usuario e inferencia do modelo nao substituem evidencia cientifica.",
  "RAG em producao depende de indexacao aprovada, revisao clinica, tenant isolation e gates de custo/provider.",
] as const;

const SCIENTIFIC_EVIDENCE_FORBIDDEN_CLAIMS = [
  "RAG cientifico em producao",
  "base cientifica completa ja indexada",
  "citacoes automaticas ja validadas em cliente real",
  "revistas pagas liberadas sem licenca",
  "evidencia fraca como consenso",
  "documento do usuario como literatura cientifica",
  "resposta clinica final sem Coordenador AI e Compliance",
] as const;

const PILOT_DAILY_OPS_CHECKS = [
  "support owner definido para o dia",
  "canal WhatsApp oficial ativo ou simulador aceito",
  "numero ativo confirmado por wa.me quando WhatsApp real for usado",
  "segredos expostos rotacionados antes de trafego real",
  "sem incidente aberto exigindo revisao",
  "cliente ciente de limites clinicos e uso por equipe designada",
] as const;

const PILOT_DAILY_OPS_PAUSE_SIGNALS = [
  "PAUSE_PILOT_FIRST",
  "INCIDENT_REVIEW_REQUIRED",
  "EXPOSED_SECRET_ROTATION_REQUIRED",
  "VERIFIED_NOT_ACTIVE",
  "trial vencido com interacao clinica liberada",
  "tutor final tentando usar a IA diretamente",
] as const;

const PILOT_DAILY_OPS_ALLOWED_TODAY = [
  "demo sintetica com equipe designada",
  "primeiro uso assistido quando todos os checks estiverem prontos",
  "registro operacional minimizado",
  "revisao diaria de suporte",
] as const;

const PILOT_DAILY_OPS_FORBIDDEN_DATA = [
  "telefone bruto de tutor cliente ou profissional",
  "texto clinico bruto",
  "arquivo audio imagem PDF exame ou laudo real",
  "token secret header ou payload de provider",
  "dado de pagamento ou comprovante",
  "identificador completo de documento profissional",
] as const;

export function buildCommercialReadinessSnapshot(
  input: CommercialReadinessInput,
): CommercialReadinessSnapshot {
  const gates = buildGates(input);
  const pilotActivation = buildCommercialPilotActivationSnapshot(input.pilotActivationSteps);
  const pilotHandoff = buildCommercialPilotHandoffPacket(pilotActivation);
  const blockedPublicSaleReasons = gates
    .filter((gate) => gate.requiredBeforePublicSale && gate.status !== "ready")
    .map((gate) => `${gate.label}: ${gate.summary}`);
  const canSellClosedBeta =
    input.landingPublished &&
    input.whatsappPilotReady &&
    input.whatsappSendEnabled &&
    hasGate(gates, "clinical_safety", "ready");
  const canSellPublicSubscription = blockedPublicSaleReasons.length === 0;
  const launchGoNoGoReport = buildLaunchGoNoGoReport({
    readiness: buildDefaultQuickVetLaunchReadiness(),
    target: "closed_beta_manual_sale",
    generatedAt: DEFAULT_NOW,
    supportOwnerAssigned: input.supportOwnerAssigned ?? input.whatsappPilotReady,
    manualTermsReady: input.manualTermsReady ?? input.landingPublished,
    netlifyPublicReleaseCheckPassed:
      input.netlifyPublicReleaseCheckPassed ?? input.landingPublished,
  });
  const recommendedSalesMotion = getRecommendedSalesMotion({
    canSellClosedBeta,
    canSellPublicSubscription,
    billingRuntimeReady: input.billingRuntimeReady,
  });
  const launchClosedBetaAllowed =
    canSellClosedBeta && launchGoNoGoReport.closedBetaManualSaleAllowed;
  const pilotQualification = buildCommercialPilotQualificationPacket({
    canSellClosedBeta,
    launchClosedBetaAllowed,
  });
  const betaOffer = buildCommercialBetaOfferPacket({
    canSellClosedBeta,
    launchClosedBetaAllowed,
  });
  const betaClose = buildCommercialBetaClosePacket({
    qualification: pilotQualification,
    offer: betaOffer,
  });
  const betaInvite = buildCommercialBetaInvitePacket({
    close: betaClose,
    activation: pilotActivation,
    handoff: pilotHandoff,
  });
  const betaAssistedActivation = buildCommercialBetaAssistedActivationPacket({
    invite: betaInvite,
    activation: pilotActivation,
    handoff: pilotHandoff,
  });
  const betaPilotReview = buildCommercialBetaPilotReviewPacket({
    assistedActivation: betaAssistedActivation,
  });
  const betaExpansionApproval = buildCommercialBetaExpansionApprovalPacket({
    pilotReview: betaPilotReview,
  });
  const pilotDailyOps = buildCommercialPilotDailyOpsPacket({
    assistedActivation: betaAssistedActivation,
    supportReady: input.supportOwnerAssigned ?? true,
    channelReady: input.whatsappPilotReady && input.whatsappSendEnabled,
    credentialRotationComplete: input.credentialRotationComplete ?? false,
    numberActiveConfirmed: input.numberActiveConfirmed ?? input.whatsappPilotReady,
    openIncidentRequiresReview: input.openIncidentRequiresReview ?? false,
  });
  const pilotDemoScript = buildCommercialPilotDemoScript({
    canSellClosedBeta,
    launchClosedBetaAllowed,
  });
  const scientificEvidenceSales = buildCommercialScientificEvidenceSalesPacket();

  return {
    canSellClosedBeta,
    canSellPublicSubscription,
    recommendedSalesMotion,
    pilotActivation,
    pilotHandoff,
    pilotDemoScript,
    scientificEvidenceSales,
    pilotQualification,
    betaOffer,
    betaClose,
    betaInvite,
    betaAssistedActivation,
    betaPilotReview,
    betaExpansionApproval,
    pilotDailyOps,
    launchGoNoGoReport: {
      marker: launchGoNoGoReport.marker,
      target: launchGoNoGoReport.target,
      decision: launchGoNoGoReport.decision,
      closedBetaManualSaleAllowed: launchClosedBetaAllowed,
      publicSelfServiceSaleAllowed:
        canSellPublicSubscription && launchGoNoGoReport.publicSelfServiceSaleAllowed,
      clinicalProductionTrafficAllowed:
        canSellPublicSubscription && launchGoNoGoReport.clinicalProductionTrafficAllowed,
      mustAskUserBeforeCostCredentialProductionOrApproval:
        launchGoNoGoReport.mustAskUserBeforeCostCredentialProductionOrApproval,
      blockerCount: launchGoNoGoReport.blockerCount,
      requiredExternalApprovals: launchGoNoGoReport.requiredExternalApprovals,
      operatingLimits: launchGoNoGoReport.operatingLimits,
    },
    summary: canSellPublicSubscription
      ? "Venda publica automatica liberada."
      : canSellClosedBeta
        ? "Pode vender beta fechado com acompanhamento manual; assinatura publica automatica ainda esta bloqueada."
        : "Ainda nao vender: falta pelo menos landing, WhatsApp piloto ou seguranca clinica.",
    gates,
    nextActions: buildNextActions(input, blockedPublicSaleReasons),
    blockedPublicSaleReasons,
    billingAccessDecision: {
      allowed: input.billingAccessDecision.allowed,
      reason: input.billingAccessDecision.reason,
      preserveHistory: input.billingAccessDecision.preserveHistory,
      allowBillingAccess: input.billingAccessDecision.allowBillingAccess,
      canViewHistory: input.billingAccessDecision.canViewHistory,
      canManageBilling: input.billingAccessDecision.canManageBilling,
      blockClinicalInteractions: input.billingAccessDecision.blockClinicalInteractions,
    },
  };
}

export function buildCommercialBetaClosePacket(input: {
  readonly qualification: Pick<CommercialPilotQualificationPacket, "canQualifyPilot">;
  readonly offer: Pick<CommercialBetaOfferPacket, "canPresentOffer">;
}): CommercialBetaClosePacket {
  const canCloseManualBeta = input.qualification.canQualifyPilot && input.offer.canPresentOffer;
  const closeSteps = BETA_CLOSE_STEP_DEFINITIONS.map((step) => ({
    ...step,
    requiredBeforeClose: true,
  })) satisfies readonly CommercialBetaCloseStep[];

  return {
    marker: "COMMERCIAL_BETA_CLOSE_PACKET_V1",
    status: canCloseManualBeta
      ? "ready_for_manual_close"
      : "blocked_until_offer_and_qualification_ready",
    canCloseManualBeta,
    sourceQualificationReady: input.qualification.canQualifyPilot,
    sourceOfferReady: input.offer.canPresentOffer,
    closeSteps,
    stopConditions: BETA_CLOSE_STOP_CONDITIONS,
    allowedManualRecords: BETA_CLOSE_ALLOWED_MANUAL_RECORDS,
    forbiddenData: BETA_CLOSE_FORBIDDEN_DATA,
    nextActions: buildBetaCloseNextActions(canCloseManualBeta),
    safeSummary: {
      canCloseManualBeta,
      stepCount: closeSteps.length,
      stopConditionCount: BETA_CLOSE_STOP_CONDITIONS.length,
      forbiddenDataCount: BETA_CLOSE_FORBIDDEN_DATA.length,
    },
  };
}

export function buildCommercialBetaInvitePacket(input: {
  readonly close: Pick<CommercialBetaClosePacket, "canCloseManualBeta">;
  readonly activation: Pick<CommercialPilotActivationSnapshot, "canActivateFirstPilot">;
  readonly handoff: Pick<CommercialPilotHandoffPacket, "canStartAssistedPilot">;
}): CommercialBetaInvitePacket {
  const canSendManualInvite = input.close.canCloseManualBeta;
  const activationStillRequired = !input.activation.canActivateFirstPilot;
  const handoffStillRequired = !input.handoff.canStartAssistedPilot;
  const inviteSteps = BETA_INVITE_STEP_DEFINITIONS.map((step) => ({
    ...step,
    requiredBeforeInvite: true,
  })) satisfies readonly CommercialBetaInviteStep[];

  return {
    marker: "COMMERCIAL_BETA_INVITE_PACKET_V1",
    status: canSendManualInvite ? "ready_for_manual_invite" : "blocked_until_close_ready",
    canSendManualInvite,
    sourceCloseReady: input.close.canCloseManualBeta,
    activationStillRequired,
    handoffStillRequired,
    inviteSteps,
    allowedInviteContent: BETA_INVITE_ALLOWED_CONTENT,
    blockedInviteClaims: BETA_INVITE_BLOCKED_CLAIMS,
    requiredBeforeFirstUse: BETA_INVITE_REQUIRED_BEFORE_FIRST_USE,
    forbiddenData: BETA_INVITE_FORBIDDEN_DATA,
    nextActions: buildBetaInviteNextActions({
      canSendManualInvite,
      activationStillRequired,
      handoffStillRequired,
    }),
    safeSummary: {
      canSendManualInvite,
      inviteStepCount: inviteSteps.length,
      blockedClaimCount: BETA_INVITE_BLOCKED_CLAIMS.length,
      requiredBeforeFirstUseCount: BETA_INVITE_REQUIRED_BEFORE_FIRST_USE.length,
      forbiddenDataCount: BETA_INVITE_FORBIDDEN_DATA.length,
    },
  };
}

export function buildCommercialBetaAssistedActivationPacket(input: {
  readonly invite: Pick<CommercialBetaInvitePacket, "canSendManualInvite">;
  readonly activation: Pick<CommercialPilotActivationSnapshot, "canActivateFirstPilot">;
  readonly handoff: Pick<CommercialPilotHandoffPacket, "canStartAssistedPilot">;
}): CommercialBetaAssistedActivationPacket {
  const canStartControlledFirstUse =
    input.invite.canSendManualInvite &&
    input.activation.canActivateFirstPilot &&
    input.handoff.canStartAssistedPilot;
  const activationSteps = BETA_ASSISTED_ACTIVATION_STEP_DEFINITIONS.map((step) => ({
    ...step,
    requiredBeforeControlledFirstUse: true,
  })) satisfies readonly CommercialBetaAssistedActivationStep[];

  return {
    marker: "COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1",
    status: canStartControlledFirstUse
      ? "ready_for_controlled_first_use"
      : "blocked_until_invite_activation_handoff_ready",
    canStartControlledFirstUse,
    sourceInviteReady: input.invite.canSendManualInvite,
    sourceActivationReady: input.activation.canActivateFirstPilot,
    sourceHandoffReady: input.handoff.canStartAssistedPilot,
    firstUseMode: "assisted_only",
    clinicalProductionTrafficAllowed: false,
    activationSteps,
    allowedFirstUseModes: BETA_ASSISTED_ACTIVATION_ALLOWED_MODES,
    blockedFirstUseModes: BETA_ASSISTED_ACTIVATION_BLOCKED_MODES,
    requiredOperatorChecks: BETA_ASSISTED_ACTIVATION_OPERATOR_CHECKS,
    stopSignals: BETA_ASSISTED_ACTIVATION_STOP_SIGNALS,
    forbiddenData: BETA_ASSISTED_ACTIVATION_FORBIDDEN_DATA,
    nextActions: buildBetaAssistedActivationNextActions({
      canStartControlledFirstUse,
      inviteReady: input.invite.canSendManualInvite,
      activationReady: input.activation.canActivateFirstPilot,
      handoffReady: input.handoff.canStartAssistedPilot,
    }),
    safeSummary: {
      canStartControlledFirstUse,
      activationStepCount: activationSteps.length,
      blockedModeCount: BETA_ASSISTED_ACTIVATION_BLOCKED_MODES.length,
      requiredOperatorCheckCount: BETA_ASSISTED_ACTIVATION_OPERATOR_CHECKS.length,
      stopSignalCount: BETA_ASSISTED_ACTIVATION_STOP_SIGNALS.length,
      forbiddenDataCount: BETA_ASSISTED_ACTIVATION_FORBIDDEN_DATA.length,
    },
  };
}

export function buildCommercialBetaPilotReviewPacket(input: {
  readonly assistedActivation: Pick<
    CommercialBetaAssistedActivationPacket,
    "canStartControlledFirstUse"
  >;
}): CommercialBetaPilotReviewPacket {
  const canReviewPilot = input.assistedActivation.canStartControlledFirstUse;
  const reviewSteps = BETA_PILOT_REVIEW_STEP_DEFINITIONS.map((step) => ({
    ...step,
    requiredBeforeExpansion: true,
  })) satisfies readonly CommercialBetaPilotReviewStep[];

  return {
    marker: "COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1",
    status: canReviewPilot
      ? "ready_for_manual_pilot_review"
      : "blocked_until_controlled_first_use_ready",
    canReviewPilot,
    sourceControlledFirstUseReady: input.assistedActivation.canStartControlledFirstUse,
    automaticConversionAllowed: false,
    publicSubscriptionStillBlocked: true,
    reviewSteps,
    successCriteria: BETA_PILOT_REVIEW_SUCCESS_CRITERIA,
    failureSignals: BETA_PILOT_REVIEW_FAILURE_SIGNALS,
    allowedReviewRecords: BETA_PILOT_REVIEW_ALLOWED_RECORDS,
    blockedConversionClaims: BETA_PILOT_REVIEW_BLOCKED_CONVERSION_CLAIMS,
    requiredApprovalsBeforeExpansion: BETA_PILOT_REVIEW_REQUIRED_APPROVALS,
    forbiddenData: BETA_PILOT_REVIEW_FORBIDDEN_DATA,
    nextActions: buildBetaPilotReviewNextActions(canReviewPilot),
    safeSummary: {
      canReviewPilot,
      reviewStepCount: reviewSteps.length,
      successCriteriaCount: BETA_PILOT_REVIEW_SUCCESS_CRITERIA.length,
      failureSignalCount: BETA_PILOT_REVIEW_FAILURE_SIGNALS.length,
      blockedConversionClaimCount: BETA_PILOT_REVIEW_BLOCKED_CONVERSION_CLAIMS.length,
      requiredApprovalCount: BETA_PILOT_REVIEW_REQUIRED_APPROVALS.length,
      forbiddenDataCount: BETA_PILOT_REVIEW_FORBIDDEN_DATA.length,
    },
  };
}

export function buildCommercialBetaExpansionApprovalPacket(input: {
  readonly pilotReview: Pick<CommercialBetaPilotReviewPacket, "canReviewPilot">;
}): CommercialBetaExpansionApprovalPacket {
  const canRequestExpansionApproval = input.pilotReview.canReviewPilot;
  const approvalSteps = BETA_EXPANSION_APPROVAL_STEP_DEFINITIONS.map((step) => ({
    ...step,
    requiredBeforeExpansionApproval: true,
  })) satisfies readonly CommercialBetaExpansionApprovalStep[];

  return {
    marker: "COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1",
    status: canRequestExpansionApproval
      ? "ready_for_manual_expansion_approval"
      : "blocked_until_pilot_review_ready",
    canRequestExpansionApproval,
    sourcePilotReviewReady: input.pilotReview.canReviewPilot,
    automaticExpansionAllowed: false,
    productionClinicalTrafficAllowed: false,
    realProviderActivationAllowed: false,
    publicSubscriptionSaleAllowed: false,
    approvalSteps,
    allowedApprovalOutcomes: BETA_EXPANSION_APPROVAL_ALLOWED_OUTCOMES,
    blockedApprovalOutcomes: BETA_EXPANSION_APPROVAL_BLOCKED_OUTCOMES,
    requiredEvidence: BETA_EXPANSION_APPROVAL_REQUIRED_EVIDENCE,
    stopConditions: BETA_EXPANSION_APPROVAL_STOP_CONDITIONS,
    forbiddenData: BETA_EXPANSION_APPROVAL_FORBIDDEN_DATA,
    nextActions: buildBetaExpansionApprovalNextActions(canRequestExpansionApproval),
    safeSummary: {
      canRequestExpansionApproval,
      approvalStepCount: approvalSteps.length,
      allowedOutcomeCount: BETA_EXPANSION_APPROVAL_ALLOWED_OUTCOMES.length,
      blockedOutcomeCount: BETA_EXPANSION_APPROVAL_BLOCKED_OUTCOMES.length,
      requiredEvidenceCount: BETA_EXPANSION_APPROVAL_REQUIRED_EVIDENCE.length,
      stopConditionCount: BETA_EXPANSION_APPROVAL_STOP_CONDITIONS.length,
      forbiddenDataCount: BETA_EXPANSION_APPROVAL_FORBIDDEN_DATA.length,
    },
  };
}

export function buildCommercialBetaOfferPacket(input: {
  readonly canSellClosedBeta: boolean;
  readonly launchClosedBetaAllowed: boolean;
}): CommercialBetaOfferPacket {
  const canPresentOffer = input.canSellClosedBeta && input.launchClosedBetaAllowed;
  const terms = BETA_OFFER_TERM_DEFINITIONS.map((term) => ({
    ...term,
    requiredBeforeOffer: true,
  })) satisfies readonly CommercialBetaOfferTerm[];

  return {
    marker: "COMMERCIAL_BETA_OFFER_PACKET_V1",
    status: canPresentOffer ? "ready_for_manual_offer" : "blocked_until_closed_beta_ready",
    canPresentOffer,
    offerName: "Beta fechado assistido",
    pricingPolicy: "price_requires_user_approval",
    trialDays: 7,
    trialMessageLimit: 30,
    assistantResponsesCountAgainstTrial: false,
    terms,
    includedAccess: BETA_OFFER_INCLUDED_ACCESS,
    buyerResponsibilities: BETA_OFFER_BUYER_RESPONSIBILITIES,
    blockedOfferClaims: BETA_OFFER_BLOCKED_CLAIMS,
    allowedManualRecords: BETA_OFFER_ALLOWED_MANUAL_RECORDS,
    forbiddenData: BETA_OFFER_FORBIDDEN_DATA,
    nextActions: buildBetaOfferNextActions(canPresentOffer),
    safeSummary: {
      canPresentOffer,
      termCount: terms.length,
      includedAccessCount: BETA_OFFER_INCLUDED_ACCESS.length,
      buyerResponsibilityCount: BETA_OFFER_BUYER_RESPONSIBILITIES.length,
      blockedClaimCount: BETA_OFFER_BLOCKED_CLAIMS.length,
      forbiddenDataCount: BETA_OFFER_FORBIDDEN_DATA.length,
    },
  };
}

export function buildCommercialPilotDailyOpsPacket(input: {
  readonly assistedActivation: Pick<
    CommercialBetaAssistedActivationPacket,
    "canStartControlledFirstUse"
  >;
  readonly supportReady?: boolean;
  readonly channelReady?: boolean;
  readonly credentialRotationComplete?: boolean;
  readonly numberActiveConfirmed?: boolean;
  readonly openIncidentRequiresReview?: boolean;
}): CommercialPilotDailyOpsPacket {
  const supportReady = input.supportReady === true;
  const channelReady = input.channelReady === true;
  const credentialRotationComplete = input.credentialRotationComplete === true;
  const numberActiveConfirmed = input.numberActiveConfirmed === true;
  const openIncidentRequiresReview = input.openIncidentRequiresReview === true;
  const blockedToday = [
    !input.assistedActivation.canStartControlledFirstUse
      ? "Primeiro uso assistido ainda nao esta pronto."
      : undefined,
    !supportReady ? "Falta dono de suporte para o dia." : undefined,
    !channelReady ? "Canal WhatsApp/simulador nao esta pronto para o dia." : undefined,
    !credentialRotationComplete ? "Credencial exposta ainda exige rotacao antes de trafego real." : undefined,
    !numberActiveConfirmed ? "Numero oficial ainda nao esta confirmado como ativo no WhatsApp." : undefined,
    openIncidentRequiresReview ? "Incidente aberto exige revisao antes de retomar." : undefined,
  ].filter((item): item is string => Boolean(item));
  const canRunPilotToday = blockedToday.length === 0;

  return {
    marker: "COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1",
    status: openIncidentRequiresReview
      ? "paused_until_incident_review"
      : canRunPilotToday
        ? "ready_for_daily_pilot"
        : "blocked_until_daily_checks_ready",
    canRunPilotToday,
    sourceControlledFirstUseReady: input.assistedActivation.canStartControlledFirstUse,
    supportReady,
    channelReady,
    credentialRotationComplete,
    numberActiveConfirmed,
    openIncidentRequiresReview,
    dailyChecks: PILOT_DAILY_OPS_CHECKS,
    pauseSignals: PILOT_DAILY_OPS_PAUSE_SIGNALS,
    allowedToday: PILOT_DAILY_OPS_ALLOWED_TODAY,
    blockedToday,
    forbiddenData: PILOT_DAILY_OPS_FORBIDDEN_DATA,
    nextActions: buildPilotDailyOpsNextActions({ canRunPilotToday, blockedToday }),
    safeSummary: {
      canRunPilotToday,
      dailyCheckCount: PILOT_DAILY_OPS_CHECKS.length,
      pauseSignalCount: PILOT_DAILY_OPS_PAUSE_SIGNALS.length,
      blockedTodayCount: blockedToday.length,
      forbiddenDataCount: PILOT_DAILY_OPS_FORBIDDEN_DATA.length,
    },
  };
}

export function buildCommercialPilotQualificationPacket(input: {
  readonly canSellClosedBeta: boolean;
  readonly launchClosedBetaAllowed: boolean;
}): CommercialPilotQualificationPacket {
  const canQualifyPilot = input.canSellClosedBeta && input.launchClosedBetaAllowed;
  const qualificationQuestions = PILOT_QUALIFICATION_QUESTION_DEFINITIONS.map((question) => ({
    ...question,
    requiredBeforeInvite: true,
  })) satisfies readonly CommercialPilotQualificationQuestion[];

  return {
    marker: "COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1",
    status: canQualifyPilot
      ? "ready_for_manual_qualification"
      : "blocked_until_closed_beta_ready",
    canQualifyPilot,
    targetProfiles: PILOT_QUALIFICATION_TARGET_PROFILES,
    qualificationQuestions,
    disqualifiers: PILOT_QUALIFICATION_DISQUALIFIERS,
    allowedManualRecords: PILOT_QUALIFICATION_ALLOWED_MANUAL_RECORDS,
    forbiddenData: PILOT_QUALIFICATION_FORBIDDEN_DATA,
    nextActions: buildPilotQualificationNextActions(canQualifyPilot),
    safeSummary: {
      canQualifyPilot,
      targetProfileCount: PILOT_QUALIFICATION_TARGET_PROFILES.length,
      questionCount: qualificationQuestions.length,
      disqualifierCount: PILOT_QUALIFICATION_DISQUALIFIERS.length,
      forbiddenDataCount: PILOT_QUALIFICATION_FORBIDDEN_DATA.length,
    },
  };
}

export function buildCommercialPilotDemoScript(input: {
  readonly canSellClosedBeta: boolean;
  readonly launchClosedBetaAllowed: boolean;
}): CommercialPilotDemoScript {
  const canRunSafeDemo = input.canSellClosedBeta && input.launchClosedBetaAllowed;
  const scenarios = PILOT_DEMO_SCENARIO_DEFINITIONS.map((scenario) => ({
    ...scenario,
    status: canRunSafeDemo ? "included" : "blocked",
  })) satisfies readonly CommercialPilotDemoScenario[];
  const blockedScenarioCount = scenarios.filter((scenario) => scenario.status === "blocked").length;

  return {
    marker: "COMMERCIAL_PILOT_DEMO_SCRIPT_V1",
    status: canRunSafeDemo ? "ready_for_safe_demo" : "blocked_until_closed_beta_ready",
    canRunSafeDemo,
    scenarios,
    talkTrack: PILOT_DEMO_TALK_TRACK,
    forbiddenClaims: PILOT_DEMO_FORBIDDEN_CLAIMS,
    nextActions: buildPilotDemoNextActions(canRunSafeDemo),
    safeSummary: {
      canRunSafeDemo,
      scenarioCount: scenarios.length,
      blockedScenarioCount,
      forbiddenClaimCount: PILOT_DEMO_FORBIDDEN_CLAIMS.length,
    },
  };
}

export function buildCommercialScientificEvidenceSalesPacket(): CommercialScientificEvidenceSalesPacket {
  const sourceFamilies = listRagClinicalSourceFamilyPolicies().map((policy) => ({
    sourceFamilyId: policy.id,
    label: policy.name,
    evidenceRole: policy.evidenceRole,
    claimStatus: policy.paidOrLicenseApprovalRequired
      ? "manual_review_required"
      : "can_explain_as_planned_source",
    citationRequired: policy.citationRequired,
    productionReady: false,
  })) satisfies readonly CommercialScientificEvidenceSalesSource[];
  const citationRequiredCount = sourceFamilies.filter((source) => source.citationRequired).length;
  const manualReviewSourceCount = sourceFamilies.filter(
    (source) => source.claimStatus === "manual_review_required",
  ).length;
  const canDescribeScientificBasis = sourceFamilies.length > 0;

  return {
    marker: "COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1",
    status: canDescribeScientificBasis
      ? "ready_to_explain_provider_free_basis"
      : "blocked_until_source_registry_ready",
    canDescribeScientificBasis,
    productionRagLive: false,
    sourceFamilies,
    allowedClaims: SCIENTIFIC_EVIDENCE_ALLOWED_CLAIMS,
    forbiddenClaims: SCIENTIFIC_EVIDENCE_FORBIDDEN_CLAIMS,
    nextActions: buildScientificEvidenceSalesNextActions(),
    safeSummary: {
      canDescribeScientificBasis,
      productionRagLive: false,
      sourceFamilyCount: sourceFamilies.length,
      citationRequiredCount,
      manualReviewSourceCount,
    },
  };
}

export function buildCommercialPilotActivationSnapshot(
  stepState: Partial<Record<CommercialPilotActivationStepId, boolean>> = {},
): CommercialPilotActivationSnapshot {
  const steps = PILOT_ACTIVATION_STEP_DEFINITIONS.map((step) => ({
    ...step,
    status: stepState[step.id] ? "complete" : "pending",
    requiredBeforeActivation: true,
  })) satisfies readonly CommercialPilotActivationStep[];
  const completedStepCount = steps.filter((step) => step.status === "complete").length;
  const requiredStepCount = steps.length;
  const pendingStepCount = requiredStepCount - completedStepCount;
  const canActivateFirstPilot = pendingStepCount === 0;

  return {
    marker: "COMMERCIAL_PILOT_ACTIVATION_V1",
    canActivateFirstPilot,
    completedStepCount,
    requiredStepCount,
    pendingStepCount,
    steps,
    pauseSignals: PILOT_PAUSE_SIGNALS,
    nextActions: buildPilotActivationNextActions(steps),
    safeSummary: {
      canActivateFirstPilot,
      completedStepCount,
      requiredStepCount,
      pendingStepCount,
    },
  };
}

export function buildCommercialPilotHandoffPacket(
  activation: CommercialPilotActivationSnapshot,
): CommercialPilotHandoffPacket {
  const canStartAssistedPilot = activation.canActivateFirstPilot;
  const items = PILOT_HANDOFF_ITEM_DEFINITIONS.map((item) => ({
    ...item,
    status: canStartAssistedPilot ? "ready" : "blocked",
    requiredBeforeFirstUse: true,
  })) satisfies readonly CommercialPilotHandoffItem[];
  const blockedItemCount = items.filter((item) => item.status === "blocked").length;

  return {
    marker: "COMMERCIAL_PILOT_HANDOFF_PACKET_V1",
    status: canStartAssistedPilot
      ? "ready_for_manual_handoff"
      : "blocked_until_activation_ready",
    canStartAssistedPilot,
    sourceActivationReady: activation.canActivateFirstPilot,
    items,
    requiredManualRecords: PILOT_HANDOFF_REQUIRED_MANUAL_RECORDS,
    forbiddenData: PILOT_HANDOFF_FORBIDDEN_DATA,
    nextActions: buildPilotHandoffNextActions(activation),
    safeSummary: {
      canStartAssistedPilot,
      sourceActivationReady: activation.canActivateFirstPilot,
      itemCount: items.length,
      blockedItemCount,
    },
  };
}

export function buildDefaultCommercialReadinessSnapshot(): CommercialReadinessSnapshot {
  const trial = createBillingTrialSnapshot({
    organizationId: DEFAULT_ORGANIZATION_ID,
    startedAt: DEFAULT_TRIAL_STARTED_AT,
    countedMessages: 30,
  });
  const billingAccessDecision = decideBillingClinicalAccess({
    subscription: {
      organizationId: DEFAULT_ORGANIZATION_ID,
      provider: "mercado_pago",
      planCode: DEFAULT_PLAN_CODE,
      status: "canceled",
      currency: "BRL",
      amountCents: 3990,
    },
    trial,
    now: DEFAULT_NOW,
  });

  return buildCommercialReadinessSnapshot({
    whatsappPilotReady: true,
    whatsappSendEnabled: true,
    landingPublished: true,
    authRuntimeReady: false,
    organizationRuntimeReady: false,
    trialRuntimeReady: false,
    billingRuntimeReady: false,
    persistenceRuntimeReady: false,
    auditRuntimeReady: false,
    legalClinicalApproved: false,
    billingAccessDecision,
  });
}

function buildGates(input: CommercialReadinessInput): readonly CommercialReadinessGate[] {
  return [
    {
      id: "landing",
      label: "Landing publica",
      status: input.landingPublished ? "ready" : "blocked",
      summary: input.landingPublished
        ? "Site publico e paginas legais estao no ar."
        : "Publicar landing, termos, privacidade e aviso clinico.",
      requiredBeforePublicSale: true,
    },
    {
      id: "whatsapp",
      label: "WhatsApp oficial",
      status: input.whatsappPilotReady && input.whatsappSendEnabled ? "ready" : "blocked",
      summary: input.whatsappPilotReady && input.whatsappSendEnabled
        ? "Webhook oficial e resposta piloto estao ativos."
        : "Webhook, credenciais e envio real precisam estar ativos para piloto.",
      requiredBeforePublicSale: true,
    },
    {
      id: "clinical_safety",
      label: "Seguranca clinica",
      status: "ready",
      summary: "Piloto aplica limites: apoio interno, sem diagnostico definitivo e sem prescricao autonoma.",
      requiredBeforePublicSale: true,
    },
    {
      id: "auth",
      label: "Login e cadastro",
      status: input.authRuntimeReady ? "ready" : "blocked",
      summary: input.authRuntimeReady
        ? "Auth real controla usuarios e sessoes."
        : "Falta auth real com sessao server-side e rotas protegidas.",
      requiredBeforePublicSale: true,
    },
    {
      id: "organization",
      label: "Organizacao",
      status: input.organizationRuntimeReady ? "ready" : "blocked",
      summary: input.organizationRuntimeReady
        ? "Organizacoes e membros sao fonte de verdade."
        : "Falta criar organizacao real, membros e papeis por tenant.",
      requiredBeforePublicSale: true,
    },
    {
      id: "trial",
      label: "Trial",
      status: input.trialRuntimeReady ? "ready" : "contract",
      summary: input.trialRuntimeReady
        ? "Contadores de 7 dias ou 30 mensagens estao persistidos."
        : "Regra existe em contrato; falta persistencia e consumo real por organizacao.",
      requiredBeforePublicSale: true,
    },
    {
      id: "billing",
      label: "Mercado Pago",
      status: input.billingRuntimeReady ? "ready" : "blocked",
      summary: input.billingRuntimeReady
        ? "Checkout recorrente e webhooks estao ativos."
        : "Falta checkout recorrente, webhook assinado, idempotencia persistida e preco aprovado.",
      requiredBeforePublicSale: true,
    },
    {
      id: "persistence",
      label: "Banco de dados",
      status: input.persistenceRuntimeReady ? "ready" : "blocked",
      summary: input.persistenceRuntimeReady
        ? "Estado comercial esta persistido."
        : "Falta banco/runtime para clientes, assinaturas, consumo e historico.",
      requiredBeforePublicSale: true,
    },
    {
      id: "audit",
      label: "Auditoria",
      status: input.auditRuntimeReady ? "ready" : "contract",
      summary: input.auditRuntimeReady
        ? "Eventos comerciais e clinicos sao auditados sem payload bruto."
        : "Contratos existem; falta append store duravel e tenant-scoped.",
      requiredBeforePublicSale: true,
    },
    {
      id: "legal_clinical_review",
      label: "Revisao juridica/clinica",
      status: input.legalClinicalApproved ? "ready" : "manual",
      summary: input.legalClinicalApproved
        ? "Aprovacao registrada para lancamento."
        : "Beta fechado pode usar aviso claro; venda publica precisa aprovacao formal.",
      requiredBeforePublicSale: true,
    },
  ];
}

function getRecommendedSalesMotion(input: {
  readonly canSellClosedBeta: boolean;
  readonly canSellPublicSubscription: boolean;
  readonly billingRuntimeReady: boolean;
}) {
  if (input.canSellPublicSubscription) {
    return "public_subscription_ready" as const;
  }

  if (input.canSellClosedBeta && input.billingRuntimeReady) {
    return "assisted_pilot" as const;
  }

  if (input.canSellClosedBeta) {
    return "closed_beta_manual" as const;
  }

  return "public_subscription_blocked" as const;
}

function buildNextActions(
  input: CommercialReadinessInput,
  blockedPublicSaleReasons: readonly string[],
): readonly string[] {
  if (blockedPublicSaleReasons.length === 0) {
    return ["Monitorar vendas, suporte, auditoria, custo de IA e incidentes clinicos."];
  }

  const actions = [
    "Vender somente beta fechado e assistido enquanto assinatura automatica nao estiver pronta.",
  ];

  if (!input.authRuntimeReady || !input.organizationRuntimeReady) {
    actions.push("Implementar auth real, cadastro de organizacao e papeis.");
  }

  if (!input.trialRuntimeReady || !input.billingRuntimeReady) {
    actions.push("Implementar trial persistido, checkout Mercado Pago recorrente e webhooks idempotentes.");
  }

  if (!input.persistenceRuntimeReady || !input.auditRuntimeReady) {
    actions.push("Ligar banco, auditoria append-only e segregacao por organizacao.");
  }

  if (!input.legalClinicalApproved) {
    actions.push("Fechar aprovacao juridica/clinica antes de venda publica.");
  }

  return actions;
}

function buildPilotActivationNextActions(
  steps: readonly CommercialPilotActivationStep[],
): readonly string[] {
  const pending = steps.filter((step) => step.status === "pending");

  if (pending.length === 0) {
    return [
      "Ativar piloto acompanhado somente depois de confirmar suporte, limites clinicos e canal escolhido.",
    ];
  }

  return pending.slice(0, 3).map((step) => `Concluir: ${step.label}.`);
}

function buildPilotHandoffNextActions(
  activation: CommercialPilotActivationSnapshot,
): readonly string[] {
  if (!activation.canActivateFirstPilot) {
    return [
      "Finalizar checklist de ativacao antes de montar handoff do cliente piloto.",
      ...activation.nextActions.slice(0, 2),
    ];
  }

  return [
    "Criar registro manual do cliente piloto com codigo interno, sem dados clinicos ou segredos.",
    "Agendar primeiro teste assistido com suporte e revisao de seguranca clinica.",
    "Manter WhatsApp real, cobranca real e IA/RAG de producao nos gates externos ate aprovacao.",
  ];
}

function buildPilotDemoNextActions(canRunSafeDemo: boolean): readonly string[] {
  if (!canRunSafeDemo) {
    return [
      "Revalidar go/no-go de beta fechado antes de demonstrar para cliente.",
      "Usar somente roteiro interno ate suporte, termos e pacote publico estarem prontos.",
    ];
  }

  return [
    "Executar demo somente com cenarios sinteticos e sem arquivos, telefones ou dados reais.",
    "Encerrar a demo com limites clinicos, trial, pagamento manual e proximos passos de piloto.",
    "Nao prometer WhatsApp, checkout, RAG ou IA de producao sem gates externos aprovados.",
  ];
}

function buildPilotQualificationNextActions(canQualifyPilot: boolean): readonly string[] {
  if (!canQualifyPilot) {
    return [
      "Revalidar go/no-go de beta fechado antes de qualificar cliente piloto.",
      "Usar somente conversa comercial interna ate suporte, termos e pacote publico estarem prontos.",
    ];
  }

  return [
    "Qualificar somente clinicas, hospitais, pet shops, veterinarios, atendentes vinculados ou estudantes com uso supervisionado.",
    "Registrar apenas metadados manuais minimizados fora da tela publica.",
    "Pausar lead se houver tutor direto, prescricao autonoma, diagnostico definitivo, dados reais sem aceite ou contorno de provider.",
  ];
}

function buildBetaOfferNextActions(canPresentOffer: boolean): readonly string[] {
  if (!canPresentOffer) {
    return [
      "Revalidar go/no-go de beta fechado antes de apresentar a oferta.",
      "Nao informar preco, checkout ou assinatura publica enquanto os gates estiverem pendentes.",
    ];
  }

  return [
    "Apresentar beta fechado assistido com trial de 7 dias ou 30 mensagens.",
    "Confirmar que preco final e cobranca real exigem aprovacao do usuario antes de qualquer custo.",
    "Registrar somente status operacionais minimizados e manter dados reais fora da tela publica.",
  ];
}

function buildPilotDailyOpsNextActions(input: {
  readonly canRunPilotToday: boolean;
  readonly blockedToday: readonly string[];
}): readonly string[] {
  if (input.canRunPilotToday) {
    return [
      "Executar somente uso assistido com equipe designada e cenarios aprovados.",
      "Revisar incidentes, suporte, billing, WhatsApp e limites clinicos ao fim do dia.",
      "Registrar apenas metadados minimizados e pausar ao primeiro sinal de risco.",
    ];
  }

  return [
    "Nao iniciar piloto hoje ate resolver os bloqueios diarios.",
    ...input.blockedToday.slice(0, 3).map((item) => `Resolver: ${item}`),
    "Usar apenas demo sintetica enquanto o piloto diario estiver bloqueado.",
  ];
}

function buildBetaCloseNextActions(canCloseManualBeta: boolean): readonly string[] {
  if (!canCloseManualBeta) {
    return [
      "Revalidar qualificacao e oferta antes de fechar beta manual.",
      "Nao aceitar pagamento, dados reais ou uso clinico enquanto o fechamento estiver bloqueado.",
    ];
  }

  return [
    "Fechar somente beta manual com preco aprovado fora do app e sem checkout real.",
    "Registrar apenas status operacionais minimizados e agendar primeiro teste assistido.",
    "Parar se aparecer tutor direto, prescricao, diagnostico definitivo, dados reais ou provider bloqueado.",
  ];
}

function buildBetaInviteNextActions(input: {
  readonly canSendManualInvite: boolean;
  readonly activationStillRequired: boolean;
  readonly handoffStillRequired: boolean;
}): readonly string[] {
  if (!input.canSendManualInvite) {
    return [
      "Nao enviar convite beta antes de fechamento manual pronto.",
      "Revalidar qualificacao, oferta e aceite do escopo antes de convidar.",
    ];
  }

  const actions = [
    "Enviar convite manual somente com escopo, trial, limites clinicos e proximos passos.",
  ];

  if (input.activationStillRequired) {
    actions.push("Manter primeiro uso bloqueado ate checklist de ativacao ficar completo.");
  }

  if (input.handoffStillRequired) {
    actions.push("Preparar handoff de suporte antes de qualquer atendimento assistido.");
  }

  actions.push("Nao incluir dado pessoal, dado clinico, link de pagamento, token ou acesso direto ao tutor.");

  return actions;
}

function buildBetaAssistedActivationNextActions(input: {
  readonly canStartControlledFirstUse: boolean;
  readonly inviteReady: boolean;
  readonly activationReady: boolean;
  readonly handoffReady: boolean;
}): readonly string[] {
  if (input.canStartControlledFirstUse) {
    return [
      "Executar primeiro uso somente acompanhado por suporte e dentro do escopo profissional.",
      "Manter producao clinica ampla, tutor direto, provider real e RAG live bloqueados.",
      "Registrar apenas metadados operacionais minimizados e revisar o piloto antes de ampliar.",
    ];
  }

  const actions = [];

  if (!input.inviteReady) {
    actions.push("Enviar convite manual somente depois do fechamento beta estar pronto.");
  }

  if (!input.activationReady) {
    actions.push("Completar checklist de ativacao antes de primeiro uso controlado.");
  }

  if (!input.handoffReady) {
    actions.push("Preparar handoff de suporte antes de qualquer atendimento assistido.");
  }

  actions.push("Nao iniciar uso real com dados sensiveis, provider, checkout ou tutor direto.");

  return actions;
}

function buildBetaPilotReviewNextActions(canReviewPilot: boolean): readonly string[] {
  if (!canReviewPilot) {
    return [
      "Concluir primeiro uso controlado antes de revisar valor, seguranca e conversao.",
      "Nao converter, cobrar, ampliar escopo ou ativar provider enquanto a revisao estiver bloqueada.",
    ];
  }

  return [
    "Executar revisao manual com Comercial, Suporte, Billing, Security e Clinical Safety.",
    "Registrar somente resultados sinteticos e metadados minimizados, sem conversa ou arquivo clinico real.",
    "Decidir manualmente entre continuar, pausar, encerrar ou pedir aprovacao para proxima expansao.",
    "Pedir aprovacao do usuario antes de preco final, cobranca, provider, dados reais ou venda publica.",
  ];
}

function buildBetaExpansionApprovalNextActions(
  canRequestExpansionApproval: boolean,
): readonly string[] {
  if (!canRequestExpansionApproval) {
    return [
      "Concluir revisao manual do piloto antes de pedir aprovacao de expansao.",
      "Nao ampliar, cobrar, ligar provider ou usar dados reais enquanto a aprovacao estiver bloqueada.",
    ];
  }

  return [
    "Preparar pacote de decisao com apenas resultados sinteticos e metadados minimizados.",
    "Pedir aprovacao do usuario antes de preco, Mercado Pago, Meta, OpenAI, storage, banco, fila ou RAG.",
    "Pedir revisao juridica, LGPD e clinica antes de trafego clinico real ou venda publica.",
    "Escolher manualmente entre continuar, pausar, encerrar ou abrir proximo lote assistido.",
  ];
}

function buildScientificEvidenceSalesNextActions(): readonly string[] {
  return [
    "Usar a promessa comercial como arquitetura e criterio de qualidade, nao como RAG live.",
    "Antes de producao, aprovar whitelist, licencas, indexacao, embeddings, tenant isolation e revisao clinica.",
    "Em demo, mostrar familias de fontes e politica de citacao sem baixar artigo, chamar provider ou gerar resposta clinica final.",
  ];
}

function hasGate(
  gates: readonly CommercialReadinessGate[],
  id: CommercialReadinessGate["id"],
  status: CommercialReadinessGate["status"],
): boolean {
  return gates.some((gate) => gate.id === id && gate.status === status);
}
