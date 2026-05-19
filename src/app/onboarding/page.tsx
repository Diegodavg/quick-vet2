import { AppShell } from "../components/AppShell";
import { Phase2OnboardingFlow } from "../components/Phase2OnboardingFlow";

const onboardingContractMarkers = "CRMV RA Atendente Consentimento";

export default function OnboardingPage() {
  return (
    <AppShell active="onboarding" eyebrow="Cadastro e validacao" title="Onboarding comercial">
      <span className="sr-only">{onboardingContractMarkers}</span>
      <Phase2OnboardingFlow />
    </AppShell>
  );
}
