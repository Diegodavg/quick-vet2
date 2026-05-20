import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { AuditSafeMetadata } from "../../src/modules/audit/index.js";
import { createAuditCorrelationId } from "../../src/modules/audit/index.js";
import type {
  AdminActorContext,
  AdminSupportAccessGrant,
  AdminSupportAccessJustification,
} from "../../src/modules/admin/index.js";
import {
  ADMIN_PROVIDER_FREE_EXPORT_RUNTIME,
  PROVIDER_FREE_ADMIN_BOUNDARY,
  buildAdminAuditEventCandidate,
  buildAdminAuditExportContract,
  buildAdminClinicalAuthorityBoundary,
  buildAdminCrossTenantBlock,
  buildAdminDashboardSnapshot,
  createAdminAuditSafeMetadata,
  evaluateAdminActionPolicy,
  evaluateSupportAccessJustification,
  getAdminPermissionsForRole,
} from "../../src/modules/admin/index.js";
import type {
  ISODateTimeString,
  OrganizationId,
  UserId,
} from "../../src/modules/core/types.js";

const ORG_A = "org_admin_audit_fixture_a" as OrganizationId;
const ORG_B = "org_admin_audit_fixture_b" as OrganizationId;
const ADMIN_USER = "user_admin_audit_fixture_admin" as UserId;
const SUPPORT_USER = "user_admin_audit_fixture_support" as UserId;
const APPROVER_USER = "user_admin_audit_fixture_approver" as UserId;
const NOW = "2026-05-20T15:00:00.000Z" as ISODateTimeString;
const FUTURE = "2026-05-20T16:00:00.000Z" as ISODateTimeString;
const PAST = "2026-05-20T14:00:00.000Z" as ISODateTimeString;
const CORRELATION_ID = createAuditCorrelationId("admin-audit-correlation-fixture-001");

const UNSAFE_VALUES = {
  rawClinical: "synthetic raw clinical narrative fixture",
  payload: "synthetic provider payload fixture",
  prompt: "synthetic prompt fixture",
  payment: "synthetic payment fixture",
  secret: "synthetic secret fixture",
  phone: "synthetic phone fixture",
  email: "synthetic email fixture",
} as const;

const UNSAFE_METADATA = {
  reasonCode: "synthetic_reason",
  targetFamily: "admin_dashboard",
  quantity: 2,
  clinicalContent: UNSAFE_VALUES.rawClinical,
  messagePayload: UNSAFE_VALUES.payload,
  modelPrompt: UNSAFE_VALUES.prompt,
  paymentPayload: UNSAFE_VALUES.payment,
  secretToken: UNSAFE_VALUES.secret,
  phoneNumber: UNSAFE_VALUES.phone,
  tutorEmail: UNSAFE_VALUES.email,
  nestedPayload: { unsafe: true },
} as const;

