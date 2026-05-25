# Commercial Beta Assisted Activation Thread

Marker: `BETA_ASSISTED_ACTIVATION_THREAD_V1`

## Objetivo

Criar um gate provider-free para primeiro uso controlado do cliente piloto,
consumindo convite, checklist de ativacao e handoff. O gate nao cria cliente
real, nao ativa provider, nao cobra, nao libera tutor direto e nao permite
producao clinica ampla.

## Agentes e threads

| Thread | Agente designado | Responsabilidade |
| --- | --- | --- |
| Activation Architect | Architect | Definir contrato composto entre convite, ativacao e handoff. |
| Commercial Builder | Builder | Criar `COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1`. |
| UI Builder | Builder | Exibir `BETA_ASSISTED_ACTIVATION_UI_V1` em `/sales`. |
| Clinical/Security Reviewer | Clinical Safety Reviewer + Security Reviewer | Bloquear tutor direto, prescricao, diagnostico, dado real, provider e segredo. |
| Tester | Tester | Cobrir pronto, bloqueado, markers UI e checks estaticos. |
| Docs Writer | Docs Writer | Registrar ADR, aceite e trilha operacional. |

## Contrato

O pacote `COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1` fica
`ready_for_controlled_first_use` somente quando:

- `COMMERCIAL_BETA_INVITE_PACKET_V1` pode enviar convite manual;
- `COMMERCIAL_PILOT_ACTIVATION_V1` esta completo;
- `COMMERCIAL_PILOT_HANDOFF_PACKET_V1` pode iniciar piloto assistido.

Caso qualquer fonte esteja pendente, o pacote fica
`blocked_until_invite_activation_handoff_ready`.

## Escopo permitido

- Primeiro uso assistido com suporte interno.
- Simulador local ou canal aprovado manualmente.
- Cenarios sinteticos ou dados autorizados de baixo risco.
- Triagem operacional para equipe profissional designada.
- Bloqueio de nova interacao clinica se trial ou acesso estiverem vencidos.

## Escopo bloqueado

- Producao clinica ampla.
- Atendimento direto ao tutor final.
- Checkout ou cobranca automatica.
- WhatsApp oficial amplo sem verificacao e aprovacao.
- Diagnostico definitivo.
- Prescricao autonoma.
- RAG cientifico live como fonte clinica final.

## Checklist do operador

- Confirmar usuario profissional autorizado.
- Confirmar aceite de termos, privacidade e aviso clinico.
- Confirmar trial ou acesso comercial manual.
- Confirmar canal e responsavel de suporte.
- Confirmar sinais de emergencia e regra de encaminhamento presencial.
- Confirmar que nenhum dado real sensivel sera usado sem aprovacao.

## Criterio de pronto

- Contrato exportado por `src/modules/commercial`.
- `/sales` renderiza `BetaAssistedActivationPanel`.
- Testes unitarios cobrem pronto e bloqueado.
- Checks estaticos exigem marcadores provider-free.
- Build/export e verificacao visual passam.
- Commit nao contem segredo, dado real, provider, custo ou cliente real.
