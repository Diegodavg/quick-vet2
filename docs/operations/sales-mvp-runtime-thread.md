# Sales MVP Runtime Thread

SALES_MVP_RUNTIME_THREAD_V1

Data: 2026-05-25
Trilha: L2 - Runtime vendavel sem provider pago
Worker: L2 Runtime Worker
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Transformar o minimo vendavel sem provider pago em contrato operacional
verificavel. O foco e permitir beta fechado manual e bloquear qualquer promessa
de venda publica automatica antes de auth, banco, billing real, auditoria
persistente, WhatsApp definitivo e revisao clinica/juridica.

## Escopo de escrita

Arquivos autorizados nesta trilha:

- `docs/operations/sales-mvp-runtime-thread.md`;
- `specs/features/sales-mvp-runtime.md`;
- `specs/acceptance/sales-mvp-runtime-acceptance.md`;
- `tests/static/sales-mvp-runtime-expected.json`;
- `scripts/check-sales-mvp-runtime.mjs`.

Nenhum outro arquivo deve ser alterado por esta trilha.

## Subtrilhas e agentes designados

| Subtrilha | Agente responsavel | Entrega |
| --- | --- | --- |
| L2.1 Contrato comercial | Architect + Docs Writer | Definir beta fechado manual versus venda publica bloqueada |
| L2.2 Gate de acesso | Builder | Especificar acesso por organizacao, perfil e status comercial |
| L2.3 Trial | Tester | Cobrir 7 dias ou 30 mensagens, primeiro limite vence |
| L2.4 Billing provider-free | Billing Builder | Manter Mercado Pago fake, checkout pendente e billing-only |
| L2.5 Historico e auditoria | Security Reviewer | Preservar historico read-only e logs sem dados sensiveis |
| L2.6 Seguranca clinica | Clinical Safety Reviewer | Bloquear IA clinica sem acesso ativo e manter emergencia estatica |
| L2.7 Verificacao | Tester | Criar check no-dependency para documentos e cenarios |

## Decisao operacional

O QuickVet Pro pode ser apresentado comercialmente como beta fechado manual se o
cliente aceitar que:

- o acesso e para veterinario ou equipe designada;
- tutor final nao conversa livremente com a IA nesta oferta inicial;
- pagamento/ativacao podem ser tratados manualmente fora do app;
- Mercado Pago recorrente ainda aparece como `not_connected`;
- o app bloqueia nova clinica sem trial valido ou acesso ativo;
- historico e billing seguem disponiveis para usuarios autorizados;
- qualquer caso grave deve ser encaminhado presencialmente.

Nao esta permitido vender como plataforma publica self-service com checkout
automatico, recorrencia ativa ou IA clinica plenamente produtiva.

## Fluxo runtime minimo

1. Organizacao entra como `lead` ou `beta_invited`.
2. Owner/admin conclui onboarding e perfil/vinculo.
3. Sistema abre `trial_active` ou suporte marca `active_manual`.
4. Toda entrada clinica passa pelo gate antes de IA ou custo.
5. Trial expira no primeiro limite: 7 dias ou 30 mensagens.
6. Estado bloqueado vira billing-only e historico read-only autorizado.
7. `pending_subscription` nao libera clinica ate aprovacao futura.
8. Mercado Pago real permanece desconectado nesta trilha.

## Estados que liberam clinica

- `trial_active`, desde que perfil e safety permitam.
- `active_manual`, somente para beta fechado e usuario autorizado.
- Futuro `active` com provider real, fora desta trilha.

## Estados que bloqueiam clinica

- `lead`;
- `beta_invited`;
- `profile_pending`;
- `trial_expired`;
- `pending_subscription`;
- `past_due`;
- `blocked`;
- `canceled`.

## O que continua acessivel em bloqueio

- Billing/recovery para owner/admin ou papel autorizado.
- Historico em modo leitura quando o usuario pertence a organizacao.
- Aviso estatico de emergencia, sem IA, RAG, transcricao ou custo externo.

