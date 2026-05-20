# Review - Safe Surface DTO Schemas Slice 2

Data: 2026-05-20

## Resultado

Sem achados bloqueantes apos a correcao do `supportTicketId` aninhado.

## O que foi revisado

- DTO evaluator segue provider-free e sem banco, Prisma, auth, API externa,
  storage, fila, rede, provider, LLM, embeddings ou vector DB.
- Billing, files, WhatsApp e admin support agora possuem schemas explicitos.
- Tenant scope e correlation id continuam obrigatorios antes de `allow_dto`.
- DTOs permitem apenas metadata minimizada: counts, booleans, enums, status,
  outcome, presence flags e hashes tenant-scoped.
- Valores e chaves perigosas nao sao ecoados em decisoes negadas.
- Runtime flags verdadeiras seguem negadas em qualquer profundidade.

## Evidencias

- `npm run test:unit` passou com 239 testes.
- A primeira execucao falhou ao aceitar `supportTicketId` bruto dentro de
  `metadataRedacted` de suporte.
- O deny-list agora bloqueia `supportTicketId` e `ticketId`.
- Os reviewers paralelos recomendaram exatamente o recorte implementado:
  bloquear pagamento bruto, arquivo bruto, WhatsApp bruto, suporte bruto e
  qualquer canal lateral de tenant.

## Riscos nao bloqueantes

- DTO schema nao e autorizacao de runtime.
- A proxima fronteira deve compor DTO decision, safe surface contract e fake
  adapter plan antes de qualquer in-memory port.
- Integracoes reais ainda dependem de credenciais, ADRs de provider,
  configuracao de secrets, revisao LGPD/juridica e revisao clinica.

## Recomendacao

Prosseguir com o contrato composto provider-free. Manter Mercado Pago, WhatsApp,
storage, banco, observabilidade, suporte real, LLM, embeddings e vector DB fora
do escopo ate que o gate composto esteja passando.
