# Review - Tenant Hash in RAG Safe Logs

Data: 2026-05-20

## Resultado

Sem achados bloqueantes no escopo provider-free atual.

## O que foi revisado

- Safe log RAG nao retorna mais `requestId` cru.
- Hashes de request, fonte, documento e evidencia sao gerados somente quando
  existe tenant resolvido.
- `metadataRedacted` contem apenas hash/contagens e nao carrega IDs crus,
  excerpts, findings, chunks ou perguntas.
- Source policy e citations foram mantidas como contratos internos, nao como
  superficies seguras de persistencia.

## Evidencias

- `npm run test:unit` passou com 196 testes.
- `npm run check:post-phase-1` passou.
- `npm run typecheck` passou.
- `npm run lint` passou.
- `npm run check` passou.
- `npm run build` passou.

## Riscos nao bloqueantes

- `sourcePolicy` e `citations` ainda precisam de projecao segura se forem
  exibidas em admin, suporte, export ou audit logs duraveis.
- Billing segue com `providerEventId` e `idempotencyKey` crus em superficies
  safe atuais e deve vir antes de Mercado Pago real.
- Salt material provider-free ainda nao representa segredo de producao.

## Recomendacao

Prosseguir com hashing de billing e, depois, criar projecoes seguras para
source policy/citations antes de conectar revistas cientificas reais,
embeddings, vector DB ou observabilidade.
