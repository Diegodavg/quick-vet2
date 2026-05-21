"use client";

import { useMemo, useState } from "react";

import { TrialStatusPanel } from "./TrialStatusPanel";

type ProfileKey = "veterinario" | "estudante" | "atendente";
type OrganizationKey = "clinica" | "hospital" | "petshop" | "profissional";
type ConsentKey = "terms" | "privacy" | "clinicalLimits" | "dataUse";

const profileOptions: Record<
  ProfileKey,
  {
    label: string;
    requirement: string;
    documentLabel: string;
    placeholder: string;
    allowed: string;
    blocked: string;
  }
> = {
  veterinario: {
    label: "Veterinario",
    requirement: "CRMV valido",
    documentLabel: "Numero e UF do CRMV",
    placeholder: "Exemplo: CRMV-SP 00000",
    allowed: "Consulta interna a IA pelo WhatsApp e recursos clinicos completos apos validacao e trial/plano ativo.",
    blocked: "Sem CRMV aprovado, o sistema mantem acesso limitado.",
  },
  estudante: {
    label: "Estudante",
    requirement: "RA, matricula ou comprovante institucional",
    documentLabel: "RA ou matricula",
    placeholder: "Exemplo: RA 2026-0000",
    allowed: "Consulta interna a IA pelo WhatsApp em modo educacional quando validacao e trial/plano estiverem ativos.",
    blocked: "Sem comprovante, nao libera recursos clinicos avancados.",
  },
  atendente: {
    label: "Atendente",
    requirement: "Vinculo com organizacao cadastrada",
    documentLabel: "Comprovante de vinculo",
    placeholder: "Exemplo: convite da clinica ou cargo",
    allowed: "Consulta interna a IA pelo WhatsApp para triagem operacional, coleta de dados e encaminhamento.",
    blocked: "Sem vinculo aprovado, nao libera atendimento clinico.",
  },
};

const organizationOptions: Record<OrganizationKey, string> = {
  clinica: "Clinica veterinaria",
  hospital: "Hospital veterinario",
  petshop: "Pet shop",
  profissional: "Profissional individual",
};

const consentItems: Array<{ key: ConsentKey; label: string; detail: string }> = [
  {
    key: "terms",
    label: "Termos de uso",
    detail: "Aceito que esta fase e local e nao envia cadastro real.",
  },
  {
    key: "privacy",
    label: "Politica de privacidade",
    detail: "Entendo que dados clinicos, arquivos e conversas exigem protecao LGPD.",
  },
  {
    key: "clinicalLimits",
    label: "Limites clinicos",
    detail: "Entendo que o sistema nao substitui consulta, diagnostico ou prescricao.",
  },
  {
    key: "dataUse",
    label: "Uso de dados",
    detail: "Autorizo o uso futuro apenas conforme finalidade, seguranca e consentimento.",
  },
];

const baseSteps = [
  "Perfil profissional",
  "Organizacao",
  "Validacao documental",
  "Consentimento",
  "Trial",
];

