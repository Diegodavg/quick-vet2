# Beta Pilot Review Thread

BETA_PILOT_REVIEW_THREAD_V1

Data: 2026-05-25
Trilha: Commercial Beta Pilot Review Packet
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Decisao manual: nenhuma conversao automatica, cobranca ou ampliacao acontece a
partir desta revisao sem aprovacao explicita.

Criar uma etapa verificavel de revisao manual depois do primeiro uso controlado
do beta. A revisao mede valor, seguranca, uso, suporte e billing antes de
qualquer decisao de conversao, ampliacao de escopo, cobranca automatica ou
ativacao de provider.

## Contrato

Marcador: `COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1`

Estados permitidos:

- `ready_for_manual_pilot_review`: somente quando o primeiro uso controlado do
  pacote `COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1` estiver pronto.
- `blocked_until_controlled_first_use_ready`: estado padrao quando o primeiro
  uso controlado ainda nao pode ocorrer.

Mesmo no estado pronto:

- `automaticConversionAllowed = false`;
- assinatura publica permanece bloqueada;
- WhatsApp amplo, checkout, Mercado Pago, IA/RAG de producao e dados reais
  continuam fora do escopo;
- qualquer expansao exige aprovacao manual.

## Trilhas e agentes designados

| Thread | Agente designado | Responsabilidade | Area |
| --- | --- | --- | --- |
| Review Architect | Architect | Definir contrato entre primeiro uso controlado e revisao. | Comercial |
| Review Builder | Builder | Implementar builder provider-free e snapshot. | `src/modules/commercial` |
| Review UI Builder | Builder | Exibir painel em `/sales`. | `src/app/components` |
| Clinical/Security Reviewer | Clinical Safety + Security | Bloquear claims clinicos, dados reais, tutor direto e segredos. | Safety/LGPD |
| Static Tester | Tester | Amarrar marcadores, unit tests e checks de release. | `tests`, `scripts` |
| Docs Writer | Docs Writer | Registrar decisao, specs e operacao. | `docs`, `specs` |

## Escopo permitido

- Revisar valor percebido por equipe profissional.
- Revisar incidentes de seguranca clinica, LGPD, billing e suporte.
- Registrar somente resultados sinteticos e metadados minimizados.
- Decidir manualmente entre continuar, pausar, encerrar ou pedir aprovacao para
  proxima expansao.

## Escopo bloqueado

- Sem conversao automatica.
- Sem assinatura publica self-service.
- Sem checkout, QR Code, Pix copia-e-cola, boleto, cartao ou link real.
- Sem WhatsApp amplo ou numero novo em producao sem Meta liberada.
- Sem RAG cientifico live como fonte clinica final.
- Sem diagnostico definitivo ou prescricao autonoma.
- Sem uso direto pelo tutor final.
- Sem dado pessoal, dado clinico, arquivo, exame, audio, imagem, PDF, token ou
  segredo.

## Criterio de pronto

Esta trilha fica pronta quando:

1. o contrato aparece no snapshot comercial;
2. `/sales` mostra o painel `BETA_PILOT_REVIEW_UI_V1`;
3. os testes unitarios cobrem estado bloqueado e estado pronto;
4. checks estaticos validam docs, UI e ausencia de provider real;
5. build/export passam;
6. o commit registra que nao houve custo, provider, dado real ou venda publica.
