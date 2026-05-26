import type { ISODateTimeString, OrganizationId, UserId } from "../core/types.js";
import type { Membership, Organization } from "../organizations/types.js";
import type { ClinicalProfile, UserProfile } from "../users/types.js";
import type { AuthSession, AuthenticatedIdentity } from "./types.js";

export const DEV_AUTH_FIXTURE_NOW = "2026-01-01T12:00:00.000Z" as ISODateTimeString;
export const DEV_AUTH_FIXTURE_EXPIRES_AT = "2099-01-01T00:00:00.000Z" as ISODateTimeString;
export const DEV_AUTH_EXPIRED_AT = "2020-01-01T00:00:00.000Z" as ISODateTimeString;

export const DEFAULT_DEV_SESSION_ID = "dev-session-owner-vet";

export const DEV_AUTH_ORGANIZATION_IDS = {
  clinic: "org-dev-clinic" as OrganizationId,
  hospital: "org-dev-hospital" as OrganizationId,
} as const;

export const DEV_AUTH_USER_IDS = {
  veterinarian: "user-dev-veterinarian" as UserId,
  student: "user-dev-student" as UserId,
  attendant: "user-dev-attendant" as UserId,
  noOrganization: "user-dev-no-organization" as UserId,
} as const;

export const DEV_AUTH_SESSION_IDS = {
  ownerVet: DEFAULT_DEV_SESSION_ID,
  studentPending: "dev-session-student-pending",
  attendant: "dev-session-attendant",
  noOrganization: "dev-session-no-organization",
  expired: "dev-session-expired",
  anonymous: "dev-session-anonymous",
} as const;

export const DEV_AUTH_ORGANIZATIONS: readonly Organization[] = [
  {
    id: DEV_AUTH_ORGANIZATION_IDS.clinic,
    name: "QuickVet Pro Demo Clinic",
    kind: "veterinary_clinic",
    status: "active",
    createdAt: DEV_AUTH_FIXTURE_NOW,
    updatedAt: DEV_AUTH_FIXTURE_NOW,
    ownerUserId: DEV_AUTH_USER_IDS.veterinarian,
  },
  {
    id: DEV_AUTH_ORGANIZATION_IDS.hospital,
    name: "QuickVet Pro Demo Hospital",
    kind: "veterinary_hospital",
    status: "active",
    createdAt: DEV_AUTH_FIXTURE_NOW,
    updatedAt: DEV_AUTH_FIXTURE_NOW,
    ownerUserId: DEV_AUTH_USER_IDS.veterinarian,
  },
];

export const DEV_AUTH_USER_PROFILES: readonly UserProfile[] = [
  {
    userId: DEV_AUTH_USER_IDS.veterinarian,
    displayName: "Dev Veterinarian",
    email: "vet@example.test",
    timezone: "America/Sao_Paulo",
    locale: "pt-BR",
  },
  {
    userId: DEV_AUTH_USER_IDS.student,
    displayName: "Dev Student",
    email: "student@example.test",
    timezone: "America/Sao_Paulo",
    locale: "pt-BR",
  },
  {
    userId: DEV_AUTH_USER_IDS.attendant,
    displayName: "Dev Attendant",
    email: "attendant@example.test",
    timezone: "America/Sao_Paulo",
    locale: "pt-BR",
  },
  {
    userId: DEV_AUTH_USER_IDS.noOrganization,
    displayName: "Dev No Organization",
    email: "no-org@example.test",
    timezone: "America/Sao_Paulo",
    locale: "pt-BR",
  },
];

export const DEV_AUTH_IDENTITIES = {
  veterinarian: {
    userId: DEV_AUTH_USER_IDS.veterinarian,
    provider: "local_dev",
    providerSubject: "local-dev-veterinarian",
    email: "vet@example.test",
    emailVerified: true,
    displayName: "Dev Veterinarian",
  },
  student: {
    userId: DEV_AUTH_USER_IDS.student,
    provider: "local_dev",
    providerSubject: "local-dev-student",
    email: "student@example.test",
    emailVerified: true,
    displayName: "Dev Student",
  },
  attendant: {
    userId: DEV_AUTH_USER_IDS.attendant,
    provider: "local_dev",
    providerSubject: "local-dev-attendant",
    email: "attendant@example.test",
    emailVerified: true,
    displayName: "Dev Attendant",
  },
  noOrganization: {
    userId: DEV_AUTH_USER_IDS.noOrganization,
    provider: "local_dev",
    providerSubject: "local-dev-no-organization",
    email: "no-org@example.test",
    emailVerified: true,
    displayName: "Dev No Organization",
  },
} as const satisfies Record<string, AuthenticatedIdentity>;

