import { AppShell } from "../../components/AppShell";
import { WhatsAppSimulatorClient } from "./WhatsAppSimulatorClient";

export default function WhatsAppSimulatorPage() {
  return (
    <AppShell active="whatsapp" eyebrow="Atendimento local" title="Simulador WhatsApp + IA">
      <WhatsAppSimulatorClient />
    </AppShell>
  );
}
