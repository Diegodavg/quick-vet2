export {
  decideFirstAttendanceSupport,
  hasMinimumContext,
  isCommercialGateOpen,
} from "./first-attendance-policy.js";

export type {
  FirstAttendanceCommercialGate,
  FirstAttendanceContextSummary,
  FirstAttendanceEntryChannel,
  FirstAttendanceInternalActorRole,
  FirstAttendanceOutcome,
  FirstAttendancePolicyDecision,
  FirstAttendancePolicyInput,
  FirstAttendanceReasonCode,
  FirstAttendanceSupportMode,
  FirstAttendanceSupportRequest,
} from "./types.js";