export const DEV_AUTH_CLINICAL_PROFILES = {
  veterinarianApproved: {
    userId: DEV_AUTH_USER_IDS.veterinarian,
    type: "veterinarian",
    validationStatus: "approved",
    accessMode: "professional",
    crmv: {
      number: "12345",
      state: "SP",
    },
    submittedAt: DEV_AUTH_FIXTURE_NOW,
    reviewedAt: DEV_AUTH_FIXTURE_NOW,
  },
  studentPending: {
    userId: DEV_AUTH_USER_IDS.student,
    type: "student",
    validationStatus: "pending",
    accessMode: "educational",
    student: {
      registrationId: "RA-DEV-001",
      institutionName: "QuickVet Pro Demo University",
    },
    submittedAt: DEV_AUTH_FIXTURE_NOW,
  },
  attendantApproved: {
    userId: DEV_AUTH_USER_IDS.attendant,
    type: "attendant",
    validationStatus: "approved",
    accessMode: "operational_triage",
    attendantLink: {
      organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
      declaredRole: "attendant",
    },
    submittedAt: DEV_AUTH_FIXTURE_NOW,
    reviewedAt: DEV_AUTH_FIXTURE_NOW,
  },
} as const satisfies Record<string, ClinicalProfile>;

export const DEV_AUTH_MEMBERSHIPS = {
  clinicOwner: {
    id: "membership-dev-clinic-owner",
    organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
    userId: DEV_AUTH_USER_IDS.veterinarian,
    role: "owner",
    status: "active",
    createdAt: DEV_AUTH_FIXTURE_NOW,
  },
  hospitalClinician: {
    id: "membership-dev-hospital-clinician",
    organizationId: DEV_AUTH_ORGANIZATION_IDS.hospital,
    userId: DEV_AUTH_USER_IDS.veterinarian,
    role: "clinician",
    status: "active",
    createdAt: DEV_AUTH_FIXTURE_NOW,
  },
  clinicStudent: {
    id: "membership-dev-clinic-student",
    organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
    userId: DEV_AUTH_USER_IDS.student,
    role: "student",
    status: "active",
    createdAt: DEV_AUTH_FIXTURE_NOW,
  },
  clinicAttendant: {
    id: "membership-dev-clinic-attendant",
    organizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
    userId: DEV_AUTH_USER_IDS.attendant,
    role: "attendant",
    status: "active",
    createdAt: DEV_AUTH_FIXTURE_NOW,
  },
} as const satisfies Record<string, Membership>;

export const DEV_AUTH_SESSIONS: readonly AuthSession[] = [
  {
    id: DEV_AUTH_SESSION_IDS.ownerVet,
    status: "active",
    identity: DEV_AUTH_IDENTITIES.veterinarian,
    issuedAt: DEV_AUTH_FIXTURE_NOW,
    expiresAt: DEV_AUTH_FIXTURE_EXPIRES_AT,
    assuranceLevel: "verified_email",
    activeOrganizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
    memberships: [DEV_AUTH_MEMBERSHIPS.clinicOwner, DEV_AUTH_MEMBERSHIPS.hospitalClinician],
    clinicalProfile: DEV_AUTH_CLINICAL_PROFILES.veterinarianApproved,
  },
  {
    id: DEV_AUTH_SESSION_IDS.studentPending,
    status: "active",
    identity: DEV_AUTH_IDENTITIES.student,
    issuedAt: DEV_AUTH_FIXTURE_NOW,
    expiresAt: DEV_AUTH_FIXTURE_EXPIRES_AT,
    assuranceLevel: "verified_email",
    activeOrganizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
    memberships: [DEV_AUTH_MEMBERSHIPS.clinicStudent],
    clinicalProfile: DEV_AUTH_CLINICAL_PROFILES.studentPending,
  },
  {
    id: DEV_AUTH_SESSION_IDS.attendant,
    status: "active",
    identity: DEV_AUTH_IDENTITIES.attendant,
    issuedAt: DEV_AUTH_FIXTURE_NOW,
    expiresAt: DEV_AUTH_FIXTURE_EXPIRES_AT,
    assuranceLevel: "verified_email",
    activeOrganizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
    memberships: [DEV_AUTH_MEMBERSHIPS.clinicAttendant],
    clinicalProfile: DEV_AUTH_CLINICAL_PROFILES.attendantApproved,
  },
  {
    id: DEV_AUTH_SESSION_IDS.noOrganization,
    status: "active",
    identity: DEV_AUTH_IDENTITIES.noOrganization,
    issuedAt: DEV_AUTH_FIXTURE_NOW,
    expiresAt: DEV_AUTH_FIXTURE_EXPIRES_AT,
    assuranceLevel: "verified_email",
    memberships: [],
  },
  {
    id: DEV_AUTH_SESSION_IDS.expired,
    status: "expired",
    identity: DEV_AUTH_IDENTITIES.veterinarian,
    issuedAt: DEV_AUTH_EXPIRED_AT,
    expiresAt: DEV_AUTH_EXPIRED_AT,
    assuranceLevel: "verified_email",
    activeOrganizationId: DEV_AUTH_ORGANIZATION_IDS.clinic,
    memberships: [DEV_AUTH_MEMBERSHIPS.clinicOwner],
    clinicalProfile: DEV_AUTH_CLINICAL_PROFILES.veterinarianApproved,
  },
  {
    id: DEV_AUTH_SESSION_IDS.anonymous,
    status: "anonymous",
    issuedAt: DEV_AUTH_FIXTURE_NOW,
    expiresAt: DEV_AUTH_FIXTURE_EXPIRES_AT,
    assuranceLevel: "anonymous",
    memberships: [],
  },
];

export function findDevSessionFixture(sessionId: string): AuthSession | undefined {
  return DEV_AUTH_SESSIONS.find((session) => session.id === sessionId);
}
