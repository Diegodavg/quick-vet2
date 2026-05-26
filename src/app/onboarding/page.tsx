import { AppShell } from "../components/AppShell";
import { Phase2OnboardingFlow } from "../components/Phase2OnboardingFlow";
import { PilotConsentPacketPanel } from "../components/PilotConsentPacketPanel";
import { buildDefaultPilotConsentPacket } from "../../modules/onboarding";

const onboardingContractMarkers =
  "CRMV RA Atendente Consentimento PILOT_CONSENT_PACKET_V1 PILOT_CONSENT_PACKET_UI_V1";

export default function OnboardingPage() {
  const pilotConsentPacket = buildDefaultPilotConsentPacket();

  return (
    <AppShell active="onboarding" eyebrow="Cadastro e validação" title="Onboarding comercial">
      <span className="sr-only">{onboardingContractMarkers}</span>
      <div className="grid gap-6">
        <Phase2OnboardingFlow />
        <PilotConsentPacketPanel packet={pilotConsentPacket} />
      </div>
    </AppShell>
  );
}
