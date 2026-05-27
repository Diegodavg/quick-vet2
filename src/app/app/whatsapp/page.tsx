import { AppShell } from "../../components/AppShell";
import { StatusCard } from "../../components/StatusCard";

const steps = [
  {
    title: "1. Contato autorizado",
    detail: "Somente veterinario, atendente ou pessoa designada pela organizacao usa a IA.",
  },
  {
    title: "2. Trial ou plano",
    detail: "O WhatsApp libera resposta se houver trial gratis ativo ou plano pago ativo.",
  },
  {
    title: "3. IA responde",
    detail: "A equipe descreve o caso e recebe apoio para triagem, perguntas e encaminhamento.",
  },
  {
    title: "4. Bloqueio automatico",
    detail: "Quando termina o trial, a IA avisa que precisa ativar assinatura para continuar.",
  },
];

export default function AppWhatsAppPage() {
  return (
    <AppShell active="whatsapp" eyebrow="App da clinica" title="WhatsApp da IA">
      <section className="grid gap-4 md:grid-cols-3">
        <StatusCard
          detail="Canal oficial responde contatos autorizados com gate de acesso antes da IA."
          title="Canal"
          tone="good"
          value="Ativo"
        />
        <StatusCard
          detail="Cada contato autorizado ganha 7 dias ou 30 mensagens antes do bloqueio."
          title="Trial gratis"
          tone="good"
          value="7d / 30"
        />
        <StatusCard
          detail="Contatos pagos podem ser liberados pela lista de assinantes ativos."
          title="Pagantes"
          tone="warn"
          value="Gate"
        />
      </section>

      <section className="surface mt-6 rounded-lg p-5">
        <p className="text-sm font-medium text-river">Como usar</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-950">
          O WhatsApp e um apoio de bastidor para o primeiro atendimento.
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">
          O atendente ou veterinario consulta o QuickVet Pro durante o atendimento. O webhook oficial
          aplica contato autorizado, trial gratis, plano ativo e bloqueio antes de enviar a resposta
          pelo WhatsApp.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-4">
          {steps.map((step) => (
            <article className="rounded-lg border border-slate-200 bg-white p-4" key={step.title}>
              <h3 className="text-sm font-semibold text-slate-950">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{step.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Estado do canal</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Auto-resposta com trial ativo</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Mensagens de contatos autorizados entram no trial automaticamente. Se o contato estiver
            na lista de pagantes ativos, a resposta continua liberada sem consumir o trial.
          </p>
        </article>
        <article className="rounded-lg border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm font-medium text-amber-900">Importante</p>
          <h2 className="mt-1 text-xl font-semibold text-amber-950">Casos graves nao esperam IA</h2>
          <p className="mt-3 text-sm leading-6 text-amber-900">
            Dificuldade respiratoria, convulsoes, sangramento intenso, intoxicacao, trauma,
            obstrucao urinaria, choque e prostracao grave devem ir para atendimento presencial
            imediato.
          </p>
        </article>
      </section>
    </AppShell>
  );
}
