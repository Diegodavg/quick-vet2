# Sales Readiness UI Thread

SALES_READINESS_UI_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Prontidao comercial visivel
Worker: Sales UI Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Criar uma tela testavel para o dono do produto abrir e entender:

- se pode vender beta fechado agora;
- por que venda publica automatica ainda esta bloqueada;
- quais gates faltam antes de assinatura self-service;
- que o fluxo inicial e para veterinario ou equipe designada, nao tutor direto;
- que Mercado Pago segue `not_connected`, sem checkout real.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Sales UI Builder | Montar `/sales` com snapshot provider-free existente. |
| Auth Registry Keeper | Registrar rota protegida sem middleware real. |
| Static Contract Tester | Atualizar checks de UI e sales runtime. |
| Docs Writer | Atualizar specs, aceite e task threads. |
| Reviewer | Verificar que nao ha provider, custo, segredo ou promessa comercial indevida. |

## Escopo implementado

- Nova rota `/sales`.
- Navegacao do app com item `Venda`.
- Uso de `buildDefaultCommercialReadinessSnapshot`.
- Cards para beta fechado, venda publica, movimento recomendado e billing.
- Lista de regras de beta, bloqueios publicos, proximas acoes e gates.
- Registro em `AUTH_ROUTE_REGISTRY` com permissao `billing.read`.
- Marcadores em checks provider-free.

## Fora de escopo

- Checkout Mercado Pago real.
- Link de pagamento, Pix, boleto, cartao, preference ou preapproval.
- Banco, auth real, storage, fila ou auditoria persistente.
- WhatsApp real novo ou trafego de cliente.
- IA, RAG, FarmacoVet ou resposta clinica real.
- Dado real de cliente, tutor, animal, pagamento ou segredo.

## Criterio de pronto

- `/sales` renderiza com texto claro de beta fechado manual.
- Venda publica automatica aparece bloqueada.
- A tela diz que tutor nao recebe acesso direto.
- A tela diz Mercado Pago `not_connected` e sem checkout real.
- Checks de UI, sales runtime, auth route drift, testes, typecheck e lint passam.
- Nenhum segredo aparece no diff.
