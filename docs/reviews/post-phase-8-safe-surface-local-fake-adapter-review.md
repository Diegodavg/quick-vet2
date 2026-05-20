# Review - Safe Surface Local Fake Adapter Plan

Data: 2026-05-20

## Resultado

Sem achados bloqueantes no escopo provider-free.

## O que foi revisado

- O plano de fake local nao recebe payload, DTO, request, response body, linhas
  de auditoria, chunks de RAG, texto clinico ou provider payload.
- O plano aceita somente `SafeSurfaceInMemoryPortPlan`.
- Allow exige `outcome=allow_in_memory_port_plan`.
- Repository fake e endpoint fake permanecem separados por port kind.
- Surface, operation, tenant e correlation sao revalidados.
- Planos adulterados com versao antiga, outcome errado, missing scope ou flags
  runtime/execution verdadeiras sao negados.
- Denials nao ecoam valores inseguros vindos de `requiredActions` forjadas.
- A saida nao cria runtime local, nao cria storage em memoria, nao aceita
  payload, nao retorna payload, nao persiste, nao escreve, nao executa rota e
  nao cria response body.

## Evidencias

- `node scripts/run-unit-tests.mjs` passou com 264 testes.
- Explorer e reviewer apontaram os riscos principais: pseudo-persistencia,
  tenant leak, provider drift, bypass clinico e eco de dados.
- Testes cobrem happy paths, todas as operation families, missing/denied plan,
  wrong port/surface/operation, objetos forjados e ausencia de eco.

## Riscos nao bloqueantes

- O modulo ainda nao implementa runtime fake local.
- Um futuro runtime fake deve aceitar somente
  `allow_local_fake_adapter_plan`.
- Integracoes reais continuam dependendo de gates, credenciais, revisao LGPD,
  juridica e clinica.

## Recomendacao

Prosseguir para static checks de import/runtime ou para um runtime fake local
provider-free sob nova ADR. Mercado Pago, WhatsApp, storage, banco,
observabilidade, suporte real, LLM, embeddings e vector DB seguem fora do
runtime.
