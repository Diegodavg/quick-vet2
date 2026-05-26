import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  decideOfficialWhatsAppCommercialGate,
  decideOfficialWhatsAppPilotContactAccess,
  resolveWhatsAppContact,
  WHATSAPP_CONTACT_RESOLUTION_VERSION,
} from "../../src/modules/whatsapp/index.js";
import type { BillingClinicalAccessDecision } from "../../src/modules/billing/index.js";
import type { OrganizationId, UserId } from "../../src/modules/core/types.js";
import type { WhatsAppContactCandidate } from "../../src/modules/whatsapp/index.js";

const ORG_ID = "org_whatsapp_contact_resolution" as OrganizationId;
const OTHER_ORG_ID = "org_whatsapp_contact_resolution_other" as OrganizationId;
const USER_ID = "user_whatsapp_contact_resolution" as UserId;
const OTHER_USER_ID = "user_whatsapp_contact_resolution_other" as UserId;
const PHONE = "+55 (44) 99909-1148";

describe("WhatsApp contact resolution", () => {
  test("resolves an approved veterinarian contact to tenant and clinical access context", () => {
    const decision = resolveWhatsAppContact({
      contactPhone: PHONE,
      candidates: [
        candidate({
          contactKind: "professional_user",
          membershipRole: "clinician",
          clinicalProfile: {
            type: "veterinarian",
            validationStatus: "approved",
            accessMode: "professional",
          },
        }),
      ],
    });

    assert.equal(decision.version, WHATSAPP_CONTACT_RESOLUTION_VERSION);
    assert.equal(decision.status, "resolved_authorized_contact");
    assert.equal(decision.resolved, true);
    assert.equal(decision.authorizedForWhatsApp, true);
    assert.equal(decision.organizationId, ORG_ID);
    assert.equal(decision.userId, USER_ID);
    assert.equal(decision.clinicalAccessContext?.membershipRole, "clinician");
    assert.equal(decision.clinicalAccessContext?.clinicalProfile?.accessMode, "professional");
    assert.equal(decision.safeSummary.rawContactLogged, false);
    assert.equal(decision.safeSummary.rawCandidateLogged, false);
    assert.equal(JSON.stringify(decision).includes("99909"), false);
  });

  test("keeps pending profiles tenant-resolved but clinically limited", () => {
    const decision = resolveWhatsAppContact({
      contactPhone: PHONE,
      candidates: [
        candidate({
          contactKind: "clinic_team_member",
          membershipRole: "attendant",
          clinicalProfile: {
            type: "attendant",
            validationStatus: "pending",
            accessMode: "operational_triage",
          },
        }),
      ],
    });

    assert.equal(decision.status, "resolved_profile_pending");
    assert.equal(decision.resolved, true);
    assert.equal(decision.authorizedForWhatsApp, true);
    assert.equal(decision.safeSummary.profileValidationStatus, "pending");
    assert.ok(
      decision.requiredActions.some((action) => action.includes("Complete CRMV")),
    );
  });

  test("blocks tutor direct contacts before clinical AI", () => {
    const decision = resolveWhatsAppContact({
      contactPhone: PHONE,
      candidates: [
        candidate({
          contactKind: "tutor",
          membershipRole: "viewer",
          clinicalProfile: undefined,
        }),
      ],
    });

    assert.equal(decision.status, "blocked_tutor_direct");
    assert.equal(decision.resolved, true);
    assert.equal(decision.authorizedForWhatsApp, false);
    assert.match(decision.limitations.join(" "), /not direct tutor self-service/);
    assert.equal(JSON.stringify(decision).includes("99909"), false);
  });

  test("fails closed for inactive organization membership and ambiguous tenant matches", () => {
    const inactiveOrganization = resolveWhatsAppContact({
      contactPhone: PHONE,
      candidates: [
        candidate({
          organizationStatus: "suspended",
        }),
      ],
    });
    const inactiveMembership = resolveWhatsAppContact({
      contactPhone: PHONE,
      candidates: [
        candidate({
          membershipStatus: "suspended",
        }),
      ],
    });
    const ambiguous = resolveWhatsAppContact({
      contactPhone: PHONE,
      candidates: [
        candidate({ organizationId: ORG_ID, userId: USER_ID }),
        candidate({ organizationId: OTHER_ORG_ID, userId: OTHER_USER_ID }),
      ],
    });

    assert.equal(inactiveOrganization.status, "blocked_organization_inactive");
    assert.equal(inactiveOrganization.authorizedForWhatsApp, false);
    assert.equal(inactiveMembership.status, "blocked_membership_inactive");
    assert.equal(inactiveMembership.authorizedForWhatsApp, false);
    assert.equal(ambiguous.status, "blocked_ambiguous_contact");
    assert.equal(ambiguous.authorizedForWhatsApp, false);
    assert.equal(ambiguous.safeSummary.matchedCandidateCount, 2);
    assert.equal(JSON.stringify(ambiguous).includes("99909"), false);
  });

  test("lets contact resolution replace the pilot allow-list in the commercial gate", () => {
    const resolution = resolveWhatsAppContact({
      contactPhone: PHONE,
      candidates: [
        candidate({
          contactKind: "professional_user",
          clinicalProfile: {
            type: "veterinarian",
            validationStatus: "approved",
            accessMode: "professional",
          },
        }),
      ],
    });
    const gate = decideOfficialWhatsAppCommercialGate({
      replyable: true,
      pilotContactAccess: decideOfficialWhatsAppPilotContactAccess({
        contactPhone: PHONE,
        allowedContacts: "5511000000000",
      }),
      contactResolution: resolution,
      billingAccess: activeBilling(),
      requiresImmediateReferral: false,
    });

    assert.equal(gate.outcome, "allow_subscription_or_trial");
    assert.equal(gate.canRunFullClinicalAi, true);
    assert.equal(gate.safeSummary.pilotContactAllowed, false);
    assert.equal(gate.safeSummary.contactResolutionPresent, true);
    assert.equal(gate.safeSummary.contactResolutionStatus, "resolved_authorized_contact");
    assert.equal(gate.safeSummary.contactAuthorized, true);
    assert.equal(JSON.stringify(gate).includes("99909"), false);
  });
});

function candidate(
  overrides: Partial<WhatsAppContactCandidate> = {},
): WhatsAppContactCandidate {
  return {
    contactId: "contact_synthetic",
    phoneNumber: PHONE,
    organizationId: ORG_ID,
    userId: USER_ID,
    contactKind: "clinic_team_member",
    organizationStatus: "active",
    membershipRole: "attendant",
    membershipStatus: "active",
    clinicalProfile: {
      type: "attendant",
      validationStatus: "approved",
      accessMode: "operational_triage",
    },
    ...overrides,
  };
}

function activeBilling(): BillingClinicalAccessDecision {
  return {
    allowed: true,
    reason: "subscription_active",
    subscriptionStatus: "active",
    trialStatus: "converted",
    preserveHistory: true,
    allowBillingAccess: true,
    canViewHistory: true,
    canManageBilling: true,
    blockClinicalInteractions: false,
    requiredActions: [],
    limitations: [],
    auditSafeMetadata: {},
  };
}
