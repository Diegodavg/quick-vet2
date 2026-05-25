# Commercial readiness runtime report

## Escopo

Publicar uma fatia comercial testavel sem ativar checkout real nem novas cobrancas:

- landing publica de beta fechado;
- contratos de billing/trial para estados de checkout pendente;
- endpoint seguro de prontidao comercial;
- dashboard local alinhado ao status real de venda;
- build e deploy Netlify verificados.

## Status

- Link publico: `https://quick-vet-2.netlify.app/`.
- API comercial publica: `/api/commercial/readiness`.
- WhatsApp oficial: webhook e envio piloto seguem configurados.
- Venda publica automatica: bloqueada ate auth, persistencia, trial real, Mercado Pago recorrente e revisao juridica/clinica.
- Venda beta fechado: permitida com acompanhamento manual.

## Validacoes executadas

- Typecheck completo com TypeScript.
- Suite unitaria: 516 testes, 0 falhas.
- ESLint sem warnings.
- Build Next.js completo.
- Deploy Netlify concluido.
- Verificacao HTTP da landing publica, API comercial e status WhatsApp oficial.

## Decisoes

- A landing comunica beta fechado, planos piloto e limite claro de que Mercado Pago recorrente ainda esta em implantacao.
- O estado `pending_subscription` bloqueia interacoes clinicas, mas preserva billing e historico.
- O endpoint comercial nao expoe segredo e retorna somente status operacional seguro.
- O Next.js recebeu `extensionAlias` para empacotar imports TypeScript ESM usados nos contratos provider-free.

## Riscos pendentes

- O numero novo do WhatsApp ainda depende do codigo SMS da Meta.
- O app ainda nao tem login real, banco persistente, checkout Mercado Pago recorrente nem trial consumindo uso real.
- Antes de venda publica, rotacionar segredos expostos durante setup e registrar aprovacao juridica/clinica.
