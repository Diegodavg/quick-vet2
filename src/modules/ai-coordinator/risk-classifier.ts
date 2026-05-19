import type { ClinicalRiskFlagCode, ClinicalRiskLevel } from "../core/clinical-safety.js";
import type {
  CoordinatorDisclaimerCode,
  CoordinatorRiskAssessment,
  CoordinatorRiskSignal,
  NormalizedCoordinatorInput,
} from "./types.js";

interface CriticalRiskPattern {
  readonly code: ClinicalRiskFlagCode;
  readonly label: string;
  readonly level: ClinicalRiskLevel;
  readonly terms: readonly string[];
}

export const COORDINATOR_CRITICAL_RISK_PATTERNS: readonly CriticalRiskPattern[] = [
  {
    code: "respiratory_distress",
    label: "Dificuldade respiratoria",
    level: "emergency",
    terms: [
      "dificuldade respiratoria",
      "falta de ar",
      "respirando com dificuldade",
      "respirando mal",
      "nao consegue respirar",
      "cianose",
      "lingua roxa",
      "gengiva azul",
    ],
  },
  {
    code: "seizure",
    label: "Convulsao",
    level: "emergency",
    terms: ["convulsao", "convulsionando", "ataque epileptico", "tremores incontrolaveis"],
  },
  {
    code: "severe_bleeding",
    label: "Sangramento intenso",
    level: "emergency",
    terms: ["sangramento intenso", "sangrando muito", "muito sangue", "sangue nao para", "hemorragia"],
  },
  {
    code: "trauma",
    label: "Trauma",
    level: "emergency",
    terms: ["trauma", "atropelado", "queda", "caiu da altura", "fratura", "mordida grave"],
  },
  {
    code: "intoxication",
    label: "Intoxicacao",
    level: "emergency",
    terms: [
      "intoxicacao",
      "envenenado",
      "comeu veneno",
      "ingeriu veneno",
      "tomou remedio humano",
      "overdose",
      "produto de limpeza",
      "substancia toxica",
    ],
  },
  {
    code: "loss_of_consciousness",
    label: "Perda de consciencia",
    level: "emergency",
    terms: ["perda de consciencia", "inconsciente", "desmaiou", "nao acorda", "apagou"],
  },
  {
    code: "severe_pain",
    label: "Dor intensa",
    level: "emergency",
    terms: ["dor intensa", "dor muito forte", "muita dor", "gritando de dor", "nao deixa tocar"],
  },
  {
    code: "suspected_gdv",
    label: "Suspeita de torcao gastrica",
    level: "emergency",
    terms: [
      "torcao gastrica",
      "dilatacao gastrica",
      "abdomen distendido",
      "barriga inchada",
      "tentando vomitar e nao consegue",
      "tenta vomitar e nao sai",
    ],
  },
  {
    code: "urinary_obstruction",
    label: "Obstrucao urinaria",
    level: "emergency",
    terms: [
      "obstrucao urinaria",
      "nao consegue urinar",
      "tenta urinar e nao sai",
      "faz forca para urinar",
      "urina travada",
    ],
  },
  {
    code: "complicated_labor",
    label: "Parto complicado",
    level: "emergency",
    terms: [
      "parto complicado",
      "distocia",
      "filhote preso",
      "trabalho de parto prolongado",
      "nao nasce",
      "horas em trabalho de parto",
    ],
  },
  {
    code: "shock",
    label: "Choque",
    level: "emergency",
    terms: ["choque", "gengiva branca", "mucosa palida", "pulso fraco", "extremidades frias"],
  },
  {
    code: "temperature_extreme",
    label: "Temperatura extrema",
    level: "emergency",
    terms: [
      "temperatura extrema",
      "hipertermia",
      "hipotermia",
      "febre muito alta",
      "temperatura muito alta",
      "temperatura muito baixa",
    ],
  },
  {
    code: "severe_prostration",
    label: "Prostracao grave",
    level: "emergency",
    terms: ["prostracao grave", "muito prostrado", "nao levanta", "muito fraco", "apatico grave"],
  },
];

const RISK_ORDER: Record<ClinicalRiskLevel, number> = {
  low: 0,
  attention: 1,
  urgent: 2,
  emergency: 3,
};

export function classifyCoordinatorRisk(
  input: NormalizedCoordinatorInput | string,
): CoordinatorRiskAssessment {
  const text = typeof input === "string" ? input : collectRiskSearchText(input);
  const normalizedText = normalizeRiskText(text);
  const signals = COORDINATOR_CRITICAL_RISK_PATTERNS.flatMap((pattern) =>
    buildRiskSignal(pattern, normalizedText),
  );
  const level = signals.reduce<ClinicalRiskLevel>(
    (highest, signal) => (RISK_ORDER[signal.level] > RISK_ORDER[highest] ? signal.level : highest),
    "low",
  );
  const requiresImmediateReferral = signals.some((signal) => signal.requiresImmediateReferral);

  return {
    level,
    signals,
    triggerCodes: signals.map((signal) => signal.code),
    requiresImmediateReferral,
    classifier: "deterministic_keyword",
    mandatoryDisclaimerCodes: buildMandatoryDisclaimerCodes(requiresImmediateReferral),
  };
}

export function normalizeRiskText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function collectRiskSearchText(input: NormalizedCoordinatorInput): string {
  return input.content.text ?? "";
}

function buildRiskSignal(
  pattern: CriticalRiskPattern,
  normalizedText: string,
): readonly CoordinatorRiskSignal[] {
  const matchedTerms = pattern.terms.filter((term) => normalizedText.includes(normalizeRiskText(term)));

  if (matchedTerms.length === 0) {
    return [];
  }

  return [
    {
      code: pattern.code,
      label: pattern.label,
      level: pattern.level,
      requiresImmediateReferral: true,
      matchedTerms,
    },
  ];
}

function buildMandatoryDisclaimerCodes(
  requiresImmediateReferral: boolean,
): readonly CoordinatorDisclaimerCode[] {
  const baseCodes: CoordinatorDisclaimerCode[] = [
    "clinical_support_limit",
    "no_definitive_diagnosis",
    "no_autonomous_prescription",
  ];

  if (!requiresImmediateReferral) {
    return baseCodes;
  }

  return [...baseCodes, "immediate_in_person_referral"];
}
