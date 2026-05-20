# Review - Tenant Hash and Audit Cursor

Data: 2026-05-20

## Resultado

Sem achados bloqueantes no escopo provider-free atual.

## O que foi revisado

- Hash tenant-scoped nao retorna referencia bruta nem salt material.
- Helper falha fechado para entradas ausentes ou inseguras.
- Fingerprints estruturados sao usados apenas para contratos internos
  determinicos.
- Cursor de audit read e validado contra tenant, ator, correlation id, filtros,
  projection e order.
- Cursor bruto nao aparece em query contract, metadata, decision ou testes de
  regressao.
- Cursor malformado/context-mismatched falha antes de query/projection.

## Evidencias

- Testes unitarios cobrem 196 casos no total.
- Novos testes cobrem separacao por tenant/kind/salt, rejeicao de URL/token,
  payload/texto clinico/free-text/base64 grande, cursor valido, cursor
  malformado e cursor reutilizado fora de contexto.
- `typecheck` passou sem erro.

## Riscos nao bloqueantes

- Salt production-ready, storage seguro, rotacao e assinatura final de cursor
  ainda precisam de ADR antes de endpoint real.
- Demais superficies ainda podem manter ids tecnicos em contratos internos ate
  o helper ser adotado modulo por modulo.
- Nao ha teste de integracao porque ainda nao existe audit repository/database
  real neste escopo.

## Recomendacao

Prosseguir com adocao incremental do helper nos modulos WhatsApp, files,
support, RAG e billing antes de conectar providers ou persistencia real.
