import { Bot, FileText, MessageCircle, ShieldCheck, Sparkles, Stethoscope } from "lucide-react";

const signalCards = [
  {
    icon: MessageCircle,
    label: "WhatsApp da clínica",
    value: "Equipe consulta",
    tone: "border-emerald-300/40 bg-emerald-300/10 text-emerald-50",
  },
  {
    icon: Bot,
    label: "Coordenador AI",
    value: "Orquestra agentes",
    tone: "border-cyan-300/40 bg-cyan-300/10 text-cyan-50",
  },
  {
    icon: ShieldCheck,
    label: "Compliance clínico",
    value: "Bloqueia risco",
    tone: "border-amber-300/40 bg-amber-300/10 text-amber-50",
  },
  {
    icon: FileText,
    label: "RAG científico",
    value: "Fontes citáveis",
    tone: "border-white/20 bg-white/10 text-white",
  },
];

export function ClinicalCommandVisual() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-white/20 bg-night p-5 text-white shadow-lift">
      <div className="tech-grid absolute inset-0 opacity-35" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-200/70 to-transparent" />
      <div className="relative">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-moss">
              <Stethoscope aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/56">
                Central de primeiro atendimento
              </p>
              <p className="mt-1 text-lg font-semibold">QuickVet Pro AI Workspace</p>
            </div>
          </div>
          <span className="hidden items-center gap-2 rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-xs font-semibold text-emerald-100 sm:flex">
            <Sparkles aria-hidden="true" className="h-4 w-4" />
            Piloto controlado
          </span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {signalCards.map((card) => {
            const Icon = card.icon;

            return (
              <article className={`rounded-lg border p-4 backdrop-blur ${card.tone}`} key={card.label}>
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                    <Icon aria-hidden="true" className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] opacity-70">
                      {card.label}
                    </p>
                    <p className="mt-1 text-sm font-semibold">{card.value}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-5 rounded-lg border border-white/20 bg-white/10 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold">Fluxo seguro</p>
              <p className="mt-1 text-sm leading-6 text-white/70">
                Tutor fala com a equipe. A equipe usa a IA. Emergências viram encaminhamento presencial imediato.
              </p>
            </div>
            <div className="h-2 rounded-full bg-white/10 sm:w-40">
              <div className="h-2 w-[68%] rounded-full bg-emerald-300" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
