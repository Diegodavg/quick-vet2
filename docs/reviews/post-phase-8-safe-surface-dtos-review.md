# Review - Safe Surface DTO Schemas

Data: 2026-05-20

## Resultado

Sem achados bloqueantes no escopo provider-free atual.

## O que foi revisado

- O DTO evaluator e provider-free e nao chama banco, Prisma, auth, API externa,
  storage, fila, rede, provider, LLM, embeddings ou vector DB.
- Tenant scope e correlation id sao obrigatorios antes de aceitar DTO.
- O primeiro slice cobre somente superficies com payload positivo ou projecao
  segura clara.
- Superficies ainda sem schema ficam bloqueadas.
- Runtime flags verdadeiras falham em qualquer profundidade.
- Raw clinical content, provider payload, prompt, URL, segredo, pagamento e raw
  source/reference sao bloqueados por chave ou valor.
- Decisoes nao retornam payload, unknown keys, required keys ou valores
  inseguros.

## Evidencias

- `npm run test:unit` passou com 235 testes.
- `npm run check:post-phase-1` passou.
- `npm run typecheck` passou.
- `npm run lint` passou.
- `npm run check` passou.
- `npm run build` passou.
- DTO Explorer recomendou o mesmo primeiro slice implementado.
- Clinical/Security Reviewer recomendou tenant/correlation obrigatorios, RAG
  seguro por hashes/contagens/codigos e bloqueio de provider payload.

## Riscos nao bloqueantes

- Faltam schemas para billing, files, WhatsApp e support metadata.
- DTO schemas atuais sao gates provider-free; nao devem ser tratados como
  autorizacao para banco, rota, exportacao, suporte ou observabilidade real.
- In-memory ports devem exigir safe surface decision, DTO decision e adapter
  plan antes de qualquer runtime real.

## Recomendacao

Prosseguir com a segunda fatia de DTOs para billing, files, WhatsApp e support
metadata. Manter Mercado Pago, WhatsApp, storage, banco, observabilidade, LLM e
RAG real fora do escopo ate gates de integracao especificos.
