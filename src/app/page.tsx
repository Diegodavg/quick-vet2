import Link from "next/link";

const benefits = [
  "Triagem inicial com sinais de alerta",
  "Historico organizado por organizacao",
  "Arquivos, exames e midias com governanca",
  "Uso clinico limitado por perfil profissional",
];

const planItems = [
  { name: "Trial", price: "7 dias", detail: "Ou 30 mensagens, o que vencer primeiro." },
  { name: "Clinica", price: "Mensal", detail: "Equipe, WhatsApp, historico e billing." },
  { name: "Hospital", price: "Sob medida", detail: "Auditoria, maior volume e controles avancados." },
];

export default function HomePage() {
  return (
    <main className="page-shell">
      <header className="border-b border-slate-200 bg-white/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link className="focus-ring flex items-center gap-3 rounded-lg" href="/">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-moss text-sm font-bold text-white">
              QV
            </span>
            <span className="font-semibold text-slate-950">Quick Vet 2</span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm font-medium text-slate-600 sm:flex">
            <a className="hover:text-slate-950" href="#seguranca">
              Seguranca
            </a>
            <a className="hover:text-slate-950" href="#planos">
              Planos
            </a>
            <Link className="hover:text-slate-950" href="/dashboard">
              App
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid min-h-[620px] max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_0.95fr] lg:items-center">
        <div>
          <p className="text-sm font-semibold uppercase text-river">Assistencia veterinaria com IA</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight text-slate-950 sm:text-5xl">
            Triagem e apoio clinico pelo WhatsApp, com limites profissionais claros.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            Quick Vet 2 organiza mensagens, audios, imagens, PDFs e exames para apoiar
            clinicas, hospitais veterinarios, pet shops e estudantes sem substituir a
            consulta presencial.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              className="focus-ring inline-flex h-12 items-center justify-center rounded-lg bg-moss px-5 text-sm font-semibold text-white shadow-soft"
              href="/onboarding"
            >
              Iniciar teste gratuito
            </Link>
            <Link
              className="focus-ring inline-flex h-12 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800"
              href="/dashboard"
            >
              Ver app basico
            </Link>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {benefits.map((item) => (
              <div className="rounded-lg border border-slate-200 bg-white p-4" key={item}>
                <span className="text-sm font-medium text-slate-900">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <section className="surface rounded-lg p-5" aria-label="Previa operacional">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <p className="text-sm font-medium text-river">Fila de atendimento</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-950">Painel da clinica</h2>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Trial ativo
            </span>
          </div>
          <div className="mt-5 grid gap-4">
            <div className="rounded-lg border border-slate-200 bg-field p-4">
              <div className="flex items-center justify-between gap-4">
                <p className="font-medium text-slate-950">WhatsApp</p>
                <p className="text-sm text-slate-500">Aguardando provider</p>
              </div>
              <div className="mt-3 h-2 rounded-full bg-slate-200">
                <div className="h-2 w-2/3 rounded-full bg-river" />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <p className="text-sm text-slate-500">Mensagens</p>
                <p className="mt-2 text-2xl font-semibold mono-tabular">12/30</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <p className="text-sm text-slate-500">Validacao</p>
                <p className="mt-2 text-lg font-semibold">Pendente</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <p className="text-sm text-slate-500">Risco</p>
                <p className="mt-2 text-lg font-semibold text-amber-700">Em revisao</p>
              </div>
            </div>
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-4">
              <p className="font-semibold text-rose-950">Limite clinico</p>
              <p className="mt-2 text-sm leading-6 text-rose-900">
                Casos graves devem ser encaminhados para atendimento veterinario
                presencial imediato.
              </p>
            </div>
          </div>
        </section>
      </section>

      <section className="border-y border-slate-200 bg-white" id="seguranca">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-12 md:grid-cols-3">
          <article>
            <h2 className="text-xl font-semibold text-slate-950">WhatsApp como entrada</h2>
            <p className="mt-3 leading-7 text-slate-600">
              Texto, audio, imagem e PDF entram por um provider isolado antes de qualquer
              processamento clinico.
            </p>
          </article>
          <article>
            <h2 className="text-xl font-semibold text-slate-950">IA com governanca</h2>
            <p className="mt-3 leading-7 text-slate-600">
              Coordenador AI, triagem e compliance sao tratados como fronteiras antes de
              agentes clinicos e RAG.
            </p>
          </article>
          <article>
            <h2 className="text-xl font-semibold text-slate-950">LGPD desde o inicio</h2>
            <p className="mt-3 leading-7 text-slate-600">
              Dados clinicos, midias e logs devem ser minimizados, segregados por
              organizacao e auditaveis.
            </p>
          </article>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-12" id="planos">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-river">Planos</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">Comece pelo trial</h2>
          </div>
          <Link className="focus-ring rounded-lg bg-moss px-5 py-3 text-sm font-semibold text-white" href="/billing">
            Ver billing
          </Link>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {planItems.map((plan) => (
            <article className="rounded-lg border border-slate-200 bg-white p-5" key={plan.name}>
              <h3 className="text-lg font-semibold text-slate-950">{plan.name}</h3>
              <p className="mt-3 text-2xl font-semibold text-moss">{plan.price}</p>
              <p className="mt-3 leading-7 text-slate-600">{plan.detail}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
