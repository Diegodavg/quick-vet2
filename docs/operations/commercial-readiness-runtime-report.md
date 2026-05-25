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
- Go/no-go comercial: `LAUNCH_GO_NO_GO_REPORT_V1` exposto no snapshot seguro
  para separar pre-ativacao manual de beta fechado, venda publica e trafego
  clinico de producao.
- Release beta fechado: `CLOSED_BETA_RELEASE_PACKET_V1` documenta o que esta
  liberado para piloto assistido e o que segue bloqueado para venda publica.
- Roteiro comercial: `BETA_SALES_DEMO_SCRIPT_V1` orienta a demonstracao curta
  sem prometer tutor direto, diagnostico definitivo, prescricao autonoma,
  RAG live ou Mercado Pago recorrente.
- Primeiro cliente: `COMMERCIAL_FIRST_CLIENT_GO_NO_GO_PACKET_V1` consolida
  comercial, billing, WhatsApp, suporte, seguranca e seguranca clinica antes
  de liberar qualquer piloto assistido.
- Aceite do piloto: `PILOT_CONSENT_PACKET_V1` controla termos, privacidade,
  LGPD, aviso clinico e consentimento antes do primeiro uso assistido.
- Operacao diaria: `COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1` decide se o piloto
  pode rodar no dia ou fica apenas em demo sintetica.

## Validacoes executadas

- Typecheck completo com TypeScript.
- Suite unitaria: 587 testes, 0 falhas.
- ESLint sem warnings.
- Build Next.js completo.
- Deploy Netlify concluido.
- Verificacao HTTP da landing publica, API comercial e status WhatsApp oficial.

## Decisoes

- A landing comunica beta fechado, planos piloto e limite claro de que Mercado Pago recorrente ainda esta em implantacao.
- O estado `pending_subscription` bloqueia interacoes clinicas, mas preserva billing e historico.
- O endpoint comercial nao expoe segredo e retorna somente status operacional seguro.
- O endpoint comercial agora inclui resumo provider-free de go/no-go, sem
  evidencia bruta, payload de provider, segredo, dado de pagador ou dado
  clinico.
- O beta fechado agora tem pacote de release, gate diario, pausa por incidente
  e rotacao de credenciais como pre-condicoes operacionais.
- O Next.js recebeu `extensionAlias` para empacotar imports TypeScript ESM usados nos contratos provider-free.

## Riscos pendentes

- O numero oficial do WhatsApp precisa estar ativo/conversavel no WhatsApp
  Manager; verificacao por codigo sozinha nao basta para trafego real.
- O app ainda nao tem login real, banco persistente, checkout Mercado Pago recorrente nem trial consumindo uso real.
- Antes de venda publica, rotacionar segredos expostos durante setup e registrar aprovacao juridica/clinica.
