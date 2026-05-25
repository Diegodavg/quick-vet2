import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildCommercialBetaAssistedActivationPacket,
  buildCommercialBetaClosePacket,
  buildCommercialBetaExpansionApprovalPacket,
  buildCommercialBetaInvitePacket,
  buildCommercialBetaOfferPacket,
  buildCommercialBetaPilotReviewPacket,
  buildCommercialFirstClientGoNoGoPacket,
  buildCommercialPilotDailyOpsPacket,
  buildCommercialPilotQualificationPacket,
  buildCommercialScientificEvidenceSalesPacket,
  buildCommercialPilotDemoScript,
  buildCommercialPilotHandoffPacket,
  buildCommercialPilotActivationSnapshot,
  buildCommercialReadinessSnapshot,
  buildDefaultCommercialReadinessSnapshot,
} from "../../src/modules/commercial/index.js";
import type { BillingClinicalAccessDecision } from "../../src/modules/billing/types.js";

const BLOCKED_ACCESS: BillingClinicalAccessDecision = {
  allowed: false,
  reason: "subscription_canceled",
  trialStatus: "expired_by_messages",
  subscriptionStatus: "canceled",
  preserveHistory: true,
  allowBillingAccess: true,
  canViewHistory: true,
  canManageBilling: true,
  blockClinicalInteractions: true,
  requiredActions: ["Activate a paid subscription."],
  limitations: ["Canceled subscription denies new clinical interactions."],
  auditSafeMetadata: {},
};

const ALLOWED_ACCESS: BillingClinicalAccessDecision = {
  ...BLOCKED_ACCESS,
  allowed: true,
  reason: "subscription_active",
  subscriptionStatus: "active",
  trialStatus: "converted",
  blockClinicalInteractions: false,
  requiredActions: [],
  limitations: [],
};

