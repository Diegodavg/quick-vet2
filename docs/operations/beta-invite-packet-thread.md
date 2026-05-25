# Commercial Beta Invite Packet Thread

Marker: `BETA_INVITE_PACKET_THREAD_V1`

## Objetivo

Criar um pacote provider-free para transformar o fechamento manual do beta em
convite manual controlado, sem ativar cliente real, sem checkout, sem provider,
sem uso clinico automatico e sem dados reais.

## Agentes e threads

| Thread | Agente designado | Responsabilidade |
| --- | --- | --- |
| Invite Architect | Architect | Definir contrato entre fechamento, ativacao e handoff. |
| Commercial Builder | Builder | Criar `COMMERCIAL_BETA_INVITE_PACKET_V1` no snapshot comercial. |
| UI Builder | Builder | Exibir `BETA_INVITE_UI_V1` em `/sales`. |
| Clinical/Security Reviewer | Clinical Safety Reviewer + Security Reviewer | Bloquear claims clinicos, tutor direto, dados reais, pagamento e provider. |
| Tester | Tester | Cobrir contrato, UI markers, checks estaticos e build. |
| Docs Writer | Docs Writer | Registrar ADR, aceite e trilha operacional. |

## Contrato

Convite.

O pacote `COMMERCIAL_BETA_INVITE_PACKET_V1` pode ficar
`ready_for_manual_invite` somente quando `COMMERCIAL_BETA_CLOSE_PACKET_V1`
estiver pronto. Quando fechamento estiver pendente, o pacote deve permanecer
`blocked_until_close_ready`. O convite manual nao libera primeiro uso:
ativacao e handoff podem continuar pendentes e devem aparecer como bloqueios
antes do atendimento assistido.

## Conteudo permitido no convite

- Produto e escopo de beta fechado assistido.
- Uso por veterinario, atendente vinculado, equipe designada ou estudante
  supervisionado.
- Limites clinicos e aviso de nao substituicao da consulta presencial.
- Trial de 7 dias ou 30 mensagens.
- Pagamento manual ou contrato assistido sob aprovacao.
- Proximos passos de termos, onboarding, canal e primeiro teste assistido.

## Claims bloqueados

- Assinatura publica self-service liberada.
- Checkout ou Mercado Pago recorrente ativo.
- WhatsApp oficial liberado sem verificacao.
- Acesso direto para tutor final.
- Diagnostico definitivo ou prescricao autonoma.
- RAG cientifico live ou base completa indexada.
- Uso clinico real antes de ativacao e handoff.

## Dados proibidos

- Nome, telefone, email, CPF, CRMV, RA, documento pessoal ou dado de tutor.
- Dados de pagamento, comprovante, Pix, boleto, cartao, checkout ou pagador.
- Conversa clinica, exame, imagem, audio, PDF, laudo, animal, paciente ou
  arquivo real.
- Token, segredo, provider payload, webhook, callback ou chave de API.
- Link de acesso real ao WhatsApp da IA para tutor final.

## Criterio de pronto

- Contrato exportado por `src/modules/commercial`.
- `/sales` renderiza `BetaInvitePanel`.
- Testes unitarios cobrem pronto e bloqueado.
- Checks estaticos exigem marcadores e proibem provider/segredos.
- Build/export e verificacao visual passam.
- Commit nao contem segredo, dado real ou ativacao de provider.
