import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildDefaultQuickVetLaunchGoNoGoReport,
  buildDefaultQuickVetLaunchReadiness,
  buildLaunchGoNoGoReport,
  evaluateLaunchReadiness,
} from "../../src/modules/quality/index.js";
import type { LaunchGateInput } from "../../src/modules/quality/index.js";

describe("launch readiness contract", () => {
  test("allows local work while blocking real launch in the default Quick Vet state", () => {
    const decision = buildDefaultQuickVetLaunchReadiness();

    assert.equal(decision.decision, "local_demo_allowed");
    assert.equal(decision.canContinueLocally, true);
    assert.equal(decision.canStartRealTraffic, false);
    assert.equal(decision.mustAskUserNow, false);
    assert.ok(decision.blockers.length >= 1);
    assert.ok(decision.summary.includes("Local demo can keep moving"));
    assert.ok(decision.nextLocalActions.some((action) => action.includes("revistas cientificas")));
  });

  test("requires user approval before cost-bearing actions", () => {
    const decision = evaluateLaunchReadiness({
      gates: buildReadyGates(),
      localDemoValidated: true,
      costBearingActionRequested: true,
    });

    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.canStartRealTraffic, false);
    assert.equal(decision.decision, "pilot_blocked");
  });

  test("requires user approval before clinical production output", () => {
    const decision = evaluateLaunchReadiness({
      gates: buildReadyGates(),
      localDemoValidated: true,
      clinicalOutputRequested: true,
    });

    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.canStartRealTraffic, false);
  });

  test("requires user approval before real traffic", () => {
    const decision = evaluateLaunchReadiness({
      gates: buildReadyGates(),
      localDemoValidated: true,
      realTrafficRequested: true,
    });

    assert.equal(decision.mustAskUserNow, true);
    assert.equal(decision.canContinueLocally, false);
    assert.equal(decision.canStartRealTraffic, false);
  });

  test("can start real traffic only when all gates are ready and no ask gate is active", () => {
    const decision = evaluateLaunchReadiness({
      gates: buildReadyGates(),
      localDemoValidated: true,
    });

    assert.equal(decision.mustAskUserNow, false);
    assert.equal(decision.blockers.length, 0);
    assert.equal(decision.canStartRealTraffic, true);
    assert.equal(decision.decision, "local_demo_allowed");
  });

  test("safe summary does not include raw local evidence text", () => {
    const decision = evaluateLaunchReadiness({
      gates: [
        {
          area: "rag",
          status: "blocked_contract",
          reasons: ["needs_rag_source_curation"],
          localEvidence: ["do not expose this raw evidence string"],
          owner: "RAG clinical agent",
          canProgressWithoutUser: true,
        },
      ],
      localDemoValidated: true,
    });

    assert.equal(decision.safeSummary.localEvidenceCount, 1);
    assert.equal(JSON.stringify(decision.safeSummary).includes("do not expose"), false);
    assert.equal(JSON.stringify(decision.blockers).includes("do not expose"), false);
  });

  test("default blockers include storage, RAG, and clinical/legal approval gates", () => {
    const decision = buildDefaultQuickVetLaunchReadiness();
    const blockerAreas = new Set(decision.blockers.map((blocker) => blocker.area));

    assert.equal(blockerAreas.has("storage"), true);
    assert.equal(blockerAreas.has("rag"), true);
    assert.equal(blockerAreas.has("clinical_legal"), true);
  });

  test("builds a closed-beta manual sale go report without allowing production traffic", () => {
    const report = buildDefaultQuickVetLaunchGoNoGoReport("2026-05-25T09:59:05.000Z");

    assert.equal(report.marker, "LAUNCH_GO_NO_GO_REPORT_V1");
    assert.equal(report.target, "closed_beta_manual_sale");
    assert.equal(report.decision, "go_closed_beta_manual_pre_activation");
    assert.equal(report.closedBetaManualSaleAllowed, true);
    assert.equal(report.publicSelfServiceSaleAllowed, false);
    assert.equal(report.clinicalProductionTrafficAllowed, false);
    assert.equal(report.mustAskUserBeforeCostCredentialProductionOrApproval, true);
    assert.ok(report.blockerCount > 0);
    assert.ok(report.requiredExternalApprovals.includes("Credenciais reais fora do repositorio"));
    assert.ok(report.requiredExternalApprovals.includes("Revisao clinica responsavel"));
    assert.ok(
      report.operatingLimits.some((limit) =>
        limit.includes("Sem checkout publico"),
      ),
    );
  });

  test("blocks closed-beta manual sale when support terms or public release check are missing", () => {
    const readiness = buildDefaultQuickVetLaunchReadiness();
    const report = buildLaunchGoNoGoReport({
      readiness,
      target: "closed_beta_manual_sale",
      generatedAt: "2026-05-25T09:59:05.000Z",
      supportOwnerAssigned: false,
      manualTermsReady: false,
      netlifyPublicReleaseCheckPassed: false,
    });

    assert.equal(report.closedBetaManualSaleAllowed, false);
    assert.equal(report.decision, "no_go_public_sale");
    assert.equal(report.safeSummary.supportOwnerAssigned, false);
    assert.equal(report.safeSummary.manualTermsReady, false);
    assert.equal(report.safeSummary.netlifyPublicReleaseCheckPassed, false);
    assert.ok(report.operatingLimits.some((limit) => limit.includes("falta owner")));
    assert.ok(report.operatingLimits.some((limit) => limit.includes("falta aceite")));
    assert.ok(report.operatingLimits.some((limit) => limit.includes("falta check")));
  });

  test("does not expose raw evidence strings in go/no-go safe summary", () => {
    const readiness = evaluateLaunchReadiness({
      gates: [
        {
          area: "deploy",
          status: "blocked_contract",
          reasons: ["needs_deploy_hardening"],
          localEvidence: ["raw deploy evidence should stay out of safe summary"],
          owner: "Release manager",
          canProgressWithoutUser: true,
        },
      ],
      localDemoValidated: true,
    });
    const report = buildLaunchGoNoGoReport({
      readiness,
      target: "closed_beta_manual_sale",
      generatedAt: "2026-05-25T09:59:05.000Z",
      supportOwnerAssigned: true,
      manualTermsReady: true,
      netlifyPublicReleaseCheckPassed: true,
    });

    assert.equal(JSON.stringify(report.safeSummary).includes("raw deploy evidence"), false);
    assert.equal(report.safeSummary.localEvidenceCount, 1);
  });
});

function buildReadyGates(): readonly LaunchGateInput[] {
  return [
    {
      area: "auth",
      status: "ready_local",
      reasons: [],
      localEvidence: ["local auth contract test"],
      owner: "Security reviewer",
      canProgressWithoutUser: true,
    },
    {
      area: "whatsapp",
      status: "ready_local",
      reasons: [],
      localEvidence: ["webhook contract test"],
      owner: "WhatsApp agent",
      canProgressWithoutUser: true,
    },
  ];
}