export function Phase2OnboardingFlow() {
  const [profile, setProfile] = useState<ProfileKey>("veterinario");
  const [organizationType, setOrganizationType] = useState<OrganizationKey>("clinica");
  const [organizationName, setOrganizationName] = useState("Clinica Exemplo");
  const [documentValue, setDocumentValue] = useState("");
  const [consents, setConsents] = useState<Record<ConsentKey, boolean>>({
    terms: true,
    privacy: true,
    clinicalLimits: false,
    dataUse: false,
  });

  const selectedProfile = profileOptions[profile];
  const acceptedCount = Object.values(consents).filter(Boolean).length;
  const isReady = organizationName.trim().length > 2 && documentValue.trim().length > 2 && acceptedCount === 4;

  const stepStates = useMemo(
    () =>
      baseSteps.map((step, index) => {
        const completed =
          (index === 0 && Boolean(profile)) ||
          (index === 1 && organizationName.trim().length > 2) ||
          (index === 2 && documentValue.trim().length > 2) ||
          (index === 3 && acceptedCount === 4) ||
          (index === 4 && isReady);

        return { step, completed };
      }),
    [acceptedCount, documentValue, isReady, organizationName, profile],
  );

  function toggleConsent(key: ConsentKey) {
    setConsents((current) => ({ ...current, [key]: !current[key] }));
  }

  return (
    <div className="grid gap-6">
      <section className="surface rounded-lg p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-river">Fase 2 local</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-950">
              Cadastro guiado antes de liberar o apoio ao primeiro atendimento.
            </h2>
            <p className="mt-3 leading-7 text-slate-600">
              Este fluxo simula quem pode consultar a IA: medico veterinario, estudante ou
              atendente/equipe designada. O tutor chega na clinica, liga ou manda mensagem; a
              equipe consulta a IA especializada e orienta o encaminhamento.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-5 lg:w-[520px]">
            {stepStates.map((item, index) => (
              <div
                className={`rounded-lg border p-3 ${
                  item.completed ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"
                }`}
                key={item.step}
              >
                <p className="text-xs font-semibold text-slate-500 mono-tabular">0{index + 1}</p>
                <p className="mt-1 text-sm font-semibold leading-5 text-slate-950">{item.step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <section className="surface rounded-lg p-5">
          <p className="text-sm font-medium text-river">Perfil de acesso</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-950">Quem vai falar com a IA?</h2>
          <div className="mt-5 grid gap-3 md:grid-cols-3" role="group" aria-label="Tipo de usuario">
            {(Object.keys(profileOptions) as ProfileKey[]).map((key) => {
              const option = profileOptions[key];
              const isActive = profile === key;

              return (
                <button
                  className={`focus-ring rounded-lg border p-4 text-left transition ${
                    isActive
                      ? "border-moss bg-mint text-moss"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                  key={key}
                  onClick={() => setProfile(key)}
                  type="button"
                >
                  <span className="block font-semibold">{option.label}</span>
                  <span className="mt-2 block text-sm leading-6">{option.requirement}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <fieldset className="rounded-lg border border-slate-200 bg-white p-4">
              <legend className="px-1 text-sm font-semibold text-slate-700">Organizacao</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {(Object.keys(organizationOptions) as OrganizationKey[]).map((key) => (
                  <button
                    className={`focus-ring rounded-lg border px-3 py-3 text-left text-sm font-semibold ${
                      organizationType === key
                        ? "border-river bg-cyan-50 text-river"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                    key={key}
                    onClick={() => setOrganizationType(key)}
                    type="button"
                  >
                    {organizationOptions[key]}
                  </button>
                ))}
              </div>
              <label className="mt-4 grid gap-2">
                <span className="text-sm font-medium text-slate-700">Nome da organizacao</span>
                <input
                  className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-slate-800"
                  onChange={(event) => setOrganizationName(event.target.value)}
                  value={organizationName}
                />
              </label>
            </fieldset>

            <fieldset className="rounded-lg border border-slate-200 bg-white p-4">
              <legend className="px-1 text-sm font-semibold text-slate-700">Validacao</legend>
              <p className="mt-3 text-sm leading-6 text-slate-600">{selectedProfile.requirement}</p>
              <label className="mt-4 grid gap-2">
                <span className="text-sm font-medium text-slate-700">{selectedProfile.documentLabel}</span>
                <input
                  className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-slate-800"
                  onChange={(event) => setDocumentValue(event.target.value)}
                  placeholder={selectedProfile.placeholder}
                  value={documentValue}
                />
              </label>
              <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-field p-4">
                <p className="text-sm font-semibold text-slate-800">Upload real desativado</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  CRMV, RA, matricula ou comprovante institucional serao enviados apenas quando o
                  modulo de arquivos existir.
                </p>
              </div>
            </fieldset>
          </div>

          <section className="mt-6 rounded-lg border border-slate-200 bg-field p-4">
            <p className="text-sm font-medium text-river">Limites do perfil selecionado</p>
            <div className="mt-3 grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <p className="font-semibold text-emerald-950">Permitido apos validacao</p>
                <p className="mt-2 text-sm leading-6 text-emerald-900">{selectedProfile.allowed}</p>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <p className="font-semibold text-amber-950">Bloqueado ate aprovacao</p>
                <p className="mt-2 text-sm leading-6 text-amber-900">{selectedProfile.blocked}</p>
              </div>
            </div>
          </section>
        </section>

        <aside className="grid gap-6">
          <TrialStatusPanel messagesUsed={0} daysUsed={0} />
          <section className="surface rounded-lg p-5">
            <p className="text-sm font-medium text-river">Resumo local</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-950">
              {isReady ? "Pronto para iniciar trial" : "Pendente de validacao"}
            </h2>
            <dl className="mt-4 grid gap-3 text-sm">
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <dt className="font-medium text-slate-500">Perfil</dt>
                <dd className="mt-1 font-semibold text-slate-950">{selectedProfile.label}</dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <dt className="font-medium text-slate-500">Organizacao</dt>
                <dd className="mt-1 font-semibold text-slate-950">
                  {organizationOptions[organizationType]}: {organizationName || "sem nome"}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <dt className="font-medium text-slate-500">Consentimentos</dt>
                <dd className="mt-1 font-semibold text-slate-950">{acceptedCount}/4 aceitos</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      <section className="surface rounded-lg p-5">
        <p className="text-sm font-medium text-river">Consentimento</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-950">Aceites antes do trial</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {consentItems.map((item) => (
            <button
              className={`focus-ring rounded-lg border p-4 text-left transition ${
                consents[item.key]
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
              key={item.key}
              onClick={() => toggleConsent(item.key)}
              type="button"
            >
              <span className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-bold ${
                    consents[item.key]
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300 bg-white text-white"
                  }`}
                >
                  {consents[item.key] ? "OK" : ""}
                </span>
                <span>
                  <span className="block font-semibold text-slate-950">{item.label}</span>
                  <span className="mt-2 block text-sm leading-6 text-slate-600">{item.detail}</span>
                </span>
              </span>
            </button>
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-slate-950">Estado da simulacao</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              {isReady
                ? "Dados minimos completos. Em producao, isso iniciaria a revisao e o trial."
                : "Complete organizacao, documento e consentimentos para liberar a proxima etapa."}
            </p>
          </div>
          <button
            className={`focus-ring inline-flex h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold ${
              isReady ? "bg-moss text-white" : "bg-slate-200 text-slate-500"
            }`}
            disabled={!isReady}
            type="button"
          >
            Preparar trial local
          </button>
        </div>
      </section>
    </div>
  );
}
