export type ResponseSourceType =
  | "scientific_literature"
  | "veterinary_guideline"
  | "medication_database"
  | "diagnostic_database"
  | "field_case"
  | "user_document"
  | "conversation_history"
  | "model_inference";

export type EvidenceStrength = "strong" | "moderate" | "weak" | "unknown" | "not_applicable";

export interface SourceReference {
  readonly type: ResponseSourceType;
  readonly title?: string;
  readonly url?: string;
  readonly citation?: string;
  readonly documentId?: string;
  readonly retrievedAt?: string;
  readonly evidenceStrength: EvidenceStrength;
}

export interface ResponseProvenance {
  readonly primarySourceType: ResponseSourceType;
  readonly references: readonly SourceReference[];
  readonly includesModelInference: boolean;
  readonly notes: readonly string[];
}

export function sourceTypeRequiresCitation(type: ResponseSourceType): boolean {
  return (
    type === "scientific_literature" ||
    type === "veterinary_guideline" ||
    type === "medication_database" ||
    type === "diagnostic_database" ||
    type === "field_case" ||
    type === "user_document"
  );
}

export function isScientificSource(type: ResponseSourceType): boolean {
  return type === "scientific_literature" || type === "veterinary_guideline";
}

export function getSourceReliabilityRank(type: ResponseSourceType): number {
  const ranks: Record<ResponseSourceType, number> = {
    veterinary_guideline: 100,
    scientific_literature: 90,
    medication_database: 85,
    diagnostic_database: 75,
    user_document: 60,
    conversation_history: 50,
    field_case: 40,
    model_inference: 20,
  };

  return ranks[type];
}

export function summarizeResponseProvenance(provenance: ResponseProvenance): string {
  const referenceCount = provenance.references.length;
  const inferenceNote = provenance.includesModelInference
    ? "includes model inference"
    : "no model inference declared";

  return `${provenance.primarySourceType}; ${referenceCount} reference(s); ${inferenceNote}`;
}
