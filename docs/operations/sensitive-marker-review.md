# Sensitive Marker Review - Fase 1.10

Data: 2026-05-19

Escopo: revisar as 7 referencias sensiveis retornadas por
`scripts/check-first-commit-readiness.mjs --json` e classificar cada uma como
`ALLOW`, `REVIEW` ou `BLOCK`.

Esta revisao nao remove referencias, nao altera scripts, nao cria commit e nao
substitui uma varredura completa antes do primeiro commit. O checker retornou
`0` achados bloqueantes de segredo de alta confianca e `7` referencias
documentais ou placeholders para revisao.

## Resultado

| # | Arquivo | Linha | Referencia revisada | Motivo | Decisao | Acao recomendada |
|---|---|---:|---|---|---|---|
| 1 | `.env.example` | 5 | URL de banco Postgres local com usuario e senha genericos. | Exemplo local sem host externo, token real ou credencial operacional. | ALLOW | Manter como placeholder. Antes do primeiro commit, confirmar que `.env.example` continua sem valores reais e que `.env` permanece fora do Git. |
| 2 | `docs/architecture/secret-scanning-policy.md` | 37 | Placeholder de chave OpenAI com valor `REPLACE_ME`. | Placeholder inequivoco usado para explicar o que e permitido. | ALLOW | Manter. Nao substituir por chave real em documentacao. |
| 3 | `docs/architecture/secret-scanning-policy.md` | 38 | Placeholder textual de chave OpenAI com valor `your_openai_api_key_here`. | Placeholder textual e claramente nao operacional. | ALLOW | Manter como exemplo permitido. Evitar exemplos com prefixos reais e sufixos longos. |
| 4 | `docs/architecture/stack-analysis.md` | 27 | Nome do provider Clerk em uma lista de opcoes de autenticacao. | Falso positivo do padrao de referencia: a linha menciona o provider de auth, nao uma chave, segredo ou configuracao. | ALLOW | Manter. O checker pode continuar super sensivel para revisar mencoes de providers antes do commit. |
| 5 | `scripts/check-foundation.mjs` | 23 | String sentinela para chave OpenAI com prefixo `sk-`. | String usada pelo proprio check de fundacao para detectar marcadores perigosos. Nao contem chave completa nem valor secreto. | ALLOW | Manter no script. Se scanners externos reclamarem, documentar como assinatura de deteccao e nao como segredo. |
| 6 | `tests/integration/prisma-validation-roadmap.md` | 93 | Comando de exemplo que aponta uma variavel de banco para `quickvet_test` local. | Exemplo de banco local descartavel para teste, precedido por aviso para nunca apontar para producao ou dados clinicos reais. | ALLOW | Manter. Ao transformar em teste real, usar banco descartavel e nunca reutilizar credenciais de ambiente compartilhado. |
| 7 | `tests/security/first-commit-secret-scan.test-plan.md` | 35 | Placeholder de chave OpenAI com valor `REPLACE_ME` em plano de teste. | Caso de teste documentado para provar que placeholders devem ser permitidos. | ALLOW | Manter. Quando o scanner evoluir, preservar esse caso como fixture sintetica permitida. |

## Sumario de decisoes

- ALLOW: 7
- REVIEW: 0
- BLOCK: 0

Nenhum dos 7 achados deve bloquear o primeiro commit por si so. Eles continuam
sendo referencias sensiveis no sentido operacional porque ajudam a calibrar os
checks de segredo, mas nao sao credenciais reais.

## Arquivos alterados

- `docs/operations/sensitive-marker-review.md`

## Riscos pendentes

- A identidade Git ainda precisa ser configurada antes do primeiro commit.
- `npm` e `tsc` ainda precisam ficar disponiveis para checks executaveis.
- A revisao cobre somente os 7 achados retornados pelo checker atual; novos
  arquivos ou alteracoes podem introduzir novos riscos.
- A varredura atual e heuristica e pode nao detectar todo segredo real. Antes
  de publicar ou compartilhar o repositorio, rodar uma revisao completa de
  segredos, dados clinicos reais, arquivos locais e anexos.
- Se alguma credencial real tiver sido copiada em outro local fora desses 7
  achados, ela deve ser removida e rotacionada antes de qualquer commit ou push.
