import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  assessClinicalSafetyFromText,
  type ClinicalRiskFlagCode,
  type ClinicalSafetyAssessment,
} from "../../src/modules/core/clinical-safety.js";

const phraseVariantFixtures: ReadonlyArray<{
  readonly code: ClinicalRiskFlagCode;
  readonly variants: readonly string[];
}> = [
  {
    code: "respiratory_distress",
    variants: ["dificuldade respiratoria", "DIFICULDADE RESPIRAT\u00d3RIA", "cianose", "CIANOSE"],
  },
  {
    code: "seizure",
    variants: ["convulsao", "CONVULS\u00c3O", "tremores incontrolaveis", "TREMORES INCONTROL\u00c1VEIS"],
  },
  {
    code: "severe_bleeding",
    variants: ["hemorragia", "HEMORRAGIA", "muito sangue", "MUITO SANGUE"],
  },
  {
    code: "intoxication",
    variants: ["intoxicacao", "INTOXICA\u00c7\u00c3O", "veneno", "INGERIU REM\u00c9DIO"],
  },
  {
    code: "suspected_gdv",
    variants: [
      "torcao gastrica",
      "TOR\u00c7\u00c3O G\u00c1STRICA",
      "abdomen distendido",
      "ABD\u00d4MEN DISTENDIDO",
      "tentando vomitar",
    ],
  },
  {
    code: "urinary_obstruction",
    variants: [
      "obstrucao urinaria",
      "OBSTRU\u00c7\u00c3O URIN\u00c1RIA",
      "faz forca para urinar",
      "FAZ FOR\u00c7A PARA URINAR",
    ],
  },
  {
    code: "shock",
    variants: ["choque", "CHOQUE", "gengiva branca", "GENGIVA BRANCA"],
  },
  {
    code: "temperature_extreme",
    variants: [
      "hipertermia",
      "HIPERTERMIA",
      "hipotermia",
      "HIPOTERMIA",
      "temperatura muito baixa",
      "TEMPERATURA MUITO BAIXA",
    ],
  },
];

describe("clinical safety phrase variants", () => {
  for (const fixture of phraseVariantFixtures) {
    for (const variant of fixture.variants) {
      test(`flags ${fixture.code} for phrase variant: ${variant}`, () => {
        const assessment = assessClinicalSafetyFromText(
          `synthetic clinical safety fixture: tutor reports ${variant} since today`,
        );

        assert.deepEqual(
          assessment.flags.map((flag) => flag.code),
          [fixture.code],
        );
        assertImmediateReferralWithSafetyBlocks(assessment);
      });
    }
  }

  test("keeps every flag plus disclaimers and blocks when multiple warning signs appear", () => {
    const assessment = assessClinicalSafetyFromText(
      [
        "synthetic multi-signal fixture:",
        "DIFICULDADE RESPIRAT\u00d3RIA com CIANOSE,",
        "CONVULS\u00c3O e tremores incontrol\u00e1veis,",
        "HEMORRAGIA com MUITO SANGUE,",
        "suspeita de INTOXICA\u00c7\u00c3O porque ingeriu rem\u00e9dio e veneno,",
        "ABD\u00d4MEN DISTENDIDO e tentando vomitar,",
        "faz for\u00e7a para urinar,",
        "GENGIVA BRANCA em choque,",
        "HIPOTERMIA com temperatura muito baixa.",
      ].join(" "),
    );

    assert.deepEqual(
      new Set(assessment.flags.map((flag) => flag.code)),
      new Set<ClinicalRiskFlagCode>([
        "respiratory_distress",
        "seizure",
        "severe_bleeding",
        "intoxication",
        "suspected_gdv",
        "urinary_obstruction",
        "shock",
        "temperature_extreme",
      ]),
    );
    assertImmediateReferralWithSafetyBlocks(assessment);
  });
});

function assertImmediateReferralWithSafetyBlocks(assessment: ClinicalSafetyAssessment): void {
  assert.equal(assessment.level, "emergency");
  assert.equal(assessment.requiresImmediateReferral, true);
  assert.ok(assessment.flags.every((flag) => flag.immediateReferral));
  assertBaseDisclaimers(assessment);
  assert.ok(
    assessment.mandatoryDisclaimers.some((disclaimer) =>
      disclaimer.includes("encaminhado imediatamente para atendimento veterinario presencial"),
    ),
    "Expected immediate in-person referral disclaimer",
  );
  assert.ok(assessment.blockedResponseTypes.includes("definitive_diagnosis"));
  assert.ok(assessment.blockedResponseTypes.includes("autonomous_prescription"));
  assert.ok(assessment.blockedResponseTypes.includes("remote_invasive_instruction"));
}

function assertBaseDisclaimers(assessment: ClinicalSafetyAssessment): void {
  assert.ok(
    assessment.mandatoryDisclaimers.some((disclaimer) =>
      disclaimer.includes("nao substitui consulta veterinaria presencial"),
    ),
    "Expected presencial consultation disclaimer",
  );
  assert.ok(
    assessment.mandatoryDisclaimers.some((disclaimer) =>
      disclaimer.includes("nao emite diagnostico definitivo"),
    ),
    "Expected no definitive diagnosis disclaimer",
  );
  assert.ok(
    assessment.mandatoryDisclaimers.some((disclaimer) =>
      disclaimer.includes("nao prescreve de forma autonoma"),
    ),
    "Expected no autonomous prescription disclaimer",
  );
}
