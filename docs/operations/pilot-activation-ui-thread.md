# Pilot Activation UI Thread

PILOT_ACTIVATION_UI_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Venda beta assistida
Worker: Pilot UI Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Transformar o runbook de onboarding de cliente piloto em uma checklist visivel
na tela `/sales`, para que a operacao comercial saiba exatamente o que fazer
antes de liberar uso acompanhado.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Pilot UI Builder | Criar componente visual provider-free. |
| Commercial Agent | Garantir que a checklist apoie venda manual, nao self-service. |
| Security Reviewer | Bloquear dado real, segredo e provider na tela. |
| Clinical Safety Reviewer | Manter sinais de pausa e limites clinicos. |
| Tester | Atualizar checks estaticos e validar navegador local. |

## Entregas

- `src/app/components/PilotActivationChecklist.tsx`;
- inclusao do checklist em `/sales`;
- marcadores em `scripts/check-ui-contracts.mjs`;
- marcadores em `tests/static/sales-mvp-runtime-expected.json`;
- atualizacao de spec e aceite de Sales MVP Runtime;
- referencia no runbook `customer-pilot-onboarding-runbook.md`.

## Contrato da UI

Marcador: `PILOT_ACTIVATION_UI_V1`.

A tela deve exibir:

- Cliente qualificado;
- responsavel identificado;
- perfis validados;
- Termos aceitos;
- Privacidade aceita;
- Aviso clinico aceito;
- plano beta aprovado;
- WhatsApp ou simulador definido;
- Primeiro teste assistido;
- revisao marcada;
- sinais para Pausar cliente piloto.

## Fora de escopo

- formulario com dados reais;
- cobranca ou checkout;
- Mercado Pago real;
- auth, banco, storage, fila ou auditoria persistente;
- WhatsApp real;
- IA, RAG, FarmacoVet ou resposta clinica real;
- qualquer segredo ou payload sensivel.

## Criterio de pronto

- A tela `/sales` renderiza o checklist.
- Checks de UI e sales runtime passam.
- Typecheck, lint, testes relevantes, build e navegador local passam.
- Diff check e secret scan nao encontram vazamento.
