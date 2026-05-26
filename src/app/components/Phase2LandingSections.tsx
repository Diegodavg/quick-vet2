import Link from "next/link";

import { BetaRequestSection } from "./BetaRequestSection";
import { TrialStatusPanel } from "./TrialStatusPanel";

const whatsappInputs = [
  {
    title: "Texto",
    detail: "Atendente ou veterinário descreve sintomas, histórico e dúvida inicial para a IA especializada.",
  },
  {
    title: "Áudio",
    detail: "Entrada prevista para transcrição antes de chegar ao Coordenador AI.",
  },
  {
    title: "Imagem clínica",
    detail: "Fotos podem apoiar descrição visual, sempre sem diagnóstico apenas por imagem.",
  },
  {
    title: "PDF e exames",
    detail: "Laudos e arquivos entram com cautela diagnóstica e trilha de auditoria.",
  },
];

const evidenceItems = [
  "PubMed, PubMed Central e revisões veterinárias confiáveis",
  "Guidelines, consensos e literatura técnica quando indexados",
  "Base medicamentosa com alertas de espécie, interação e toxicidade",
  "Documentos internos e histórico autorizado, sempre separados da evidência científica",
];

const safetyLimits = [
  "A IA é apoio interno ao primeiro atendimento, não atendimento autônomo ao tutor final.",
  "Não substitui consulta veterinária presencial.",
  "Não emite diagnóstico definitivo.",
  "Não prescreve de forma autônoma.",
  "Casos graves são encaminhados antes de onboarding, billing ou conversa normal.",
];

const accessProfiles = [
  {
    title: "Veterinário",
    requirement: "CRMV aprovado",
    access: "Acesso clínico completo, com cautela diagnóstica e fontes quando houver RAG.",
  },
  {
    title: "Estudante",
    requirement: "RA, matrícula ou comprovante",
    access: "Uso educacional com alertas, limites e sem prescrição autônoma.",
  },
  {
    title: "Atendente",
    requirement: "Vínculo com clínica, hospital ou pet shop",
    access: "Triagem operacional e encaminhamento, sem recomendações clínicas avançadas.",
  },
];

const plans = [
  {
    name: "Trial",
    price: "7 dias",
    detail: "Ou 30 mensagens, o que vencer primeiro. Libera a equipe para consultar a IA pelo WhatsApp.",
    cta: "Começar agora",
  },
  {
    name: "Clínica",
    price: "Mensal",
    detail: "Assinatura mensal para manter o WhatsApp da IA ativo como apoio do atendente e do veterinário.",
    cta: "Preparar cadastro",
  },
  {
    name: "Hospital",
    price: "Sob medida",
    detail: "Maior volume, auditoria, controle administrativo e governança reforçada.",
    cta: "Mapear operação",
  },
];

const faqs = [
  {
    question: "O QuickVet Pro substitui o médico veterinário?",
    answer: "Não. Ele apoia triagem, raciocínio e organização de informações, com limites claros.",
  },
  {
    question: "O assistente pode indicar medicamentos?",
    answer: "O sistema deve alertar riscos e exigir validação profissional; não prescreve sozinho.",
  },
  {
    question: "O que acontece quando o trial acaba?",
    answer: "A equipe deixa de consultar a IA pelo WhatsApp até o plano ser assinado, mas billing e histórico continuam acessíveis.",
  },
  {
    question: "Quem fala com a IA pelo WhatsApp?",
    answer: "O atendente, veterinário, estudante validado ou equipe designada pela clínica. O tutor final continua sendo atendido pela equipe.",
  },
  {
    question: "Precisa pagar para liberar o WhatsApp da IA?",
    answer: "Sim. Existe trial de 7 dias ou 30 mensagens; depois disso, o WhatsApp da IA só responde para a equipe com plano ativo.",
  },
];

