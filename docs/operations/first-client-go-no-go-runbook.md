# First Client Go/No-Go Runbook

COMMERCIAL_FIRST_CLIENT_GO_NO_GO_PACKET_V1

Data: 2026-05-25

Status: trilha provider-free para decidir se o primeiro cliente beta pode
iniciar piloto assistido.

## Decisao

O primeiro cliente so pode iniciar uso assistido quando todos os gates manuais
estiverem prontos. Este runbook nao libera venda publica, checkout, custo,
provider real, trafego clinico amplo, RAG live, tutor direto, diagnostico
definitivo ou prescricao autonoma.

## Trilhas e agentes

- Comercial: commercial-agent qualifica lead, explica beta fechado e bloqueia
  promessa indevida.
- Billing: billing-specialist confirma trial, preco sob aprovacao e ausencia de
  checkout real.
- Canal WhatsApp - whatsapp-specialist confirma canal oficial ativo ou simulador aceito.
- Suporte: support-lead agenda primeiro uso assistido e revisao.
- Seguranca: security-reviewer verifica segredos, logs e dados sensiveis.
- Seguranca clinica: clinical-safety-reviewer valida limites, emergencia e
  bloqueio de prescricao autonoma.
- Operacao: operator executa o checklist diario e aplica PAUSE_PILOT_FIRST.

## Gates obrigatorios

1. Lead qualificado.
2. Oferta manual pronta.
3. Fechamento manual pronto.
4. Convite manual pronto.
5. Ativacao completa.
6. Handoff pronto.
7. Primeiro uso controlado pronto.
8. Operacao do dia liberada.

## Allowed now

- demo sintetica;
- conversa comercial controlada;
- primeiro uso assistido apenas quando o pacote estiver ready;
- registro de metadados minimizados;
- revisao manual antes de ampliar.

## Blocked always

- venda publica self-service;
- checkout Mercado Pago recorrente;
- custo ou provider real sem ASK_BEFORE_COST;
- producao ou trafego clinico amplo sem ASK_BEFORE_PRODUCTION;
- tutor direto;
- diagnostico definitivo;
- prescricao autonoma;
- RAG cientifico live sem indexacao e revisao clinica.

## Dados proibidos

Nao registrar telefone bruto, nome, e-mail, CPF, CRMV, RA, conversa clinica
real, exame, laudo, audio, imagem, PDF, token, segredo, payload provider, dado
de pagamento, comprovante ou identificador completo.

## Go

Status `ready_for_manual_first_client` permite somente primeiro uso assistido
com equipe designada, suporte acompanhando e revisao agendada.

## No-go

Status `blocked_until_manual_gates_ready` ou
`paused_until_external_or_incident_review` exige pausa. Usar apenas demo
sintetica ate resolver bloqueios.