describe("admin audit provider-free policy", () => {
  test("keeps admin boundary provider-free and dashboard snapshots tenant-scoped", () => {
    assert.deepEqual(PROVIDER_FREE_ADMIN_BOUNDARY, {
      databaseRequired: false,
      prismaClientRequired: false,
      authProviderRequired: false,
      externalApiRequired: false,
      realDataRequired: false,
      deterministicOnly: true,
    });

    const dashboardPolicy = evaluateAdminActionPolicy({
      actor: tenantAdminActor(),
      action: "dashboard.view",
      targetOrganizationId: ORG_A,
      now: NOW,
      correlationId: CORRELATION_ID,
    });

    assert.equal(dashboardPolicy.allowed, true);
    assert.equal(dashboardPolicy.organizationId, ORG_A);
    assert.equal(dashboardPolicy.permission, "admin.dashboard.read");

    const snapshot = buildAdminDashboardSnapshot({
      organizationId: ORG_A,
      generatedAt: NOW,
      counts: {
        totalMembers: 4,
        activeMembers: 3,
        billingAlerts: -5,
      },
      metadata: UNSAFE_METADATA,
    });

    assert.equal(snapshot.tenantScoped, true);
    assert.equal(snapshot.dataScope, "single_tenant");
    assert.equal(snapshot.organizationId, ORG_A);
    assert.equal(snapshot.rawClinicalContentIncluded, false);
    assert.equal(snapshot.crossTenantDataIncluded, false);
    assert.equal(snapshot.providerBacked, false);
    assert.equal(snapshot.counts.totalMembers, 4);
    assert.equal(snapshot.counts.billingAlerts, 0);
    assertSafeMetadata(snapshot.auditSafeMetadata);
    assert.equal(snapshot.metadataRedacted.surface, "admin_dashboard");
    assert.equal(snapshot.metadataRedacted.outcome, "dashboard_snapshot");
    assert.equal(snapshot.metadataRedacted.tenantScoped, true);
    assert.equal(snapshot.metadataRedacted.rawClinicalContentIncluded, false);
    assert.equal(snapshot.metadataRedacted.providerBacked, false);
    assertGovernanceMetadata(snapshot.metadataRedacted);
  });

  test("blocks cross-tenant admin attempts without confirming foreign tenant existence", () => {
    const decision = evaluateAdminActionPolicy({
      actor: tenantAdminActor({ activeOrganizationId: ORG_A }),
      action: "audit.events.search",
      targetOrganizationId: ORG_B,
      now: NOW,
      correlationId: CORRELATION_ID,
    });

    assert.equal(decision.allowed, false);
    assert.equal(decision.reason, "cross_tenant_blocked");
    assert.equal(decision.organizationId, ORG_A);
    assert.equal(JSON.stringify(decision.auditSafeMetadata).includes(ORG_B), false);
    assert.equal(JSON.stringify(decision.metadataRedacted).includes(ORG_B), false);
    assert.equal(decision.metadataRedacted.surface, "audit_read");
    assert.equal(decision.metadataRedacted.outcome, "denied");
    assert.equal(decision.metadataRedacted.reasonCode, "cross_tenant_blocked");
    assertSafeMetadata(decision.auditSafeMetadata);
    assertGovernanceMetadata(decision.metadataRedacted);

    const block = buildAdminCrossTenantBlock({
      actorOrganizationId: ORG_A,
      targetFamily: "audit",
    });

    assert.equal(block.allowed, false);
    assert.equal(block.userFacingMessage, "Access denied.");
    assert.equal(block.targetExistsDisclosed, false);
    assert.equal(block.targetIdentifiersReturned, false);
    assert.equal(block.foreignTenantMetadataReturned, false);
    assert.equal(JSON.stringify(block).includes(ORG_B), false);
    assertSafeMetadata(block.auditSafeMetadata);
    assert.equal(block.metadataRedacted.targetExistsDisclosed, false);
    assert.equal(block.metadataRedacted.foreignTenantMetadataReturned, false);
    assertGovernanceMetadata(block.metadataRedacted);
  });

  test("keeps operational admin role separate from clinical authority", () => {
    const adminPermissions = getAdminPermissionsForRole("admin");

    assert.ok(adminPermissions.includes("admin.dashboard.read"));
    assert.ok(adminPermissions.includes("admin.members.update_role"));
    assert.equal(adminPermissions.some((permission) => permission.includes("clinical")), false);

    const boundary = buildAdminClinicalAuthorityBoundary({
      organizationRole: "admin",
      requestedCapability: "medication_support",
    });

    assert.equal(boundary.organizationRole, "admin");
    assert.equal(boundary.organizationRoleGrantsClinicalAuthority, false);
    assert.equal(boundary.clinicalAuthorityGranted, false);
    assert.equal(boundary.autonomousPrescriptionAllowed, false);
    assert.equal(boundary.definitiveDiagnosisAllowed, false);
    assertSafeMetadata(boundary.auditSafeMetadata);
    assert.equal(boundary.metadataRedacted.surface, "clinical_authority");
    assert.equal(boundary.metadataRedacted.reasonCode, "organization_role_not_clinical_authority");
    assert.equal(boundary.metadataRedacted.clinicalContentIncluded, false);
    assertGovernanceMetadata(boundary.metadataRedacted);
  });

  test("requires internal support role, justification, and time scope for support access", () => {
    const nonSupportDecision = evaluateAdminActionPolicy({
      actor: systemAdminActor(["admin.support.tenant_data_view"]),
      action: "support.tenant_data.view",
      targetOrganizationId: ORG_A,
      now: NOW,
      supportJustification: validJustification(),
      correlationId: CORRELATION_ID,
    });

    assert.equal(nonSupportDecision.allowed, false);
    assert.equal(nonSupportDecision.reason, "support_role_required");

    const missingJustificationDecision = evaluateAdminActionPolicy({
      actor: internalSupportActor({
        permissions: ["admin.support.access_open"],
        supportAccess: undefined,
      }),
      action: "support.access.open",
      targetOrganizationId: ORG_A,
      now: NOW,
      correlationId: CORRELATION_ID,
    });

    assert.equal(missingJustificationDecision.allowed, false);
    assert.equal(missingJustificationDecision.reason, "support_justification_required");

    const missingTimeScope = evaluateSupportAccessJustification({
      justification: {
        ...validJustification(),
        expiresAt: undefined,
      } as unknown as AdminSupportAccessJustification,
      now: NOW,
      requireTicketOrApprover: true,
      organizationId: ORG_A,
    });

    assert.equal(missingTimeScope.allowed, false);
    assert.equal(missingTimeScope.reason, "missing_time_scope");
    assertSafeMetadata(missingTimeScope.auditSafeMetadata);
    assertHashValue(
      missingTimeScope.auditSafeMetadata.supportTicketIdHash,
      "qvhash_v1_support_ticket_",
    );
    assert.equal(missingTimeScope.metadataRedacted.surface, "support_access");
    assert.equal(missingTimeScope.metadataRedacted.reasonCode, "support_time_scope_required");
    assert.equal(missingTimeScope.metadataRedacted.supportTicketIdPresent, true);
    assertHashValue(
      missingTimeScope.metadataRedacted.supportTicketIdHash,
      "qvhash_v1_support_ticket_",
    );
    assertGovernanceMetadata(missingTimeScope.metadataRedacted);

    const missingGrantTimeScope = evaluateAdminActionPolicy({
      actor: internalSupportActor({
        supportAccess: {
          ...validSupportAccess(),
          expiresAt: undefined,
        } as unknown as AdminSupportAccessGrant,
      }),
      action: "support.tenant_data.view",
      targetOrganizationId: ORG_A,
      now: NOW,
      supportJustification: validJustification(),
      correlationId: CORRELATION_ID,
    });

    assert.equal(missingGrantTimeScope.allowed, false);
    assert.equal(missingGrantTimeScope.reason, "support_time_scope_required");

    const expiredGrant = evaluateAdminActionPolicy({
      actor: internalSupportActor({
        supportAccess: validSupportAccess({ expiresAt: PAST }),
      }),
      action: "support.tenant_data.view",
      targetOrganizationId: ORG_A,
      now: NOW,
      supportJustification: validJustification(),
      correlationId: CORRELATION_ID,
    });

    assert.equal(expiredGrant.allowed, false);
    assert.equal(expiredGrant.reason, "support_access_expired");

    const allowedGrant = evaluateAdminActionPolicy({
      actor: internalSupportActor(),
      action: "support.tenant_data.view",
      targetOrganizationId: ORG_A,
      now: NOW,
      correlationId: CORRELATION_ID,
    });

    assert.equal(allowedGrant.allowed, true);
    assert.equal(allowedGrant.permission, "admin.support.tenant_data_view");
    assertSafeMetadata(allowedGrant.auditSafeMetadata);
    assert.equal(allowedGrant.auditSafeMetadata.supportTicketIdPresent, true);
    assertHashValue(
      allowedGrant.auditSafeMetadata.supportTicketIdHash,
      "qvhash_v1_support_ticket_",
    );
    assert.equal(allowedGrant.metadataRedacted.surface, "support_access");
    assert.equal(allowedGrant.metadataRedacted.supportTicketIdPresent, true);
    assertHashValue(
      allowedGrant.metadataRedacted.supportTicketIdHash,
      "qvhash_v1_support_ticket_",
    );
    assert.equal(allowedGrant.metadataRedacted.rawClinicalContentIncluded, false);
    assert.equal(JSON.stringify(allowedGrant.auditSafeMetadata).includes("ticket-admin-audit-fixture-001"), false);
    assert.equal(JSON.stringify(allowedGrant.metadataRedacted).includes("ticket-admin-audit-fixture-001"), false);
    assertGovernanceMetadata(allowedGrant.metadataRedacted);
  });

  test("keeps unsafe support ticket text presence-only without durable hash", () => {
    const unsafeTicket = "animal com dor intensa e vomito persistente";
    const decision = evaluateSupportAccessJustification({
      justification: validJustification({
        ticketId: unsafeTicket,
      }),
      now: NOW,
      requireTicketOrApprover: true,
      organizationId: ORG_A,
    });

    assert.equal(decision.allowed, true);
    assert.equal(decision.auditSafeMetadata.supportTicketIdPresent, true);
    assert.equal(decision.auditSafeMetadata.supportTicketIdHash, undefined);
    assert.equal(decision.metadataRedacted.supportTicketIdPresent, true);
    assert.equal(decision.metadataRedacted.supportTicketIdHash, undefined);
    assert.equal(JSON.stringify(decision.auditSafeMetadata).includes(unsafeTicket), false);
    assert.equal(JSON.stringify(decision.metadataRedacted).includes(unsafeTicket), false);
    assertSafeMetadata(decision.auditSafeMetadata);
    assertGovernanceMetadata(decision.metadataRedacted);
  });

  test("keeps future audit export redacted and blocks storage url queue and provider runtime", () => {
    const contract = buildAdminAuditExportContract({
      organizationId: ORG_A,
      requestedByUserId: ADMIN_USER,
      requestedAt: NOW,
      action: "audit.events.export_request",
      format: "jsonl",
      correlationId: CORRELATION_ID,
      metadata: UNSAFE_METADATA,
    });

    assert.equal(contract.status, "future_gated_redacted_contract");
    assert.equal(contract.redactedByDefault, true);
    assert.equal(contract.tenantScoped, true);
    assert.equal(contract.providerBacked, false);
    assert.deepEqual(contract.runtime, ADMIN_PROVIDER_FREE_EXPORT_RUNTIME);
    assert.equal(contract.runtime.storageProviderConfigured, false);
    assert.equal(contract.runtime.storageObjectCreated, false);
    assert.equal(contract.runtime.signedUrlCreated, false);
    assert.equal(contract.runtime.urlReturned, false);
    assert.equal(contract.runtime.queueJobCreated, false);
    assert.equal(contract.runtime.providerCallPerformed, false);
    assert.equal(contract.runtime.exportFileCreated, false);
    assert.equal("storageUrl" in contract, false);
    assert.equal("signedUrl" in contract, false);
    assertSafeMetadata(contract.auditSafeMetadata);
    assert.equal(contract.auditSafeMetadata.supportTicketIdPresent, undefined);
    assert.equal(contract.metadataRedacted.surface, "future_export_manifest");
    assert.equal(contract.metadataRedacted.redactedByDefault, true);
    assert.equal(contract.metadataRedacted.storageObjectCreated, false);
    assert.equal(contract.metadataRedacted.signedUrlCreated, false);
    assert.equal(contract.metadataRedacted.queueJobCreated, false);
    assert.equal(contract.metadataRedacted.providerCallPerformed, false);
    assert.equal(contract.metadataRedacted.urlIncluded, false);
    assertGovernanceMetadata(contract.metadataRedacted);
  });

  test("builds audit events from minimized metadata only", () => {
    const policy = evaluateAdminActionPolicy({
      actor: tenantOwnerActor(),
      action: "audit.events.search",
      targetOrganizationId: ORG_A,
      now: NOW,
      correlationId: CORRELATION_ID,
    });

    assert.equal(policy.allowed, true);

    const candidate = buildAdminAuditEventCandidate({
      policy,
      occurredAt: NOW,
      correlationId: CORRELATION_ID,
      metadata: UNSAFE_METADATA,
    });

    assert.equal(candidate.adminAction, "audit.events.search");
    assert.equal(candidate.auditDecision.allowed, true);
    assert.equal(candidate.auditDecision.event?.action, "admin.tenant_data_viewed");
    assert.deepEqual(candidate.auditDecision.event?.scope, {
      kind: "tenant",
      organizationId: ORG_A,
      source: "session",
    });
    assertSafeMetadata(candidate.auditDecision.event?.metadataRedacted ?? {});
  });

  test("exposes a reusable admin safe metadata helper", () => {
    const metadata = createAdminAuditSafeMetadata(UNSAFE_METADATA);

    assert.deepEqual(metadata, {
      reasonCode: "synthetic_reason",
      targetFamily: "admin_dashboard",
      quantity: 2,
    });
    assertSafeMetadata(metadata);
  });
});

