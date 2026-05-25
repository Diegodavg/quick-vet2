# Pilot Daily Operations Runbook

PILOT_DAILY_OPS_RUNBOOK_V1

Data: 2026-05-25

Status: provider-free, sem CRM, sem suporte externo e sem dados reais.

## Objetivo

Definir o controle diario para decidir se um cliente beta pode usar o Quick Vet
2 naquele dia. O contrato associado e
`COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1`.

## Estados

- `ready_for_daily_pilot`: todos os checks diarios estao prontos.
- `blocked_until_daily_checks_ready`: falta suporte, canal, numero ativo,
  rotacao de credenciais ou primeiro uso assistido.
- `paused_until_incident_review`: existe incidente aberto e a regra e
  `PAUSE_PILOT_FIRST`.

## Checks diarios

Antes de liberar o uso acompanhado do dia:

- suporte responsavel definido;
- canal WhatsApp oficial ativo ou simulador aceito;
- numero oficial confirmado como ativo no WhatsApp quando o canal real for
  usado;
- credenciais expostas rotacionadas antes de trafego real;
- nenhum incidente aberto exigindo revisao;
- cliente ciente de limites clinicos e uso por equipe designada.

## Permitido hoje

Somente quando `ready_for_daily_pilot`:

- demo sintetica com equipe designada;
- primeiro uso assistido com cenarios aprovados;
- registro operacional minimizado;
- revisao diaria de suporte.

## Bloqueado hoje

Bloquear piloto e usar apenas demo sintetica se houver:

- `PAUSE_PILOT_FIRST`;
- `INCIDENT_REVIEW_REQUIRED`;
- `EXPOSED_SECRET_ROTATION_REQUIRED`;
- `VERIFIED_NOT_ACTIVE`;
- trial vencido com interacao clinica liberada;
- tutor final tentando usar a IA diretamente.

## Dados proibidos

Nunca registrar no controle diario:

- telefone bruto de tutor, cliente ou profissional;
- texto clinico bruto;
- arquivo, audio, imagem, PDF, exame ou laudo real;
- token, secret, header ou payload de provider;
- dado de pagamento ou comprovante;
- identificador completo de documento profissional.