## O que nao pode acontecer

- Chamar Mercado Pago real.
- Criar link real de pagamento.
- Registrar segredo ou token.
- Chamar IA/RAG/FarmacoVet quando o gate comercial bloqueia.
- Expor texto clinico bruto ou documento em logs.
- Usar dados de uma organizacao em outra.
- Dizer que ha assinatura recorrente ativa sem provider aprovado.

## Validacao criada

Foi criado um check estatico provider-free:

- `scripts/check-sales-mvp-runtime.mjs`
- `tests/static/sales-mvp-runtime-expected.json`

O check valida:

- arquivos obrigatorios;
- marcadores do contrato;
- estados comerciais;
- cenarios de aceite;
- proibicao de marcadores de segredo;
- ausencia de promessa de provider real nesta fatia.

## UI de prontidao comercial

Rodada complementar criou `/sales` com o marcador `SALES_READINESS_UI_V1`.
A tela consome o snapshot provider-free e mostra:

- `canSellClosedBeta`;
- `LAUNCH_GO_NO_GO_REPORT_V1`;
- `go_closed_beta_manual_pre_activation`;
- beta fechado manual;
- venda publica automatica bloqueada;
- tutor nao recebe acesso direto;
- Mercado Pago `not_connected`;
- sem checkout real;
- gates e proximas acoes antes de venda publica.

Essa UI nao chama API, provider, banco, storage, fila, IA, RAG, WhatsApp real,
checkout ou dado real.

Rodada complementar posterior conectou o relatorio go/no-go ao snapshot
comercial. A API `/api/commercial/readiness` passa a carregar um resumo seguro
do go/no-go com:

- decisao de pre-ativacao manual do beta fechado;
- venda publica self-service falsa;
- trafego clinico de producao falso;
- aprovacoes externas pendentes;
- limites operacionais sem evidencias brutas.

Rodada complementar seguinte criou o contrato
`COMMERCIAL_PILOT_ACTIVATION_V1`. A tela `/sales` passa a mostrar:

- `PENDING_MANUAL_ACTIVATION` quando ainda ha etapa manual pendente;
- `READY_MANUAL_ACTIVATION` somente quando as oito etapas do primeiro piloto
  estao completas;
- contagem de etapas completas;
- proxima acao operacional;
- sinais de pausa para risco clinico, LGPD, cobranca indevida ou uso direto
  pelo tutor.

Esse contrato nao ativa cliente real, nao chama provider, nao cobra, nao
envia WhatsApp real e nao autoriza producao clinica.

Rodada complementar seguinte criou o pacote
`COMMERCIAL_PILOT_HANDOFF_PACKET_V1`. A tela `/sales` passa a mostrar o
handoff minimo antes do primeiro uso assistido:

- suporte;
- aceite manual;
- billing/comercial;
- controle de canal;
- parada clinica;
- revisao de valor.

O pacote lista registros permitidos e dados proibidos. Ele fica bloqueado ate a
ativacao manual estar completa e nao cria cliente real, provider, custo,
cobranca, WhatsApp real ou IA/RAG de producao.

Rodada complementar seguinte criou o roteiro
`COMMERCIAL_PILOT_DEMO_SCRIPT_V1`. A tela `/sales` passa a mostrar uma demo
segura para uso comercial com:

- triagem de recepcao;
- sinal de emergencia;
- limite de diagnostico;
- limite medicamentoso;
- evidencia cientifica;
- bloqueio por assinatura.

O roteiro usa somente cenarios sinteticos e lista promessas proibidas:
diagnostico definitivo, prescricao autonoma, substituicao da consulta,
WhatsApp em producao sem verificacao, Mercado Pago recorrente ativo, RAG live
sem indexacao aprovada e uso direto pelo tutor final.

Rodada complementar seguinte criou `COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1`.
A tela `/sales` passa a explicar a base cientifica planejada com:

- PubMed/MEDLINE;
- PubMed Central;
- NLM Veterinary Science Search;
- WSAVA Global Guidelines;
- AAHA Guidelines;
- Veterinary Guidelines And Consensus;
- Peer-Reviewed Veterinary Journals.

A tela mostra `RAG production false` e separa claims permitidos de claims
proibidos. Isso permite vender a arquitetura baseada em evidencia sem afirmar
que RAG, indexacao, embeddings, citacoes reais ou producao clinica ja estao
ativos.

Rodada complementar seguinte criou `COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1`.
A tela `/sales` passa a orientar qualificacao manual do cliente piloto com:

- cliente ideal;
- perguntas obrigatorias;
- criterios de recusa ou pausa;
- registros manuais permitidos;
- dados proibidos.

O pacote nao cria formulario real, lead real, banco, CRM, provider ou captura
de dados. Ele bloqueia tutor final direto, diagnostico definitivo, prescricao
autonoma, dados reais sem aceite, self-service prematuro e contorno de Meta,
Mercado Pago, LGPD ou revisao clinica.

Rodada complementar seguinte criou `COMMERCIAL_BETA_OFFER_PACKET_V1`. A tela
`/sales` passa a mostrar a oferta beta que pode ser apresentada:

- Beta fechado assistido;
- trial de 7 dias ou 30 mensagens;
- respostas do assistente nao contam contra trial por padrao;
- preco sob aprovacao;
- pagamento real e checkout continuam bloqueados;
- responsabilidades do comprador e claims proibidos.

O pacote permite vender a conversa comercial sem decidir preco, criar checkout,
ligar Mercado Pago, capturar dado financeiro ou prometer producao clinica.

Rodada complementar seguinte criou `COMMERCIAL_BETA_CLOSE_PACKET_V1`. A tela
`/sales` passa a mostrar o fechamento manual do beta:

- qualificacao confirmada;
- oferta apresentada;
- escopo aceito;
- aceite manual confirmado;
- caminho de pagamento confirmado;
- ativacao agendada.

O fechamento depende de qualificacao e oferta prontas. Ele nao cobra, nao cria
cliente real, nao liga provider, nao aceita dados reais e nao libera uso
clinico automaticamente. Qualquer preco, cobranca, checkout, tutor direto,
diagnostico definitivo, prescricao autonoma, provider bloqueado ou risco
juridico/clinico/LGPD interrompe o fechamento.

Rodada complementar seguinte criou `COMMERCIAL_BETA_INVITE_PACKET_V1`. A tela
`/sales` passa a mostrar o convite manual do beta:

- escopo do convite;
- papeis autorizados;
- termos preparados;
- responsavel pela ativacao;
- trial reforcado;
- janela do primeiro uso.

O convite depende de fechamento manual pronto. Ele pode orientar o cliente
piloto, mas nao libera primeiro uso, nao cria cliente real, nao gera link de
pagamento, nao liga WhatsApp/Meta, Mercado Pago, banco, IA ou RAG. Ativacao e
handoff continuam obrigatorios antes de qualquer uso assistido.

O convite deve bloquear assinatura publica self-service, checkout ou Mercado
Pago ativo, WhatsApp oficial sem verificacao, acesso direto ao tutor,
diagnostico definitivo, prescricao autonoma, RAG cientifico live e uso clinico
real antes dos gates.

Rodada complementar seguinte criou
`COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1`. A tela `/sales` passa a
mostrar o gate de primeiro uso controlado:

- convite manual pronto;
- perfil e termos prontos;
- acesso comercial pronto;
- canal e suporte prontos;
- parada de seguranca pronta;
- revisao agendada.

O gate fica `ready_for_controlled_first_use` somente quando convite, ativacao e
handoff estao prontos juntos. Caso contrario fica
`blocked_until_invite_activation_handoff_ready`. Mesmo pronto, o modo permitido
e `assisted_only` e `clinicalProductionTrafficAllowed = false`.