function tenantAdminActor(overrides: Partial<AdminActorContext> = {}): AdminActorContext {
  return {
    userId: ADMIN_USER,
    kind: "tenant_member",
    activeOrganizationId: ORG_A,
    memberships: [
      {
        organizationId: ORG_A,
        userId: ADMIN_USER,
        role: "admin",
        status: "active",
      },
    ],
    ...overrides,
  };
}

function tenantOwnerActor(): AdminActorContext {
  return {
    ...tenantAdminActor(),
    memberships: [
      {
        organizationId: ORG_A,
        userId: ADMIN_USER,
        role: "owner",
        status: "active",
      },
    ],
  };
}

function systemAdminActor(permissions: AdminActorContext["permissions"]): AdminActorContext {
  return {
    userId: SUPPORT_USER,
    kind: "system_admin",
    memberships: [],
    permissions,
  };
}

function internalSupportActor(
  overrides: Partial<AdminActorContext> = {},
): AdminActorContext {
  return {
    userId: SUPPORT_USER,
    kind: "internal_support",
    memberships: [],
    permissions: ["admin.support.tenant_data_view", "admin.support.access_open"],
    supportAccess: validSupportAccess(),
    ...overrides,
  };
}

function validSupportAccess(
  overrides: Partial<AdminSupportAccessGrant> = {},
): AdminSupportAccessGrant {
  return {
    organizationId: ORG_A,
    status: "open",
    openedAt: NOW,
    expiresAt: FUTURE,
    justification: validJustification(),
    ...overrides,
  };
}

