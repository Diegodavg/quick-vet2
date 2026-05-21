# Post Phase 8 - Real auth adapter contract

Data: 2026-05-21

## Objetivo

Preparar o contrato do futuro provider real de autenticacao sem instalar SDK,
sem credenciais, sem middleware real, sem custo e sem dados reais.

## Trilha e agentes

- Explorer: mapeou contratos auth existentes e pontos de extensao.
- Security/Product Reviewer: avaliou criterios Clerk, Supabase Auth e Auth.js
  para SaaS veterinario B2B com LGPD e tenant isolation.
- Builder: implementou contrato provider-free, matriz de candidatos e testes.
- Tester: valida typecheck, lint, unit tests, static suite, build e smoke local.

## Entregue

- `src/modules/auth/real-auth-adapter-contract.ts`: contrato provider-free para
  avaliar provider real antes de qualquer integracao.
- `src/modules/auth/index.ts`: exports publicos do contrato.
- `tests/unit/real-auth-adapter-contract.test.ts`: testes de provider-free,
  candidatos, custo/credenciais, metadata insegura, JWT-only e logs sensiveis.
- `docs/architecture/auth-provider-evaluation.md`: matriz atualizada.
- `docs/architecture/decisions.md`: ADR-0051 registrada.

## Decisao operacional

Clerk fica como hipotese preferida para MVP B2B pela velocidade em
organizacoes, membros, convites e UX Next.js. Supabase Auth fica como
alternativa forte se a plataforma consolidar banco/storage/vector no Supabase.
Auth.js fica como alternativa futura quando controle e reversibilidade valerem
mais que velocidade.

Esta decisao nao autoriza SDK real, conta paga, credencial, middleware real,
trafego real nem dados reais.

## Guardrails fixados

- Sessao precisa ser resolvida no servidor.
- `organizationId` vindo do cliente nao e autoridade.
- Membership e RBAC efetivos pertencem ao dominio Quick Vet.
- Role de provider nao vira autoridade clinica.
- CRMV, RA e vinculo institucional ficam em perfil clinico interno.
- Metadata editavel pelo usuario nao pode autorizar acesso.
- Segredos ficam server-side.
- Logs recebem apenas metadata allow-listed.
- JWT-only fica bloqueado para uso clinico real sem revogacao server-side.

## Riscos cobertos

- Login confundido com permissao clinica.
- Provider role confundido com CRMV/RA/vinculo aprovado.
- Tenant scope derivado do cliente.
- Payload bruto de auth em logs.
- Segredo de provider exposto no frontend.
- Custo ou credencial ativados sem pergunta.

## Proximos passos sem depender do usuario

- Criar `auth-provider-selection` provider-free para selecionar adapter local ou
  unavailable-real-adapter sem instalar SDK real.
- Criar mapeamento seguro de identidade de provider para identidade interna.
- Criar safe metadata especifica para eventos de auth.

## Bloqueios externos

- Escolha final de provider.
- Aprovacao de custo/conta.
- Credenciais reais.
- DPA/legal/LGPD e revisao clinica antes de trafego real.
