# Post-Phase 8 Audit Read Provider-Free Report

Date: 2026-05-20
Owner: audit-read-docs-security-thread
Status: provider-free code, test and documentation milestone.

## Objective

Criar e documentar o proximo marco provider-free de audit read para filtros
tenant-safe, paginacao, projection redigida, suporte interno wrong-scope e
limites de export, sem criar runtime real ou depender de provider.

## Scope Completed

Esta rodada adicionou contratos TypeScript, testes unitarios e documentacao de
audit read para exigir:

- tenant scope derivado server-side antes de qualquer filtro;
- filtros por allow-list que apenas reduzem o conjunto tenant-scoped;
- paginacao com default seguro, maximo de politica e cursor/offset preso ao
  contexto de ator, tenant, filtros, sort e correlation;
- projection redigida por allow-list e redaction profile por familia de evento;
- falha fechada para familia de evento, metadata key ou redaction profile
  desconhecidos;
- suporte interno negado antes de planejar linhas quando o grant estiver
  wrong-tenant, wrong-scope, expirado, fechado, sem expiracao valida ou sem
  autorizacao exigida;
- leitura sem limite, janela total ou page walking excessivo tratado como
  tentativa de export;
- export futuro mantido como manifesto/contrato redigido.

## Boundaries Preserved

Esta thread nao criou:

- endpoint real;
- audit store real;
- provider real;
- storage real;
- suporte real;
- sessao real de suporte;
- arquivo, object key, signed URL, download URL, byte stream ou job real;
- dado real de tutor, animal, profissional, pagamento, arquivo, mensagem ou
  auditoria;
- consulta real, projection real de dados persistidos ou mudanca de runtime
  provider-backed.

## Contract Delta

| Area | Provider-free decision | Future alignment needed |
| --- | --- | --- |
| Tenant-safe filters | Tenant scope vem antes e filtros so estreitam o conjunto. | Ampliar edge cases para target e scope quando houver repositorio fake. |
| Pagination | Toda leitura e limitada, ordenada e bloqueia page walking excessivo. | Adicionar cursor assinado/vinculado antes de endpoint real. |
| Projection redaction | Output e allow-list e read-time redaction revalida metadata. | Criar helper central de allow-list/redaction antes de audit store ou endpoint. |
| Support wrong-scope | Grant sem `audit.read_redacted`, sem expiracao valida ou fora da familia permitida nega antes de linhas. | Testar grants fechados, wrong-tenant e missing authorization adicionais. |
| Export limits | Audit read nao vira export; page walking excessivo fica no manifesto futuro. | Testar export manifest redigido sem arquivo/storage. |

## Risks

- Codigo futuro pode aplicar filtros antes de tenant scope se o contrato nao for
  convertido em policy/helper.
- Cursor ou offset pode vazar contexto se nao carregar tenant, filtros, sort e
  ator.
- Projection pode vazar metadata sensivel se depender apenas de redaction no
  momento da escrita.
- Suporte interno pode virar acesso amplo se `scope` for interpretado como texto
  livre em vez de capability allow-list.
- Audit read pode virar export implicito por page walking ou janela sem limite.

## Verification

Verificacao de coordenacao antes do commit:

- `npm run test:unit` passou com 170 testes e 170 aprovacoes;
- `npm run check:post-phase-1` passou;
- `npm run typecheck` passou;
- `npm run lint` passou;
- `npm run check` passou;
- `npm run build` passou;
- `git diff --check` passou.

## Next Steps

1. Criar helper central de redaction/allow-list antes de endpoint, audit store,
   suporte real, storage ou export real.
2. Adicionar cursor assinado/vinculado ao contexto antes de endpoint real.
3. Ampliar testes para support grant fechado, wrong-tenant e missing
   authorization.
4. Criar testes para manifesto futuro redigido sem
   arquivo, URL, provider job ou storage.