function validJustification(
  overrides: Partial<AdminSupportAccessJustification> = {},
): AdminSupportAccessJustification {
  return {
    reasonCode: "incident_response",
    ticketId: "ticket-admin-audit-fixture-001",
    requestedByUserId: SUPPORT_USER,
    approvedByUserId: APPROVER_USER,
    correlationId: CORRELATION_ID,
    expiresAt: FUTURE,
    includesRawClinicalContent: false,
    ...overrides,
  };
}

function assertSafeMetadata(metadata: AuditSafeMetadata): void {
  const serialized = JSON.stringify(metadata);

  for (const value of Object.values(UNSAFE_VALUES)) {
    assert.equal(serialized.includes(value), false, `unsafe fixture value leaked: ${value}`);
  }

  for (const key of Object.keys(metadata)) {
    assert.equal(
      /clinical|payload|prompt|payment|secret|phone|email/i.test(key) || key === "supportTicketId",
      false,
      `unsafe metadata key leaked: ${key}`,
    );
  }
}

function assertGovernanceMetadata(metadata: Readonly<Record<string, unknown>>): void {
  const serialized = JSON.stringify(metadata);

  for (const value of Object.values(UNSAFE_VALUES)) {
    assert.equal(serialized.includes(value), false, `unsafe fixture value leaked: ${value}`);
  }

  assert.equal(serialized.includes("ticket-admin-audit-fixture-001"), false);
  assert.equal("supportTicketId" in metadata, false);

  for (const key of [
    "clinicalNarrative",
    "rawPayload",
    "providerPayload",
    "modelPrompt",
    "paymentPayload",
    "secretToken",
    "phoneNumber",
    "tutorEmail",
  ]) {
    assert.equal(key in metadata, false, `unsafe governance metadata key leaked: ${key}`);
  }
}

function assertHashValue(value: unknown, prefix: string): void {
  if (typeof value !== "string") {
    assert.fail(`Expected hash value with prefix ${prefix}.`);
  }

  assert.match(value, new RegExp(`^${prefix}`));
}