Esse gate bloqueia producao clinica ampla, tutor direto, checkout, cobranca
automatica, WhatsApp amplo sem verificacao, diagnostico definitivo, prescricao
autonoma, RAG live como fonte final, dados reais e segredos.

Rodada complementar seguinte criou
`COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1`. A tela `/sales` passa a mostrar a
revisao manual depois do primeiro uso controlado:

- valor percebido;
- seguranca clinica;
- uso e consumo;
- suporte;
- billing manual;
- decisao de conversao.

O pacote fica `ready_for_manual_pilot_review` somente quando o primeiro uso
controlado esta pronto. Caso contrario fica
`blocked_until_controlled_first_use_ready`. Mesmo pronto, a decisao continua
manual: `automaticConversionAllowed = false`, assinatura publica segue
bloqueada, e qualquer proxima expansao exige aprovacao de preco, billing,
Meta/WhatsApp, juridico, LGPD, clinica, tenant isolation, auditoria e RAG.

Essa revisao registra apenas resultados sinteticos e metadados minimizados. Ela
nao captura dado clinico real, nao cria cliente real, nao cobra, nao liga
provider e nao libera producao.

Rodada complementar seguinte criou
`COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1`. A tela `/sales` passa a
mostrar o gate de aprovacao manual antes de qualquer expansao:

- revisao confirmada;
- aprovacao comercial;
- aprovacao de billing;
- aprovacao de provider;
- governanca de dados;
- clinico e juridico;
- capacidade de suporte;
- decisao de escopo.

O pacote fica `ready_for_manual_expansion_approval` somente quando a revisao
do piloto esta pronta. Caso contrario fica `blocked_until_pilot_review_ready`.
Mesmo pronto, `automaticExpansionAllowed = false`,
`productionClinicalTrafficAllowed = false`,
`realProviderActivationAllowed = false` e
`publicSubscriptionSaleAllowed = false`.

Essa aprovacao permite apenas continuar beta assistido, pausar, encerrar, pedir
aprovacao para proximo lote manual ou pedir aprovacao para provider sandbox.
Ela bloqueia expansao automatica, venda publica self-service, cobranca
recorrente sem aprovacao, provider real, dados reais, trafego clinico de
producao, diagnostico definitivo, prescricao autonoma e uso direto pelo tutor.

## UI de billing manual de beta

Rodada complementar criou `/billing` com o componente
`MANUAL_BETA_BILLING_UI_V1`.

A tela orienta venda piloto paga manual sem provider real e reforca:

- `ASK_BEFORE_COST`;
- Mercado Pago `not_connected`;
- `checkout_url = null`;
- `provider_subscription_id = null`;
- sem checkout real, link de pagamento, QR Code, Pix copia-e-cola, boleto no
  app ou dados de cartao;
- comprovante pendente permanece `pending_subscription` e `billing-only`;
- pagamento manual aprovado nao libera clinica sem acesso ativo, perfil,
  termos, privacidade, aviso clinico e Compliance/Safety.

## Riscos remanescentes

- Esta trilha e contrato/check; nao implementa banco, auth, provider ou UI nova.
- Venda publica ainda depende de auth real, persistencia, Mercado Pago
  recorrente, trial runtime real, auditoria persistente e aprovacoes.
- Numero novo do WhatsApp ainda depende de verificacao da Meta.
- Segredos expostos durante setup anterior precisam ser rotacionados antes de
  producao ampla.

## Proximas trilhas recomendadas

1. L3 - Runtime de acesso comercial em codigo usando estado provider-free.
2. L4 - Auth e organizacao persistente com tenant isolation real.
3. L5 - Trial metering real por organizacao e canal.
4. L6 - Mercado Pago sandbox com credenciais seguras e webhooks idempotentes.
5. L7 - Hardening de logs, auditoria e revisao clinica/juridica.
