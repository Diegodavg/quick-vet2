# Post Phase 8 - Launch readiness contract

Data: 2026-05-21

## Objetivo

Criar um marco local para dizer, de forma testavel, o que pode continuar sem o
usuario e o que deve parar por depender de custo, credenciais, conta externa,
aprovacao clinica, legal/LGPD ou go-live real.

## Trilha e agentes

- Builder: implementou o contrato provider-free em `src/modules/quality`.
- Clinical Safety Reviewer: revisou marcadores de UI, riscos de LGPD,
  seguranca clinica, tenant, webhooks, incident response e validacoes finais.
- Tester: coberto por testes unitarios determinísticos e suite estatica.

## Entregue

- `src/modules/quality/launch-readiness.ts`: contrato deterministico de launch
  readiness.
- `src/modules/quality/index.ts`: exportacao publica do novo contrato.
- `tests/unit/launch-readiness.test.ts`: testes de bloqueio de custo, trafego
  real, saida clinica, safe summary e gates default.
- `src/app/security/page.tsx`: resumo calculado na tela de seguranca.
- `docs/architecture/decisions.md`: ADR-0046 registrada.

## Validacao executada

- Typecheck.
- Lint.
- Testes unitarios: 351 testes passaram.
- Contrato de UI: 158 assertions passaram.
- Suite estatica completa: passou, com avisos ja conhecidos de tooling
  (`pnpm`/`yarn` ausentes e referencias sensiveis nao bloqueantes).
- Build Next.js: passou.
- Smoke HTTP em `/security`: passou com marcadores de launch readiness.
- Browser embutido: tentativa executada, mas o plugin expirou; validacao
  equivalente foi coberta por HTTP smoke e build.

## Decisao operacional

A demo local pode continuar evoluindo. Trafego real, custo, credenciais, dados
clinicos reais e producao permanecem bloqueados ate aprovacao explicita.

## Riscos cobertos

- Custo de provider acionado sem pergunta.
- WhatsApp/OpenAI/Mercado Pago ligados sem credencial e aprovacao.
- Uso clinico real antes de aprovacao clinica e legal/LGPD.
- RAG sem curadoria de revistas cientificas, guidelines e citacao verificavel.
- Storage de exames/imagens sem retencao, exclusao e scanner.
- Logs ou summaries expondo evidencias brutas.

## Proximos passos sem depender do usuario

- Evoluir auth/RBAC/tenant runtime local.
- Criar contratos de webhook assinados e idempotentes.
- Criar checklist de curadoria cientifica para RAG.
- Preparar runbook de incidente e kill switch.

## Bloqueios externos

- Credenciais e contas reais de WhatsApp/OpenAI/Mercado Pago.
- Qualquer acao com custo.
- Aprovacao clinica e legal/LGPD para piloto com dados reais.
- Go-live ou trafego real em producao.
