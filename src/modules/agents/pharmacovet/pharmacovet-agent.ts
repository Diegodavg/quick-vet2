import { evaluatePharmacovetMedicationSafety } from "./medication-safety-policy.js";
import type {
  PharmacovetAgent,
  PharmacovetAgentDecision,
  PharmacovetAgentInput,
  PharmacovetAgentVersion,
  PharmacovetExternalProviderCalls,
} from "./types.js";

export const PHARMACOVET_AGENT_VERSION: PharmacovetAgentVersion = "f5_c_contract_skeleton";

const NO_EXTERNAL_PROVIDER_CALLS: PharmacovetExternalProviderCalls = {
  llm: false,
  rag: false,
  medicationDatabase: false,
  database: false,
  network: false,
  whatsapp: false,
};

export function createPharmacovetAgent(): PharmacovetAgent {
  return {
    id: "pharmacovet",
    version: PHARMACOVET_AGENT_VERSION,
    run: runPharmacovetAgent,
  };
}

export function runPharmacovetAgent(input: PharmacovetAgentInput): PharmacovetAgentDecision {
  const policy = evaluatePharmacovetMedicationSafety(input);

  return {
    agent: "pharmacovet",
    version: PHARMACOVET_AGENT_VERSION,
    ...policy,
    externalProviderCalls: NO_EXTERNAL_PROVIDER_CALLS,
    generatedClinicalFinalText: false,
  };
}
