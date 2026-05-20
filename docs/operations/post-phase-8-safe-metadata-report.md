# Post-Phase 8 Safe Metadata Central Helper Report

Date: 2026-05-20
Owner: main-coordination-thread
Status: provider-free code, test and documentation milestone.

## Objective

Criar o primeiro slice do helper central de redaction e allow-list de metadados
sensiveis antes de qualquer audit store, observability sink, suporte real,
export real, storage, WhatsApp, Mercado Pago, LLM, embeddings, vector DB ou dado
real.

## Scope Completed

Esta rodada adicionou:

- helper compartilhado em `src/modules/core/safe-metadata.ts`;
- boundary provider-free explicito para metadados seguros;
- corpus central de marcadores proibidos para chaves sensiveis;
- normalizacao deterministica de valores escalares;
- redacao deterministica de strings longas, URLs, tokens e valores com formato
  de assinatura;
- `redactSafeMetadata`, `createSafeMetadata`, `mergeSafeMetadata`,
  `isSafeMetadataAllowedKey` e `isForbiddenSafeMetadataKey`;
- integracao inicial de `src/modules/audit/audit-policy.ts` com o helper;
- testes unitarios do helper e regressao de auditoria;
- arquitetura, ADR, acceptance, scorecard, execution log, task thread e review.

## Boundaries Preserved

Esta rodada nao criou:

- endpoint real;
- audit store real;
- observability sink real;
- suporte real;
- export real;
- storage real;
- banco real;
- fila real;
- provider real;
- WhatsApp, Mercado Pago, LLM, embeddings ou vector DB;
- dados reais de tutor, animal, profissional, pagamento, arquivo, prompt,
  mensagem, laudo, exame ou auditoria;
- segredo, token, chave privada, payload bruto ou URL assinada.

## Contract Delta

| Area | Provider-free decision | Future alignment needed |
| --- | --- | --- |
| Helper central | Um perfil allow-list decide chaves permitidas e remove/redige o resto. | Admin/support/audit-read adoption foi concluida em marco posterior; falta hash tenant-scoped e cursor binding. |
| Chaves proibidas | Corpus central bloqueia raw, clinical, prompt, payment, file, URL, provider payload, token, secret, cookie e similares. | Evoluir para registry versionado por modulo antes de observability/export. |
| Valores perigosos | URL, bearer token, assinatura e private-key-like strings sao redigidos mesmo em chave permitida. | Adicionar testes com hashes escopados, base64 e object-key patterns. |
| Auditoria | `audit-policy` usa o helper central preservando allow-list e contratos existentes. | Adotar read-time re-redaction por familia de evento quando houver audit store. |
| Merge seguro | `mergeSafeMetadata` reaplica perfil e nao reintroduz campos perigosos. | Substituir novos merges locais por perfis centrais sempre que surgirem. |

## Verification

Validacao final desta rodada passou antes do commit:

- `npm run test:unit` passou com 178 testes;
- `npm run check:post-phase-1` passou;
- `npm run typecheck` passou;
- `npm run lint` passou;
- `npm run check` passou;
- `npm run build` passou;
- `git diff --check` passou.

## Risks

- Admin projection, support/export e futuras leituras persistidas foram
  migrados em marco posterior; o risco remanescente e hash/cursor/provider
  bypass em futuras camadas de endpoint/repositorio.
- O helper atual redige por marcadores simples; futuras regras de hash
  tenant-scoped e object-key/base64 precisam de testes dedicados.
- Uma camada futura de endpoint/repositorio pode tentar bypassar o helper se a
  arquitetura nao for aplicada como contrato obrigatorio.
- Observabilidade externa e exportacao continuam bloqueadas ate revisao LGPD,
  DPA/subprocessador, retencao e testes de vazamento.

## Next Steps

1. Definir hash escopado por tenant para ids persistiveis e referencias de
   suporte/provider/file/source.
2. Definir cursor signing/context binding antes de endpoint de audit read.
3. Criar testes de hash escopado, base64, object key e cross-tenant denial.
4. Manter qualquer sink real bloqueado ate revisao LGPD e teste de vazamento.
