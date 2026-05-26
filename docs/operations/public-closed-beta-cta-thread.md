# Public Closed Beta CTA Thread

BETA_REQUEST_UI_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Landing vendavel sem provider
Worker: Landing CTA Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Adicionar uma chamada publica para "Solicitar beta fechado" na landing, sem
formulario real, sem checkout publico, sem captura de dados sensiveis e sem
prometer venda automatica.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Landing CTA Builder | Criar componente visual provider-free. |
| Commercial Agent | Garantir posicionamento de beta manual e equipe designada. |
| Security Reviewer | Bloquear captura de dados reais e segredos. |
| Clinical Safety Reviewer | Manter tutor fora do acesso direto e limites clinicos. |
| Tester | Atualizar checks e validar no navegador local. |

## Contrato da secao

Marcador: `BETA_REQUEST_UI_V1`.

A secao deve conter:

- Solicitar beta fechado;
- `MUST_BE_MANUAL`;
- sem formulario real;
- sem checkout publico;
- pagamento manual aprovado;
- equipe designada;
- tutor final nao conversa direto com a IA no modelo inicial.

## Fora de escopo

- formulario de captura de lead;
- envio de e-mail;
- CRM;
- checkout;
- Mercado Pago;
- auth, banco, storage, fila ou auditoria persistente;
- WhatsApp real;
- IA, RAG, FarmacoVet ou resposta clinica real;
- dados reais ou segredos.

## Validacao esperada

- `scripts/check-ui-contracts.mjs`;
- `scripts/check-beta-launch-readiness.mjs`;
- typecheck;
- lint;
- build Next;
- navegador local.
