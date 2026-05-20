# Review - RAG Safe Projection

Data: 2026-05-20

## Resultado

Sem achados bloqueantes no escopo provider-free atual.

## O que foi revisado

- O pacote interno `RagClinicalCoordinatorPackage` continua disponivel somente
  para coordenacao interna, source policy e compliance.
- A nova projecao segura expõe somente contagens, policy outcome, hashes,
  codigos, severidade, source type, bucket, evidence strength e flags
  booleanas.
- IDs crus de fonte, documento, evidencia e citacao nao aparecem na projecao.
- `SourceReference`, label, titulo, URL, citation string, query terms, pergunta,
  excerpts e findings nao aparecem na projecao.
- Sem `organizationId` confiavel, os hashes sao omitidos e nenhum ID cru e usado
  como fallback.
- O marco nao conectou RAG real, PubMed, revistas cientificas, LLM, embeddings,
  vector DB, banco, storage, endpoint, audit store ou observability provider.

## Evidencias

- `npm run test:unit` passou com 202 testes.
- `npm run check:post-phase-1` passou.
- `npm run typecheck` passou.
- `npm run lint` passou.
- `npm run check` passou.
- `npm run build` passou apos limpar o cache gerado `.next`, que havia falhado
  inicialmente com erro local de readlink em arquivo gerado.

## Riscos nao bloqueantes

- A aplicacao futura precisa impedir que telas, suporte, exportacao ou auditoria
  usem `RagClinicalCoordinatorPackage` diretamente.
- Salt provider-free ainda nao representa segredo de producao.
- Adapters reais de revistas cientificas, embeddings e vector DB ainda precisam
  de decisao tecnica, legal, clinica e de sub-processadores.

## Recomendacao

Prosseguir com ADR de salt production-ready e contratos de repository/endpoint
falsos para consumir apenas projecoes seguras antes de qualquer provider real.