describe("commercial readiness runtime", () => {
  test("allows closed beta while public subscription sale remains blocked", () => {
    const snapshot = buildDefaultCommercialReadinessSnapshot();

    assert.equal(snapshot.canSellClosedBeta, true);
    assert.equal(snapshot.canSellPublicSubscription, false);
    assert.equal(snapshot.pilotActivation.marker, "COMMERCIAL_PILOT_ACTIVATION_V1");
    assert.equal(snapshot.pilotActivation.canActivateFirstPilot, false);
    assert.equal(snapshot.pilotActivation.completedStepCount, 0);
    assert.equal(snapshot.pilotActivation.pendingStepCount, 8);
    assert.equal(snapshot.pilotHandoff.marker, "COMMERCIAL_PILOT_HANDOFF_PACKET_V1");
    assert.equal(snapshot.pilotHandoff.canStartAssistedPilot, false);
    assert.equal(snapshot.pilotHandoff.safeSummary.blockedItemCount, 6);
    assert.equal(snapshot.pilotDemoScript.marker, "COMMERCIAL_PILOT_DEMO_SCRIPT_V1");
    assert.equal(snapshot.pilotDemoScript.canRunSafeDemo, true);
    assert.equal(snapshot.pilotDemoScript.safeSummary.scenarioCount, 6);
    assert.equal(snapshot.scientificEvidenceSales.marker, "COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1");
    assert.equal(snapshot.scientificEvidenceSales.productionRagLive, false);
    assert.equal(snapshot.scientificEvidenceSales.safeSummary.sourceFamilyCount, 7);
    assert.equal(snapshot.pilotQualification.marker, "COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1");
    assert.equal(snapshot.pilotQualification.canQualifyPilot, true);
    assert.equal(snapshot.pilotQualification.safeSummary.questionCount, 8);
    assert.equal(snapshot.betaOffer.marker, "COMMERCIAL_BETA_OFFER_PACKET_V1");
    assert.equal(snapshot.betaOffer.canPresentOffer, true);
    assert.equal(snapshot.betaOffer.pricingPolicy, "price_requires_user_approval");
    assert.equal(snapshot.betaClose.marker, "COMMERCIAL_BETA_CLOSE_PACKET_V1");
    assert.equal(snapshot.betaClose.canCloseManualBeta, true);
    assert.equal(snapshot.betaClose.safeSummary.stepCount, 6);
    assert.equal(snapshot.betaInvite.marker, "COMMERCIAL_BETA_INVITE_PACKET_V1");
    assert.equal(snapshot.betaInvite.canSendManualInvite, true);
    assert.equal(snapshot.betaInvite.activationStillRequired, true);
    assert.equal(snapshot.betaInvite.handoffStillRequired, true);
    assert.equal(snapshot.betaInvite.safeSummary.inviteStepCount, 6);
    assert.equal(
      snapshot.betaAssistedActivation.marker,
      "COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1",
    );
    assert.equal(snapshot.betaAssistedActivation.canStartControlledFirstUse, false);
    assert.equal(snapshot.betaAssistedActivation.firstUseMode, "assisted_only");
    assert.equal(snapshot.betaAssistedActivation.clinicalProductionTrafficAllowed, false);
    assert.equal(snapshot.betaAssistedActivation.safeSummary.activationStepCount, 6);
    assert.equal(
      snapshot.betaPilotReview.marker,
      "COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1",
    );
    assert.equal(snapshot.betaPilotReview.canReviewPilot, false);
    assert.equal(snapshot.betaPilotReview.automaticConversionAllowed, false);
    assert.equal(snapshot.betaPilotReview.publicSubscriptionStillBlocked, true);
    assert.equal(snapshot.betaPilotReview.safeSummary.reviewStepCount, 6);
    assert.equal(
      snapshot.betaExpansionApproval.marker,
      "COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1",
    );
    assert.equal(snapshot.betaExpansionApproval.canRequestExpansionApproval, false);
    assert.equal(snapshot.betaExpansionApproval.automaticExpansionAllowed, false);
    assert.equal(snapshot.betaExpansionApproval.productionClinicalTrafficAllowed, false);
    assert.equal(snapshot.betaExpansionApproval.realProviderActivationAllowed, false);
    assert.equal(snapshot.betaExpansionApproval.publicSubscriptionSaleAllowed, false);
    assert.equal(snapshot.betaExpansionApproval.safeSummary.approvalStepCount, 8);
    assert.equal(snapshot.pilotDailyOps.marker, "COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1");
    assert.equal(snapshot.pilotDailyOps.canRunPilotToday, false);
    assert.equal(snapshot.pilotDailyOps.status, "blocked_until_daily_checks_ready");
    const firstClient = buildCommercialFirstClientGoNoGoPacket(snapshot);
    assert.equal(firstClient.marker, "COMMERCIAL_FIRST_CLIENT_GO_NO_GO_PACKET_V1");
    assert.equal(firstClient.canStartFirstClientPilot, false);
    assert.equal(firstClient.status, "blocked_until_manual_gates_ready");
    assert.equal(firstClient.publicSaleAllowed, false);
    assert.equal(firstClient.providerCostAllowed, false);
    assert.equal(firstClient.productionClinicalTrafficAllowed, false);
    assert.ok(firstClient.assignedAgents.includes("clinical-safety-reviewer"));
    assert.ok(firstClient.blockedActions.includes("uso direto pelo tutor final"));
    assert.equal(JSON.stringify(firstClient).includes("WHATSAPP_ACCESS_TOKEN"), false);
    assert.ok(
      snapshot.pilotDailyOps.blockedToday.some((reason) => reason.includes("Primeiro uso")),
    );
    assert.ok(
      snapshot.pilotDailyOps.blockedToday.some((reason) => reason.includes("Credencial")),
    );
    assert.equal(snapshot.recommendedSalesMotion, "closed_beta_manual");
    assert.equal(snapshot.launchGoNoGoReport.marker, "LAUNCH_GO_NO_GO_REPORT_V1");
    assert.equal(snapshot.launchGoNoGoReport.decision, "go_closed_beta_manual_pre_activation");
    assert.equal(snapshot.launchGoNoGoReport.closedBetaManualSaleAllowed, true);
    assert.equal(snapshot.launchGoNoGoReport.publicSelfServiceSaleAllowed, false);
    assert.equal(snapshot.launchGoNoGoReport.clinicalProductionTrafficAllowed, false);
    assert.equal(
      snapshot.launchGoNoGoReport.mustAskUserBeforeCostCredentialProductionOrApproval,
      true,
    );
    assert.equal(snapshot.billingAccessDecision.allowBillingAccess, true);
    assert.equal(snapshot.billingAccessDecision.blockClinicalInteractions, true);
    assert.ok(snapshot.blockedPublicSaleReasons.some((reason) => reason.includes("Mercado Pago")));
    assert.ok(snapshot.nextActions.some((action) => action.includes("beta fechado")));
    assert.equal(JSON.stringify(snapshot).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("allows public subscription only when every required runtime gate is ready", () => {
    const snapshot = buildCommercialReadinessSnapshot({
      whatsappPilotReady: true,
      whatsappSendEnabled: true,
      landingPublished: true,
      authRuntimeReady: true,
      organizationRuntimeReady: true,
      trialRuntimeReady: true,
      billingRuntimeReady: true,
      persistenceRuntimeReady: true,
      auditRuntimeReady: true,
      legalClinicalApproved: true,
      billingAccessDecision: ALLOWED_ACCESS,
    });

    assert.equal(snapshot.canSellClosedBeta, true);
    assert.equal(snapshot.canSellPublicSubscription, true);
    assert.equal(snapshot.recommendedSalesMotion, "public_subscription_ready");
    assert.equal(snapshot.pilotActivation.canActivateFirstPilot, false);
    assert.equal(snapshot.pilotHandoff.canStartAssistedPilot, false);
    assert.equal(snapshot.launchGoNoGoReport.closedBetaManualSaleAllowed, true);
    assert.deepEqual(snapshot.blockedPublicSaleReasons, []);
    assert.equal(snapshot.billingAccessDecision.allowed, true);
  });

  test("blocks any selling when WhatsApp pilot is not ready", () => {
    const snapshot = buildCommercialReadinessSnapshot({
      whatsappPilotReady: false,
      whatsappSendEnabled: false,
      landingPublished: true,
      authRuntimeReady: false,
      organizationRuntimeReady: false,
      trialRuntimeReady: false,
      billingRuntimeReady: false,
      persistenceRuntimeReady: false,
      auditRuntimeReady: false,
      legalClinicalApproved: false,
      billingAccessDecision: BLOCKED_ACCESS,
    });

    assert.equal(snapshot.canSellClosedBeta, false);
    assert.equal(snapshot.canSellPublicSubscription, false);
    assert.equal(snapshot.launchGoNoGoReport.closedBetaManualSaleAllowed, false);
    assert.equal(snapshot.recommendedSalesMotion, "public_subscription_blocked");
    assert.ok(snapshot.summary.includes("Ainda nao vender"));
  });

  test("blocks go/no-go beta flag when manual operational prerequisites are missing", () => {
    const snapshot = buildCommercialReadinessSnapshot({
      whatsappPilotReady: true,
      whatsappSendEnabled: true,
      landingPublished: true,
      supportOwnerAssigned: false,
      manualTermsReady: false,
      netlifyPublicReleaseCheckPassed: false,
      authRuntimeReady: false,
      organizationRuntimeReady: false,
      trialRuntimeReady: false,
      billingRuntimeReady: false,
      persistenceRuntimeReady: false,
      auditRuntimeReady: false,
      legalClinicalApproved: false,
      billingAccessDecision: BLOCKED_ACCESS,
    });

    assert.equal(snapshot.canSellClosedBeta, true);
    assert.equal(snapshot.launchGoNoGoReport.closedBetaManualSaleAllowed, false);
    assert.equal(snapshot.launchGoNoGoReport.decision, "no_go_public_sale");
    assert.equal(snapshot.pilotDemoScript.status, "blocked_until_closed_beta_ready");
    assert.ok(snapshot.launchGoNoGoReport.operatingLimits.some((limit) => limit.includes("owner")));
    assert.equal(JSON.stringify(snapshot.launchGoNoGoReport).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("allows first pilot activation only after every manual activation step is complete", () => {
    const activation = buildCommercialPilotActivationSnapshot({
      client_qualified: true,
      responsible_identified: true,
      profiles_validated: true,
      terms_accepted: true,
      beta_plan_approved: true,
      channel_defined: true,
      first_assisted_test_passed: true,
      review_scheduled: true,
    });

    assert.equal(activation.marker, "COMMERCIAL_PILOT_ACTIVATION_V1");
    assert.equal(activation.canActivateFirstPilot, true);
    assert.equal(activation.completedStepCount, 8);
    assert.equal(activation.pendingStepCount, 0);
    assert.ok(activation.pauseSignals.includes("uso direto pelo tutor"));
    assert.equal(JSON.stringify(activation.safeSummary).includes("Cliente qualificado"), false);
  });

  test("keeps pilot activation pending when clinical or billing prerequisites are incomplete", () => {
    const activation = buildCommercialPilotActivationSnapshot({
      client_qualified: true,
      responsible_identified: true,
      terms_accepted: true,
    });

    assert.equal(activation.canActivateFirstPilot, false);
    assert.equal(activation.completedStepCount, 3);
    assert.equal(activation.pendingStepCount, 5);
    assert.ok(activation.nextActions.some((action) => action.includes("Perfis validados")));
    assert.ok(activation.nextActions.some((action) => action.includes("Plano beta aprovado")));
    assert.equal(JSON.stringify(activation).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("builds a provider-free pilot handoff packet only from completed activation state", () => {
    const activation = buildCommercialPilotActivationSnapshot({
      client_qualified: true,
      responsible_identified: true,
      profiles_validated: true,
      terms_accepted: true,
      beta_plan_approved: true,
      channel_defined: true,
      first_assisted_test_passed: true,
      review_scheduled: true,
    });
    const handoff = buildCommercialPilotHandoffPacket(activation);

    assert.equal(handoff.marker, "COMMERCIAL_PILOT_HANDOFF_PACKET_V1");
    assert.equal(handoff.status, "ready_for_manual_handoff");
    assert.equal(handoff.canStartAssistedPilot, true);
    assert.equal(handoff.safeSummary.itemCount, 6);
    assert.equal(handoff.safeSummary.blockedItemCount, 0);
    assert.ok(handoff.requiredManualRecords.includes("codigo interno do cliente piloto"));
    assert.ok(handoff.forbiddenData.includes("conversa clinica bruta"));
    assert.equal(JSON.stringify(handoff.safeSummary).includes("Handoff suporte"), false);
    assert.equal(JSON.stringify(handoff).includes("OPENAI_API_KEY"), false);
  });

  test("builds a daily pilot ops packet only when support channel number credentials and incident gates are clear", () => {
    const packet = buildCommercialPilotDailyOpsPacket({
      assistedActivation: { canStartControlledFirstUse: true },
      supportReady: true,
      channelReady: true,
      credentialRotationComplete: true,
      numberActiveConfirmed: true,
      openIncidentRequiresReview: false,
    });

    assert.equal(packet.marker, "COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1");
    assert.equal(packet.status, "ready_for_daily_pilot");
    assert.equal(packet.canRunPilotToday, true);
    assert.equal(packet.safeSummary.blockedTodayCount, 0);
    assert.ok(packet.pauseSignals.includes("PAUSE_PILOT_FIRST"));
    assert.ok(packet.forbiddenData.some((item) => item.includes("telefone bruto")));
    assert.equal(JSON.stringify(packet.safeSummary).includes("telefone bruto"), false);
    assert.equal(JSON.stringify(packet).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("allows first client go/no-go only after manual activation daily ops and safety gates pass", () => {
    const snapshot = buildCommercialReadinessSnapshot({
      whatsappPilotReady: true,
      whatsappSendEnabled: true,
      landingPublished: true,
      supportOwnerAssigned: true,
      manualTermsReady: true,
      netlifyPublicReleaseCheckPassed: true,
      credentialRotationComplete: true,
      numberActiveConfirmed: true,
      authRuntimeReady: true,
      organizationRuntimeReady: true,
      trialRuntimeReady: true,
      billingRuntimeReady: true,
      persistenceRuntimeReady: true,
      auditRuntimeReady: true,
      legalClinicalApproved: true,
      pilotActivationSteps: {
        client_qualified: true,
        responsible_identified: true,
        profiles_validated: true,
        terms_accepted: true,
        beta_plan_approved: true,
        channel_defined: true,
        first_assisted_test_passed: true,
        review_scheduled: true,
      },
      billingAccessDecision: ALLOWED_ACCESS,
    });
    const packet = buildCommercialFirstClientGoNoGoPacket(snapshot);

    assert.equal(packet.status, "ready_for_manual_first_client");
    assert.equal(packet.canStartFirstClientPilot, true);
    assert.equal(packet.firstClientMode, "manual_assisted_beta");
    assert.equal(packet.safeSummary.checkCount, 8);
    assert.equal(packet.safeSummary.blockedCheckCount, 0);
    assert.equal(packet.publicSaleAllowed, false);
    assert.equal(packet.providerCostAllowed, false);
    assert.equal(packet.productionClinicalTrafficAllowed, false);
    assert.ok(packet.allowedActions.some((action) => action.includes("primeiro uso assistido")));
    assert.ok(packet.blockedActions.includes("checkout Mercado Pago ou cobranca recorrente automatica"));
    assert.ok(packet.forbiddenData.some((item) => item.includes("token segredo")));
    assert.equal(JSON.stringify(packet.safeSummary).includes("Lead qualificado"), false);
    assert.equal(JSON.stringify(packet).includes("OPENAI_API_KEY"), false);
  });

  test("pauses first client go/no-go when an incident gate is open", () => {
    const snapshot = buildCommercialReadinessSnapshot({
      whatsappPilotReady: true,
      whatsappSendEnabled: true,
      landingPublished: true,
      supportOwnerAssigned: true,
      manualTermsReady: true,
      netlifyPublicReleaseCheckPassed: true,
      credentialRotationComplete: true,
      numberActiveConfirmed: true,
      openIncidentRequiresReview: true,
      authRuntimeReady: false,
      organizationRuntimeReady: false,
      trialRuntimeReady: false,
      billingRuntimeReady: false,
      persistenceRuntimeReady: false,
      auditRuntimeReady: false,
      legalClinicalApproved: false,
      billingAccessDecision: BLOCKED_ACCESS,
    });
    const packet = buildCommercialFirstClientGoNoGoPacket(snapshot);

    assert.equal(packet.status, "paused_until_external_or_incident_review");
    assert.equal(packet.canStartFirstClientPilot, false);
    assert.ok(packet.nextActions.some((action) => action.includes("Nao iniciar")));
    assert.equal(JSON.stringify(packet).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("pauses daily pilot ops when an incident needs review", () => {
    const packet = buildCommercialPilotDailyOpsPacket({
      assistedActivation: { canStartControlledFirstUse: true },
      supportReady: true,
      channelReady: true,
      credentialRotationComplete: true,
      numberActiveConfirmed: true,
      openIncidentRequiresReview: true,
    });

    assert.equal(packet.status, "paused_until_incident_review");
    assert.equal(packet.canRunPilotToday, false);
    assert.ok(packet.blockedToday.some((reason) => reason.includes("Incidente")));
    assert.ok(packet.nextActions.some((action) => action.includes("Nao iniciar piloto hoje")));
  });

  test("blocks pilot handoff packet while activation checklist is incomplete", () => {
    const activation = buildCommercialPilotActivationSnapshot({
      client_qualified: true,
      responsible_identified: true,
      terms_accepted: true,
    });
    const handoff = buildCommercialPilotHandoffPacket(activation);

    assert.equal(handoff.status, "blocked_until_activation_ready");
    assert.equal(handoff.canStartAssistedPilot, false);
    assert.equal(handoff.safeSummary.blockedItemCount, 6);
    assert.ok(handoff.nextActions.some((action) => action.includes("Finalizar checklist")));
    assert.ok(handoff.nextActions.some((action) => action.includes("Perfis validados")));
    assert.equal(JSON.stringify(handoff).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("builds a provider-free safe demo script for closed beta sales", () => {
    const script = buildCommercialPilotDemoScript({
      canSellClosedBeta: true,
      launchClosedBetaAllowed: true,
    });

    assert.equal(script.marker, "COMMERCIAL_PILOT_DEMO_SCRIPT_V1");
    assert.equal(script.status, "ready_for_safe_demo");
    assert.equal(script.canRunSafeDemo, true);
    assert.equal(script.safeSummary.scenarioCount, 6);
    assert.equal(script.safeSummary.blockedScenarioCount, 0);
    assert.ok(script.scenarios.some((scenario) => scenario.id === "emergency_referral"));
    assert.ok(script.forbiddenClaims.includes("prometer prescricao autonoma"));
    assert.ok(script.talkTrack.some((line) => line.includes("cenarios sinteticos")));
    assert.equal(JSON.stringify(script.safeSummary).includes("Triagem de recepcao"), false);
    assert.equal(JSON.stringify(script).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("builds a provider-free pilot qualification packet for closed beta sales", () => {
    const packet = buildCommercialPilotQualificationPacket({
      canSellClosedBeta: true,
      launchClosedBetaAllowed: true,
    });

    assert.equal(packet.marker, "COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1");
    assert.equal(packet.status, "ready_for_manual_qualification");
    assert.equal(packet.canQualifyPilot, true);
    assert.equal(packet.safeSummary.targetProfileCount, 4);
    assert.equal(packet.safeSummary.questionCount, 8);
    assert.equal(packet.safeSummary.disqualifierCount, 6);
    assert.ok(packet.targetProfiles.some((profile) => profile.includes("CRMV")));
    assert.ok(packet.disqualifiers.includes("quer liberar tutor final para falar direto com a IA"));
    assert.ok(packet.forbiddenData.some((item) => item.includes("token segredo")));
    assert.equal(JSON.stringify(packet.safeSummary).includes("CRMV"), false);
    assert.equal(JSON.stringify(packet).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(packet).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("builds a provider-free beta offer packet without deciding price or checkout", () => {
    const offer = buildCommercialBetaOfferPacket({
      canSellClosedBeta: true,
      launchClosedBetaAllowed: true,
    });

    assert.equal(offer.marker, "COMMERCIAL_BETA_OFFER_PACKET_V1");
    assert.equal(offer.status, "ready_for_manual_offer");
    assert.equal(offer.canPresentOffer, true);
    assert.equal(offer.offerName, "Beta fechado assistido");
    assert.equal(offer.pricingPolicy, "price_requires_user_approval");
    assert.equal(offer.trialDays, 7);
    assert.equal(offer.trialMessageLimit, 30);
    assert.equal(offer.assistantResponsesCountAgainstTrial, false);
    assert.equal(offer.safeSummary.termCount, 6);
    assert.ok(offer.blockedOfferClaims.includes("preco final aprovado sem decisao do usuario"));
    assert.ok(offer.blockedOfferClaims.includes("checkout ou assinatura Mercado Pago ativa"));
    assert.ok(offer.forbiddenData.includes("preco final decidido sem aprovacao"));
    assert.equal(JSON.stringify(offer.safeSummary).includes("Mercado Pago"), false);
    assert.equal(JSON.stringify(offer).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
    assert.equal(JSON.stringify(offer).includes("OPENAI_API_KEY"), false);
  });

  test("builds a provider-free beta close packet from qualification and offer readiness", () => {
    const close = buildCommercialBetaClosePacket({
      qualification: { canQualifyPilot: true },
      offer: { canPresentOffer: true },
    });

    assert.equal(close.marker, "COMMERCIAL_BETA_CLOSE_PACKET_V1");
    assert.equal(close.status, "ready_for_manual_close");
    assert.equal(close.canCloseManualBeta, true);
    assert.equal(close.sourceQualificationReady, true);
    assert.equal(close.sourceOfferReady, true);
    assert.equal(close.safeSummary.stepCount, 6);
    assert.equal(close.safeSummary.stopConditionCount, 7);
    assert.ok(close.closeSteps.some((step) => step.id === "payment_path_confirmed"));
    assert.ok(close.stopConditions.includes("cliente quer checkout ou Mercado Pago ativo agora"));
    assert.ok(close.forbiddenData.some((item) => item.includes("token segredo")));
    assert.equal(JSON.stringify(close.safeSummary).includes("Mercado Pago"), false);
    assert.equal(JSON.stringify(close).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(close).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("blocks beta close packet until qualification and offer are both ready", () => {
    const close = buildCommercialBetaClosePacket({
      qualification: { canQualifyPilot: true },
      offer: { canPresentOffer: false },
    });

    assert.equal(close.status, "blocked_until_offer_and_qualification_ready");
    assert.equal(close.canCloseManualBeta, false);
    assert.equal(close.sourceQualificationReady, true);
    assert.equal(close.sourceOfferReady, false);
    assert.ok(close.nextActions.some((action) => action.includes("Revalidar qualificacao")));
    assert.equal(JSON.stringify(close).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("builds a provider-free beta invite packet after manual close", () => {
    const activation = buildCommercialPilotActivationSnapshot();
    const handoff = buildCommercialPilotHandoffPacket(activation);
    const invite = buildCommercialBetaInvitePacket({
      close: { canCloseManualBeta: true },
      activation,
      handoff,
    });

    assert.equal(invite.marker, "COMMERCIAL_BETA_INVITE_PACKET_V1");
    assert.equal(invite.status, "ready_for_manual_invite");
    assert.equal(invite.canSendManualInvite, true);
    assert.equal(invite.sourceCloseReady, true);
    assert.equal(invite.activationStillRequired, true);
    assert.equal(invite.handoffStillRequired, true);
    assert.equal(invite.safeSummary.inviteStepCount, 6);
    assert.ok(invite.inviteSteps.some((step) => step.id === "terms_links_prepared"));
    assert.ok(invite.allowedInviteContent.some((item) => item.includes("equipe profissional")));
    assert.ok(invite.blockedInviteClaims.includes("acesso direto para tutor final"));
    assert.ok(invite.requiredBeforeFirstUse.includes("handoff de suporte pronto"));
    assert.ok(invite.forbiddenData.some((item) => item.includes("token segredo")));
    assert.equal(JSON.stringify(invite.safeSummary).includes("tutor"), false);
    assert.equal(JSON.stringify(invite).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(invite).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("blocks beta invite packet until manual close is ready", () => {
    const activation = buildCommercialPilotActivationSnapshot({
      client_qualified: true,
      responsible_identified: true,
      profiles_validated: true,
      terms_accepted: true,
      beta_plan_approved: true,
      channel_defined: true,
      first_assisted_test_passed: true,
      review_scheduled: true,
    });
    const handoff = buildCommercialPilotHandoffPacket(activation);
    const invite = buildCommercialBetaInvitePacket({
      close: { canCloseManualBeta: false },
      activation,
      handoff,
    });

    assert.equal(invite.status, "blocked_until_close_ready");
    assert.equal(invite.canSendManualInvite, false);
    assert.equal(invite.activationStillRequired, false);
    assert.equal(invite.handoffStillRequired, false);
    assert.ok(invite.nextActions.some((action) => action.includes("Nao enviar convite")));
    assert.equal(JSON.stringify(invite).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("builds a provider-free assisted activation packet only when invite activation and handoff are ready", () => {
    const activation = buildCommercialPilotActivationSnapshot({
      client_qualified: true,
      responsible_identified: true,
      profiles_validated: true,
      terms_accepted: true,
      beta_plan_approved: true,
      channel_defined: true,
      first_assisted_test_passed: true,
      review_scheduled: true,
    });
    const handoff = buildCommercialPilotHandoffPacket(activation);
    const packet = buildCommercialBetaAssistedActivationPacket({
      invite: { canSendManualInvite: true },
      activation,
      handoff,
    });

    assert.equal(packet.marker, "COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1");
    assert.equal(packet.status, "ready_for_controlled_first_use");
    assert.equal(packet.canStartControlledFirstUse, true);
    assert.equal(packet.sourceInviteReady, true);
    assert.equal(packet.sourceActivationReady, true);
    assert.equal(packet.sourceHandoffReady, true);
    assert.equal(packet.firstUseMode, "assisted_only");
    assert.equal(packet.clinicalProductionTrafficAllowed, false);
    assert.equal(packet.safeSummary.activationStepCount, 6);
    assert.ok(packet.allowedFirstUseModes.some((mode) => mode.includes("suporte interno")));
    assert.ok(packet.blockedFirstUseModes.includes("atendimento direto ao tutor final"));
    assert.ok(packet.requiredOperatorChecks.some((check) => check.includes("termos")));
    assert.ok(packet.stopSignals.includes("pedido de prescricao autonoma"));
    assert.ok(packet.forbiddenData.some((item) => item.includes("token segredo")));
    assert.equal(JSON.stringify(packet.safeSummary).includes("tutor"), false);
    assert.equal(JSON.stringify(packet).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(packet).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("blocks assisted activation packet until invite activation and handoff are all ready", () => {
    const activation = buildCommercialPilotActivationSnapshot({
      client_qualified: true,
      responsible_identified: true,
      terms_accepted: true,
    });
    const handoff = buildCommercialPilotHandoffPacket(activation);
    const packet = buildCommercialBetaAssistedActivationPacket({
      invite: { canSendManualInvite: true },
      activation,
      handoff,
    });

    assert.equal(packet.status, "blocked_until_invite_activation_handoff_ready");
    assert.equal(packet.canStartControlledFirstUse, false);
    assert.equal(packet.sourceInviteReady, true);
    assert.equal(packet.sourceActivationReady, false);
    assert.equal(packet.sourceHandoffReady, false);
    assert.ok(packet.nextActions.some((action) => action.includes("Completar checklist")));
    assert.ok(packet.nextActions.some((action) => action.includes("Preparar handoff")));
    assert.equal(JSON.stringify(packet).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("builds a provider-free beta pilot review packet after controlled first use is ready", () => {
    const activation = buildCommercialPilotActivationSnapshot({
      client_qualified: true,
      responsible_identified: true,
      profiles_validated: true,
      terms_accepted: true,
      beta_plan_approved: true,
      channel_defined: true,
      first_assisted_test_passed: true,
      review_scheduled: true,
    });
    const handoff = buildCommercialPilotHandoffPacket(activation);
    const assistedActivation = buildCommercialBetaAssistedActivationPacket({
      invite: { canSendManualInvite: true },
      activation,
      handoff,
    });
    const review = buildCommercialBetaPilotReviewPacket({ assistedActivation });

    assert.equal(review.marker, "COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1");
    assert.equal(review.status, "ready_for_manual_pilot_review");
    assert.equal(review.canReviewPilot, true);
    assert.equal(review.sourceControlledFirstUseReady, true);
    assert.equal(review.automaticConversionAllowed, false);
    assert.equal(review.publicSubscriptionStillBlocked, true);
    assert.equal(review.safeSummary.reviewStepCount, 6);
    assert.equal(review.safeSummary.successCriteriaCount, 6);
    assert.ok(review.reviewSteps.some((step) => step.id === "conversion_decision"));
    assert.ok(review.failureSignals.includes("cliente quer tutor direto"));
    assert.ok(review.blockedConversionClaims.includes("checkout Mercado Pago ativo"));
    assert.ok(review.requiredApprovalsBeforeExpansion.some((item) => item.includes("LGPD")));
    assert.ok(review.forbiddenData.some((item) => item.includes("token segredo")));
    assert.equal(JSON.stringify(review.safeSummary).includes("tutor"), false);
    assert.equal(JSON.stringify(review).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(review).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("blocks beta pilot review packet until controlled first use is ready", () => {
    const assistedActivation = buildCommercialBetaAssistedActivationPacket({
      invite: { canSendManualInvite: true },
      activation: { canActivateFirstPilot: false },
      handoff: { canStartAssistedPilot: false },
    });
    const review = buildCommercialBetaPilotReviewPacket({ assistedActivation });

    assert.equal(review.status, "blocked_until_controlled_first_use_ready");
    assert.equal(review.canReviewPilot, false);
    assert.equal(review.sourceControlledFirstUseReady, false);
    assert.equal(review.automaticConversionAllowed, false);
    assert.equal(review.publicSubscriptionStillBlocked, true);
    assert.ok(review.nextActions.some((action) => action.includes("Concluir primeiro uso")));
    assert.ok(review.nextActions.some((action) => action.includes("Nao converter")));
    assert.equal(JSON.stringify(review).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("builds a provider-free beta expansion approval packet after pilot review is ready", () => {
    const review = buildCommercialBetaPilotReviewPacket({
      assistedActivation: { canStartControlledFirstUse: true },
    });
    const approval = buildCommercialBetaExpansionApprovalPacket({ pilotReview: review });

    assert.equal(approval.marker, "COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1");
    assert.equal(approval.status, "ready_for_manual_expansion_approval");
    assert.equal(approval.canRequestExpansionApproval, true);
    assert.equal(approval.sourcePilotReviewReady, true);
    assert.equal(approval.automaticExpansionAllowed, false);
    assert.equal(approval.productionClinicalTrafficAllowed, false);
    assert.equal(approval.realProviderActivationAllowed, false);
    assert.equal(approval.publicSubscriptionSaleAllowed, false);
    assert.equal(approval.safeSummary.approvalStepCount, 8);
    assert.equal(approval.safeSummary.blockedOutcomeCount, 7);
    assert.ok(approval.approvalSteps.some((step) => step.id === "clinical_legal_approval"));
    assert.ok(approval.allowedApprovalOutcomes.includes("pedir aprovacao do usuario para provider sandbox"));
    assert.ok(approval.blockedApprovalOutcomes.includes("liberar tutor final para falar direto com a IA"));
    assert.ok(approval.stopConditions.some((condition) => condition.includes("Meta WhatsApp")));
    assert.ok(approval.forbiddenData.some((item) => item.includes("token segredo")));
    assert.equal(JSON.stringify(approval.safeSummary).includes("tutor"), false);
    assert.equal(JSON.stringify(approval).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(approval).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("blocks beta expansion approval packet until pilot review is ready", () => {
    const approval = buildCommercialBetaExpansionApprovalPacket({
      pilotReview: { canReviewPilot: false },
    });

    assert.equal(approval.status, "blocked_until_pilot_review_ready");
    assert.equal(approval.canRequestExpansionApproval, false);
    assert.equal(approval.sourcePilotReviewReady, false);
    assert.equal(approval.automaticExpansionAllowed, false);
    assert.equal(approval.productionClinicalTrafficAllowed, false);
    assert.equal(approval.realProviderActivationAllowed, false);
    assert.equal(approval.publicSubscriptionSaleAllowed, false);
    assert.ok(approval.nextActions.some((action) => action.includes("Concluir revisao")));
    assert.ok(approval.nextActions.some((action) => action.includes("Nao ampliar")));
    assert.equal(JSON.stringify(approval).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("blocks beta offer packet until closed beta go/no-go is ready", () => {
    const offer = buildCommercialBetaOfferPacket({
      canSellClosedBeta: true,
      launchClosedBetaAllowed: false,
    });

    assert.equal(offer.status, "blocked_until_closed_beta_ready");
    assert.equal(offer.canPresentOffer, false);
    assert.ok(offer.nextActions.some((action) => action.includes("Revalidar go/no-go")));
    assert.equal(JSON.stringify(offer).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });

  test("blocks pilot qualification packet until closed beta is allowed", () => {
    const packet = buildCommercialPilotQualificationPacket({
      canSellClosedBeta: true,
      launchClosedBetaAllowed: false,
    });

    assert.equal(packet.status, "blocked_until_closed_beta_ready");
    assert.equal(packet.canQualifyPilot, false);
    assert.ok(packet.nextActions.some((action) => action.includes("Revalidar go/no-go")));
    assert.equal(JSON.stringify(packet).includes("MERCADO_PAGO_ACCESS_TOKEN"), false);
  });

  test("blocks safe demo script until closed beta go/no-go is ready", () => {
    const script = buildCommercialPilotDemoScript({
      canSellClosedBeta: true,
      launchClosedBetaAllowed: false,
    });

    assert.equal(script.status, "blocked_until_closed_beta_ready");
    assert.equal(script.canRunSafeDemo, false);
    assert.equal(script.safeSummary.blockedScenarioCount, 6);
    assert.ok(script.nextActions.some((action) => action.includes("Revalidar go/no-go")));
    assert.equal(JSON.stringify(script).includes("OPENAI_API_KEY"), false);
  });

  test("builds scientific evidence sales packet from the provider-free RAG source registry", () => {
    const packet = buildCommercialScientificEvidenceSalesPacket();

    assert.equal(packet.marker, "COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1");
    assert.equal(packet.status, "ready_to_explain_provider_free_basis");
    assert.equal(packet.canDescribeScientificBasis, true);
    assert.equal(packet.productionRagLive, false);
    assert.equal(packet.safeSummary.sourceFamilyCount, 7);
    assert.equal(packet.safeSummary.citationRequiredCount, 6);
    assert.ok(packet.sourceFamilies.some((source) => source.label === "PubMed/MEDLINE"));
    assert.ok(packet.sourceFamilies.some((source) => source.label === "Peer-Reviewed Veterinary Journals"));
    assert.ok(packet.forbiddenClaims.includes("RAG cientifico em producao"));
    assert.equal(JSON.stringify(packet.safeSummary).includes("PubMed"), false);
    assert.equal(JSON.stringify(packet).includes("OPENAI_API_KEY"), false);
    assert.equal(JSON.stringify(packet).includes("WHATSAPP_ACCESS_TOKEN"), false);
  });
});
