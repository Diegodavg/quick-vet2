# Post-Phase 5 Report - WhatsApp Evolution Middleware Unit Tests

Status: completed and ready for commit.
Owner: coordinator with Evolution Cloud and WhatsApp security/provider threads.
Date: 2026-05-20.

## Objective

Ampliar a suite executavel provider-free para cobrir Evolution Cloud API como
middleware controlado de WhatsApp e reforcar que Baileys permanece somente como
laboratorio, fora de trafego clinico de producao.

## Scope Completed

Esta entrega:

- adicionou fixtures unitarias de normalizacao Evolution Cloud para texto,
  documento/PDF e status de entrega;
- adicionou testes de seguranca para header contratual `x-evolution-signature`;
- verificou que safe logs registram nomes de headers e metadados, nao valores;
- verificou que Evolution Cloud e rejeitado em ambiente de producao enquanto
  nao houver ADR/aprovacao formal;
- verificou que Baileys lab continua `lab_only`, sem aprovacao de producao;
- manteve a entrega sem credenciais, rede, webhook real, Meta, Evolution real,
  Baileys real, banco, storage, filas, IA/RAG, Mercado Pago ou dados reais.

## Threads Executed

| Thread | Responsibility | Result |
| --- | --- | --- |
| Post-F5-A Evolution Cloud Tester | Cobrir normalizacao Evolution Cloud e Baileys lab no contrato provider-free | `tests/unit/whatsapp-evolution-contracts.test.ts` |
| Post-F5-B WhatsApp Security/Provider Tester | Cobrir header contratual, safe log, ambiente de producao e perfis de provider | `tests/unit/whatsapp-security-provider.test.ts` |

## Coverage Added

| Area | Tests |
| --- | --- |
| Evolution Cloud text | payload `MESSAGES_UPSERT` normaliza texto, contato, timestamp, idempotencia estavel e warning de middleware |
| Evolution Cloud media | documento/PDF gera `provider_media_id`, metadados seguros, referencia de midia e safe log sem caption, URL ou nome bruto |
| Evolution Cloud status | status de entrega vira evento nao clinico, sem risco sensivel e sem clinical safety review |
| Evolution Cloud webhook security | header `x-evolution-signature` e exigido no modo de presenca de header; valores nao entram no safe log |
| Production boundary | Evolution Cloud e rejeitado em `production` ate aprovacao formal; fora de producao pode ser exercitado como contrato |
| Baileys lab boundary | perfil e payload continuam marcados como laboratorio/prototipo e fora de trafego clinico de producao |

## Verification

Validacoes executadas com sucesso:

- `npm run test:unit` passou com 82 testes e 82 aprovacoes.
- `npm run check:post-phase-1`;
- `npm run typecheck`;
- `npm run lint`;
- `npm run check`;
- `npm run build`.

## Boundaries Preserved

Esta entrega nao:

- altera comportamento de produto em producao;
- cria rotas, webhooks reais, jobs, migrations ou adapters reais;
- chama APIs externas;
- conecta Meta, Evolution, Baileys, WhatsApp real, Mercado Pago, OpenAI, PubMed,
  embeddings, vector DB, banco, storage, Redis ou observability;
- adiciona dependencias;
- usa dados reais de tutor, animal, profissional, clinica, telefone, pagamento,
  mensagem, documento, exame, audio, imagem, prompt, token ou segredo;
- libera Baileys ou Evolution Cloud para producao.

## Residual Risks

- Estes testes validam contratos e fixtures sinteticas; nao provam o payload real
  de uma conta Evolution configurada.
- A assinatura real de provider ainda precisa de documentacao oficial, segredo
  fora do repositorio e validacao criptografica propria.
- A decisao comercial/juridica de usar Evolution como middleware em producao
  continua bloqueada por ADR e aceite formal de risco.
- Baileys continua inadequado como caminho padrao de producao para um SaaS
  clinico/comercial.

## Recommended Next Steps

1. Expandir variantes de seguranca clinica para frases reais provaveis, ainda
   com fixtures sinteticas.
2. Adicionar casos RAG/FarmacoVet de evidencia fraca, ranking e especies/classes
   de medicamento.
3. Criar testes provider-free para files/admin policies antes de qualquer
   storage real ou painel com dados reais.
4. Manter WhatsApp real bloqueado ate credenciais, webhook publico, segredo,
   tenant mapping e revisao legal/clinica estarem aprovados.