export function Phase2LandingSections() {
  return (
    <>
      <section className="border-b border-slate-200 bg-field" id="whatsapp">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="text-sm font-semibold uppercase text-river">WhatsApp</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">
              O primeiro atendimento continua com a equipe. A IA entra como suporte.
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              O tutor chega no balcão, liga ou manda mensagem para a clínica. Quem consulta a IA
              especializada é a equipe pelo WhatsApp contratado; a equipe então decide o
              encaminhamento e fala com o tutor pessoalmente ou pelo canal da clínica.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {whatsappInputs.map((item) => (
              <article className="rounded-lg border border-slate-200 bg-white p-5" key={item.title}>
                <h3 className="font-semibold text-slate-950">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{item.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white" id="evidencias">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[1fr_0.95fr]">
          <div>
            <p className="text-sm font-semibold uppercase text-river">IA baseada em evidências</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">
              Resposta clínica precisa dizer de onde veio.
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Quando RAG estiver conectado, respostas devem separar evidência científica, base de
              medicamentos, documento do usuário, caso prático e inferência do modelo.
            </p>
          </div>
          <div className="surface rounded-lg p-5">
            <div className="grid gap-3">
              {evidenceItems.map((item) => (
                <div className="rounded-lg border border-slate-200 bg-field p-4" key={item}>
                  <p className="text-sm font-medium leading-6 text-slate-800">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-field" id="seguranca">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <p className="text-sm font-semibold uppercase text-river">Segurança clínica</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">
              O limite clínico aparece antes da promessa comercial.
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              A landing explicita que o produto é apoio profissional, não diagnóstico final nem
              substituto de atendimento presencial. O WhatsApp da IA apoia o primeiro atendimento
              feito por atendente ou médico veterinário.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {safetyLimits.map((item) => (
              <article className="rounded-lg border border-amber-200 bg-amber-50 p-5" key={item}>
                <p className="text-sm font-semibold leading-6 text-amber-950">{item}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-12">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase text-river">Perfis</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">
              Cada usuário entra com um nível de acesso diferente.
            </h2>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {accessProfiles.map((profile) => (
              <article className="rounded-lg border border-slate-200 bg-white p-5" key={profile.title}>
                <h3 className="text-lg font-semibold text-slate-950">{profile.title}</h3>
                <p className="mt-3 text-sm font-semibold text-river">{profile.requirement}</p>
                <p className="mt-3 text-sm leading-6 text-slate-600">{profile.access}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-field" id="planos">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-sm font-semibold uppercase text-river">Planos e trial</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">
              Comece com limite claro e sem cobrança real nesta fase.
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              O trial comercial previsto termina em 7 dias ou 30 mensagens. Depois disso, novas
              consultas da equipe ao WhatsApp da IA devem ser bloqueadas até assinatura aprovada.
            </p>
            <div className="mt-6">
              <TrialStatusPanel />
            </div>
          </div>
          <div className="grid gap-4">
            {plans.map((plan) => (
              <article className="rounded-lg border border-slate-200 bg-white p-5" key={plan.name}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-950">{plan.name}</h3>
                    <p className="mt-2 text-2xl font-semibold text-moss">{plan.price}</p>
                    <p className="mt-3 leading-7 text-slate-600">{plan.detail}</p>
                  </div>
                  <Link
                    className="focus-ring inline-flex h-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800"
                    href="/onboarding"
                  >
                    {plan.cta}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <BetaRequestSection />

      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-sm font-semibold uppercase text-river">FAQ</p>
            <h2 className="mt-2 text-3xl font-semibold text-slate-950">Perguntas antes do cadastro</h2>
            <p className="mt-4 leading-7 text-slate-600">
              A comunicação comercial deve reduzir ambiguidade antes de liberar qualquer recurso
              clínico.
            </p>
          </div>
          <div className="grid gap-4">
            {faqs.map((item) => (
              <article className="rounded-lg border border-slate-200 bg-field p-5" key={item.question}>
                <h3 className="font-semibold text-slate-950">{item.question}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{item.answer}</p>
              </article>
            ))}
            <div className="rounded-lg border border-moss bg-moss p-5 text-white">
              <h3 className="text-xl font-semibold">Pronto para simular o cadastro?</h3>
              <p className="mt-3 text-sm leading-6 text-white/80">
                O onboarding local mostra perfil, organização, validação, consentimento e trial
                sem enviar dados para servidor.
              </p>
              <Link
                className="focus-ring mt-5 inline-flex h-11 items-center justify-center rounded-lg bg-white px-5 text-sm font-semibold text-moss"
                href="/onboarding"
              >
                Abrir onboarding
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
