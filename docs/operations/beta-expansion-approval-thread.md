# Beta Expansion Approval Thread

BETA_EXPANSION_APPROVAL_THREAD_V1

Data: 2026-05-25
Trilha: Commercial Beta Expansion Approval Packet
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Aprovacao de expansao: transformar a revisao do piloto em uma decisao manual
para continuar, pausar, encerrar ou pedir aprovacao para o proximo lote
assistido.

Sem expansao automatica: qualquer proximo passo exige aprovacao explicita e
registro seguro.

Esta trilha impede que uma revisao positiva vire expansao automatica, cobranca,
provider real, dados reais, trafego clinico de producao ou venda publica sem
as aprovacoes correspondentes.

## Contrato

Marcador: `COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1`

Estados permitidos:

- `ready_for_manual_expansion_approval`: somente quando
  `COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1` estiver pronto para revisao manual.
- `blocked_until_pilot_review_ready`: estado padrao enquanto a revisao do
  piloto ainda nao esta pronta.

Mesmo no estado pronto:

- `automaticExpansionAllowed = false`;
- `productionClinicalTrafficAllowed = false`;
- `realProviderActivationAllowed = false`;
- `publicSubscriptionSaleAllowed = false`.

## Trilhas e agentes designados

| Thread | Agente designado | Responsabilidade | Area |
| --- | --- | --- | --- |
| Expansion Architect | Architect | Definir contrato entre revisao do piloto e expansao. | Comercial |
| Expansion Builder | Builder | Implementar builder provider-free e snapshot. | `src/modules/commercial` |
| Expansion UI Builder | Builder | Exibir painel em `/sales`. | `src/app/components` |
| Clinical/Security Reviewer | Clinical Safety + Security | Bloquear dado real, tutor direto, prescricao, diagnostico e provider. | Safety/LGPD |
| Billing Reviewer | Billing Specialist | Bloquear cobranca e Mercado Pago sem aprovacao. | Billing |
| Static Tester | Tester | Amarrar marcadores, unit tests e checks de release. | `tests`, `scripts` |
| Docs Writer | Docs Writer | Registrar decisao, specs e operacao. | `docs`, `specs` |

## Escopo permitido

- Continuar beta assistido sem ampliar escopo.
- Pausar beta para corrigir seguranca, produto ou operacao.
- Encerrar piloto sem converter cliente.
- Pedir aprovacao do usuario para proximo lote manual.
- Pedir aprovacao do usuario para provider sandbox.

## Escopo bloqueado

- Sem expansao automatica.
- Sem assinatura publica self-service.
- Sem checkout, QR Code, Pix copia-e-cola, boleto, cartao ou link real.
- Sem ativacao de Meta, Mercado Pago, OpenAI, storage, banco, fila ou RAG.
- Sem trafego clinico real.
- Sem dado pessoal, clinico, financeiro, arquivo real ou segredo.
- Sem diagnostico definitivo, prescricao autonoma ou uso direto pelo tutor.

## Evidencias exigidas

- Resultado sintetico da revisao do piloto.
- Status de seguranca clinica sem dados brutos.
- Status de incidentes e suporte sem PII.
- Status de billing manual sem dado financeiro.
- Status de termos, privacidade e aviso clinico.
- Lista de aprovadores e pendencias externas.

## Criterio de pronto

Esta trilha fica pronta quando:

1. o contrato aparece no snapshot comercial;
2. `/sales` mostra `BETA_EXPANSION_APPROVAL_UI_V1`;
3. testes cobrem estado bloqueado e estado pronto;
4. checks estaticos validam docs, UI e provider-free;
5. build/export passam;
6. o commit registra que nao houve custo, provider, dado real ou venda publica.
