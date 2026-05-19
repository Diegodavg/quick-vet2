import { AppShell } from "../components/AppShell";
import { StatusCard } from "../components/StatusCard";

const mediaTypes = ["Texto", "Audio", "Imagem", "PDF", "Status de entrega"];

export default function WhatsAppPage() {
  return (
    <AppShell active="whatsapp" eyebrow="Canal principal" title="WhatsApp">
      <div className="grid gap-4 md:grid-cols-3">
        <StatusCard
          detail="Recomendacao atual para SaaS comercial."
          title="Provider alvo"
          tone="good"
          value="API oficial"
        />
        <StatusCard
          detail="Evolution so como middleware ou prototipo controlado."
          title="Alternativa"
          tone="warn"
          value="Evolution"
        />
        <StatusCard
          detail="Nenhum webhook configurado nesta thread."
          title="Integracao"
          tone="neutral"
          value="Futura"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <section className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Entrada prevista</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Tipos de mensagem</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {mediaTypes.map((type) => (
              <div className="rounded-lg border border-slate-200 bg-white p-4" key={type}>
                <p className="font-semibold text-slate-950">{type}</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">Normalizado antes da fila clinica.</p>
              </div>
            ))}
          </div>
        </section>

        <section className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Fluxo seguro</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Ordem de processamento</h2>
          <ol className="mt-5 space-y-3 text-sm leading-6 text-slate-700">
            <li>1. Validar origem e idempotencia do evento.</li>
            <li>2. Checar trial, assinatura e perfil antes de custo clinico.</li>
            <li>3. Armazenar midias com segregacao por organizacao.</li>
            <li>4. Publicar tarefa para coordenador AI e compliance.</li>
          </ol>
        </section>
      </div>
    </AppShell>
  );
}
