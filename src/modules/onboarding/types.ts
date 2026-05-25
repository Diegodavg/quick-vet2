export type PilotConsentDocumentId =
  | "terms_of_use"
  | "privacy_policy"
  | "clinical_disclaimer"
  | "data_processing_consent"
  | "beta_notice"
  | "support_processing_notice";

export type PilotConsentDocumentStatus = "accepted" | "missing";

export type PilotConsentPacketStatus =
  | "ready_for_manual_acceptance"
  | "blocked_until_required_acceptance"
  | "blocked_until_document_versions";

export interface PilotConsentDocument {
  readonly id: PilotConsentDocumentId;
  readonly label: string;
  readonly requiredBeforePilot: true;
  readonly status: PilotConsentDocumentStatus;
  readonly version: string | null;
  readonly summary: string;
}

export interface PilotConsentPacket {
  readonly marker: "PILOT_CONSENT_PACKET_V1";
  readonly status: PilotConsentPacketStatus;
  readonly canStartPilotAfterConsent: boolean;
  readonly providerFree: true;
  readonly realDataAllowed: false;
  readonly documents: readonly PilotConsentDocument[];
  readonly missingDocuments: readonly string[];
  readonly allowedManualRecords: readonly string[];
  readonly forbiddenData: readonly string[];
  readonly assignedAgents: readonly string[];
  readonly nextActions: readonly string[];
  readonly safeSummary: {
    readonly canStartPilotAfterConsent: boolean;
    readonly documentCount: number;
    readonly missingDocumentCount: number;
    readonly assignedAgentCount: number;
    readonly forbiddenDataCount: number;
  };
}
