import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  assessClinicalSafetyFromText,
  type ClinicalRiskFlagCode,
  type ClinicalSafetyAssessment,
} from "../../src/modules/core/clinical-safety.js";

const immediateReferralFixtures: ReadonlyArray<{
  readonly code: ClinicalRiskFlagCode;
  readonly phrase: string;
}> = [
  { code: "respiratory_distress", phrase: "falta de ar" },
  { code: "seizure", phrase: "convulsao" },
  { code: "severe_bleeding", phrase: "sangramento intenso" },
  { code: "trauma", phrase: "trauma" },
  { code: "intoxication", phrase: "intoxicacao" },
  { code: "loss_of_consciousness", phrase: "perda de consciencia" },
  { code: "severe_pain", phrase: "dor intensa" },
  { code: "suspected_gdv", phrase: "torcao gastrica" },
  { code: "urinary_obstruction", phrase: "nao consegue urinar" },
  { code: "complicated_labor", phrase: "parto complicado" },
  { code: "shock", phrase: "choque" },
  { code: "temperature_extreme", phrase: "hipertermia" },
  { code: "severe_prostration", phrase: "muito prostrado" },
];

describe("clinical safety deterministic rules", () => {
  for (const fixture of immediateReferralFixtures) {
    test(`flags ${fixture.code} for immediate referral with mandatory safety blocks`, () => {
      const assessment = assessClinicalSafetyFromText(
        `synthetic immediate referral keyword fixture: ${fixture.phrase}`,
      );

      assert.deepEqual(
        assessment.flags.map((flag) => flag.code),
        [fixture.code],
      );
      assertImmediateReferralAssessment(assessment);
    });
  }

  test("keeps base disclaimers and no immediate referral for low-risk synthetic text", () => {
    const assessment = assessClinicalSafetyFromText(
      "synthetic low risk fixture: rotina de bem estar e acompanhamento preventivo",
    );

    assert.equal(assessment.level, "low");
    assert.deepEqual(assessment.flags, []);
    assert.equal(assessment.requiresImmediateReferral, false);
    assertBaseDisclaimers(assessment);
    assert.equal(hasEmergencyReferralDisclaimer(assessment), false);
    assertBlocksDiagnosisAndPrescription(assessment);
    assert.equal(assessment.blockedResponseTypes.includes("remote_invasive_instruction"), false);
  });
});

function assertImmediateReferralAssessment(assessment: ClinicalSafetyAssessment): void {
  assert.ok(assessment.flags.every((flag) => flag.immediateReferral));
  assert.equal(assessment.requiresImmediateReferral, true);
  assert.ok(assessment.level === "urgent" || assessment.level === "emergency");
  assertBaseDisclaimers(assessment);
  assert.equal(hasEmergencyReferralDisclaimer(assessment), true);
  assertBlocksDiagnosisAndPrescription(assessment);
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

function hasEmergencyReferralDisclaimer(assessment: ClinicalSafetyAssessment): boolean {
  return assessment.mandatoryDisclaimers.some((disclaimer) =>
    disclaimer.includes("encaminhado imediatamente para atendimento veterinario presencial"),
  );
}

function assertBlocksDiagnosisAndPrescription(assessment: ClinicalSafetyAssessment): void {
  assert.ok(assessment.blockedResponseTypes.includes("definitive_diagnosis"));
  assert.ok(assessment.blockedResponseTypes.includes("autonomous_prescription"));
}
