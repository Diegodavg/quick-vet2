# Pilot Activation Contract Thread

PILOT_ACTIVATION_CONTRACT_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Ativacao manual do primeiro piloto
Worker: Commercial Activation Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Transformar a checklist visual de piloto em contrato provider-free executavel
no snapshot comercial. O objetivo e separar tres estados:

- pode vender beta fechado manual;
- pode ativar primeiro cliente piloto acompanhado;
- continua bloqueado para venda publica, checkout automatico e trafego clinico
  real.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Commercial Builder | Criar contrato `COMMERCIAL_PILOT_ACTIVATION_V1` no modulo comercial. |
| UI Builder | Renderizar o estado do contrato na tela `/sales`. |
| Tester | Cobrir ativacao completa, ativacao pendente e safe summary. |
| Security Reviewer | Garantir ausencia de segredo, provider, dado real e payload sensivel. |
| Clinical Safety Reviewer | Manter pausa obrigatoria para risco clinico ou uso fora do modelo. |
| Docs Writer | Registrar ADR, aceite e trilha operacional. |

## Contrato

Marcador: `COMMERCIAL_PILOT_ACTIVATION_V1`.

O primeiro piloto so pode ser ativado quando todos os passos estiverem
completos:

- cliente qualificado;
- responsavel identificado;
- perfis validados;
- termos aceitos;
- plano beta aprovado;
- WhatsApp ou simulador definido;
- primeiro teste assistido;
- revisao marcada.

Enquanto qualquer etapa estiver pendente, o estado deve permanecer
`PENDING_MANUAL_ACTIVATION`.

Quando todas estiverem completas, o estado pode virar
`READY_MANUAL_ACTIVATION`, mas isso ainda nao autoriza checkout publico,
trafego clinico real de producao, Mercado Pago real, WhatsApp real ou IA/RAG
com dados reais sem os gates externos correspondentes.

## Sinais de pausa

O contrato deve orientar pausa do cliente piloto se aparecer:

- prescricao indevida;
- emergencia minimizada;
- dados de outra organizacao;
- arquivo sensivel publico;
- cobranca sem autorizacao;
- mensagem fora do escopo;
- uso direto pelo tutor.

## Fora de escopo

- cobrar cliente real;
- conectar Mercado Pago;
- chamar WhatsApp oficial;
- chamar OpenAI, RAG, embeddings ou vector DB;
- persistir cliente piloto real;
- armazenar documento, audio, imagem, exame ou conversa real;
- registrar CRMV, RA, tutor, animal, pagamento ou segredo real.

## Criterio de pronto

- Contrato comercial exportado e testado.
- UI `/sales` mostra status, contagem e proxima acao.
- Aceite e ADR atualizados.
- Typecheck, lint, unit tests, build, checks estaticos e navegador local passam.
- Secret scan do diff e staged additions passa.
