# Post-Fase 8 Files Access/Delete Provider-Free Report

Status: documentacao, contratos provider-free e testes concluidos.
Data: 2026-05-20.
Escopo: lifecycle de acesso, download e exclusao de files, sem storage real,
provider real, URL temporaria real, arquivo real ou delecao real.

## Objetivo

Fechar a primeira camada provider-free de acesso/download/exclusao depois do
marco de files/upload provider-free. Esta entrega nao implementa storage,
endpoint, provider, fixture com arquivo real ou fluxo de UI.

## Contratos documentados

- Acesso a metadados exige tenant scope derivado no servidor, ator autorizado,
  consentimento, finalidade, lifecycle valido, retencao vigente e auditoria
  segura.
- Contratos TypeScript foram criados para snapshot de ator, snapshot de arquivo,
  decisao de acesso, contrato futuro de URL temporaria e plano de exclusao de
  derivados.
- Qualquer tentativa cross-tenant de acesso, download ou exclusao deve falhar
  fechada antes de storage, fila, cache, RAG, auditoria detalhada ou provider
  futuro.
- Download permanece provider-free: a saida maxima nesta etapa e o contrato
  `temporary_url_required`, sem gerar, armazenar, logar ou retornar URL real.
- URLs temporarias sao contrato futuro e devem ter TTL curto, escopo por
  recurso, tenant scope, revogacao em exclusao/expiracao/consentimento/permissao
  e ausencia total em logs.
- Exclusao futura deve bloquear novo acesso/download antes de apagar e remover
  arquivo bruto, metadados ativos, jobs, previews, OCR, transcricoes, chunks,
  embeddings, caches, snapshots, referencias de RAG e indices derivados quando
  existirem.
- Safe logs ficam minimizados: ids, action, outcome, reason_code,
  correlation_id e metadados normalizados, sem conteudo clinico, arquivo, URL,
  path interno, nome livre, payload bruto, prompt, resposta, OCR ou transcricao.
- Testes unitarios cobrem mesmo tenant, cross-tenant, ator/organizacao ausente,
  lifecycle bloqueado, URL temporaria futura, plano de exclusao e safe log.

## Fora de escopo confirmado

- Storage real, bucket, S3, Supabase Storage, CDN ou subprocessador.
- URL temporaria real, preview, streaming, download de bytes ou path interno.
- Delecao em provider real.
- OCR, transcricao, analise clinica automatica, embeddings, chunks e RAG de
  arquivo.
- Arquivos reais, dados clinicos reais, fixtures com pacientes ou dumps.
- Testes de integracao, testes e2e, endpoints, UI ou scripts novos.

## Arquivos de responsabilidade desta thread

- `docs/architecture/data-retention-policy.md`
- `docs/architecture/security-and-compliance.md`
- `docs/architecture/decisions.md`
- `specs/features/file-upload.md`
- `specs/acceptance/security-compliance-acceptance.md`
- `docs/reviews/post-phase-8-files-access-security-review.md`
- `docs/operations/execution-log.md`
- `docs/operations/task-threads.md`
- `docs/operations/test-readiness-scorecard.md`

## Riscos residuais

- Ainda falta contrato de endpoint/repository futuro para ligar essas decisoes a
  uma camada de aplicacao.
- O storage provider e subprocessadores ainda dependem de ADR propria.
- Malware scan, EXIF stripping, DLP, preview seguro e incident runbook ainda sao
  bloqueadores antes de arquivos reais.
- Regras de legal hold, exportacao e prazos comerciais por organizacao ainda
  precisam de revisao juridica/DPO.

## Validacao

- `git status --short` executado para conferir working tree.
- `git diff --name-only` executado para conferir arquivos alterados.
- `git diff --check` executado sem erro de whitespace; o Git reportou apenas
  avisos esperados de normalizacao LF/CRLF.
- `rg` executado nos arquivos permitidos para confirmar presenca de termos
  criticos: `temporary_url_required`, URL temporaria, cross-tenant,
  provider-free e sem storage real.
- `node scripts/run-unit-tests.mjs` foi executado pela thread builder com 154
  testes passando.
- `npm run test:unit` passou com 154 testes e 154 aprovacoes.
- `npm run check:post-phase-1` passou.
- `npm run typecheck` passou.
- `npm run lint` passou.
- `npm run check` passou sem bloqueadores; restaram apenas avisos esperados de
  pnpm/yarn ausentes e referencias sensiveis documentais.
- `npm run build` passou.

## Proximos passos recomendados

1. Abrir ADR de storage provider/subprocessadores antes de S3, Supabase Storage,
   CDN ou malware scan real.
2. Definir contrato de endpoint/repository futuro usando esses policies sem
   expor objeto, URL ou credencial em logs.
3. Revisar juridico/DPO para consentimento, retencao, exportacao, exclusao e
   legal hold antes de piloto com dados reais.
