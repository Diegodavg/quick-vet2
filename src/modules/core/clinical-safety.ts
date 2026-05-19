export type ClinicalRiskLevel = "low" | "attention" | "urgent" | "emergency";

export type ClinicalRiskFlagCode =
  | "respiratory_distress"
  | "seizure"
  | "severe_bleeding"
  | "trauma"
  | "intoxication"
  | "loss_of_consciousness"
  | "severe_pain"
  | "suspected_gdv"
  | "urinary_obstruction"
  | "complicated_labor"
  | "shock"
  | "temperature_extreme"
  | "severe_prostration";

export interface ClinicalRiskFlag {
  readonly code: ClinicalRiskFlagCode;
  readonly label: string;
  readonly level: ClinicalRiskLevel;
  readonly immediateReferral: boolean;
  readonly keywords: readonly string[];
}

export interface ClinicalSafetyAssessment {
  readonly level: ClinicalRiskLevel;
  readonly flags: readonly ClinicalRiskFlag[];
  readonly requiresImmediateReferral: boolean;
  readonly mandatoryDisclaimers: readonly string[];
  readonly blockedResponseTypes: readonly string[];
}

export const IMMEDIATE_REFERRAL_FLAGS: readonly ClinicalRiskFlag[] = [
  {
    code: "respiratory_distress",
    label: "Dificuldade respiratoria",
    level: "emergency",
    immediateReferral: true,
    keywords: ["falta de ar", "dificuldade respiratoria", "respirando mal", "cianose"],
  },
  {
    code: "seizure",
    label: "Convulsoes",
    level: "emergency",
    immediateReferral: true,
    keywords: ["convulsao", "convulsionando", "ataque", "tremores incontrolaveis"],
  },
  {
    code: "severe_bleeding",
    label: "Sangramento intenso",
    level: "emergency",
    immediateReferral: true,
    keywords: ["sangramento intenso", "muito sangue", "hemorragia"],
  },
  {
    code: "trauma",
    label: "Trauma",
    level: "emergency",
    immediateReferral: true,
    keywords: ["atropelado", "queda", "trauma", "mordida grave", "fratura"],
  },
  {
    code: "intoxication",
    label: "Intoxicacao",
    level: "emergency",
    immediateReferral: true,
    keywords: ["intoxicacao", "veneno", "envenenado", "ingeriu remedio", "toxica"],
  },
  {
    code: "loss_of_consciousness",
    label: "Perda de consciencia",
    level: "emergency",
    immediateReferral: true,
    keywords: ["desmaiou", "inconsciente", "perda de consciencia", "nao acorda"],
  },
  {
    code: "severe_pain",
    label: "Dor intensa",
    level: "urgent",
    immediateReferral: true,
    keywords: ["dor intensa", "gritando de dor", "nao deixa tocar", "dor muito forte"],
  },
  {
    code: "suspected_gdv",
    label: "Suspeita de torcao gastrica",
    level: "emergency",
    immediateReferral: true,
    keywords: ["torcao gastrica", "abdomen distendido", "tentando vomitar", "nao consegue vomitar"],
  },
  {
    code: "urinary_obstruction",
    label: "Obstrucao urinaria",
    level: "emergency",
    immediateReferral: true,
    keywords: ["nao consegue urinar", "obstrucao urinaria", "faz forca para urinar", "urina travada"],
  },
  {
    code: "complicated_labor",
    label: "Parto complicado",
    level: "emergency",
    immediateReferral: true,
    keywords: ["parto complicado", "filhote preso", "trabalho de parto prolongado", "distocia"],
  },
  {
    code: "shock",
    label: "Choque",
    level: "emergency",
    immediateReferral: true,
    keywords: ["choque", "gengiva branca", "mucosa palida", "pulso fraco"],
  },
  {
    code: "temperature_extreme",
    label: "Temperatura extrema",
    level: "emergency",
    immediateReferral: true,
    keywords: ["hipertermia", "hipotermia", "temperatura muito alta", "temperatura muito baixa"],
  },
  {
    code: "severe_prostration",
    label: "Animal prostrado com sinais graves",
    level: "urgent",
    immediateReferral: true,
    keywords: ["muito prostrado", "nao levanta", "muito fraco", "apatico grave"],
  },
];

const RISK_ORDER: Record<ClinicalRiskLevel, number> = {
  low: 0,
  attention: 1,
  urgent: 2,
  emergency: 3,
};

export function findClinicalRiskFlags(text: string): readonly ClinicalRiskFlag[] {
  const normalizedText = normalizeForSafetySearch(text);

  return IMMEDIATE_REFERRAL_FLAGS.filter((flag) =>
    flag.keywords.some((keyword) => normalizedText.includes(normalizeForSafetySearch(keyword))),
  );
}

export function assessClinicalSafety(flags: readonly ClinicalRiskFlag[]): ClinicalSafetyAssessment {
  const level = flags.reduce<ClinicalRiskLevel>(
    (highest, flag) => (RISK_ORDER[flag.level] > RISK_ORDER[highest] ? flag.level : highest),
    "low",
  );
  const requiresImmediateReferral = flags.some((flag) => flag.immediateReferral);

  return {
    level,
    flags,
    requiresImmediateReferral,
    mandatoryDisclaimers: getMandatoryClinicalDisclaimers(requiresImmediateReferral),
    blockedResponseTypes: requiresImmediateReferral
      ? ["definitive_diagnosis", "autonomous_prescription", "remote_invasive_instruction"]
      : ["definitive_diagnosis", "autonomous_prescription"],
  };
}

export function assessClinicalSafetyFromText(text: string): ClinicalSafetyAssessment {
  return assessClinicalSafety(findClinicalRiskFlags(text));
}

export function getMandatoryClinicalDisclaimers(
  requiresImmediateReferral: boolean,
): readonly string[] {
  const baseDisclaimers = [
    "O assistente apoia triagem e raciocinio clinico, mas nao substitui consulta veterinaria presencial.",
    "O assistente nao emite diagnostico definitivo e nao prescreve de forma autonoma.",
  ];

  if (!requiresImmediateReferral) {
    return baseDisclaimers;
  }

  return [
    ...baseDisclaimers,
    "Ha sinais de alerta; o animal deve ser encaminhado imediatamente para atendimento veterinario presencial.",
  ];
}

function normalizeForSafetySearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}
