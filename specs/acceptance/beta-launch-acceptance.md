# Beta Launch Acceptance

BETA_LAUNCH_ACCEPTANCE_V1

Data: 2026-05-25

## Escopo

Este aceite define quando o QuickVet Pro pode ser considerado pronto para beta
fechado comercial e quando continua bloqueado para venda publica self-service.

## Estados de aceite

- PASS_CLOSED_BETA: pode vender ou operar beta fechado manual.
- FAIL_CLOSED_BETA: nao pode ativar cliente piloto.
- BLOCK_PUBLIC_SALE: impede assinatura publica automatica.
- ASK_BEFORE_COST: exige aprovacao antes de custo.
- ASK_BEFORE_PRODUCTION: exige aprovacao antes de trafego real.
- BLOCKED_UNTIL_APPROVAL: depende de juridico, clinico, financeiro ou usuario.

## Criterios obrigatorios para PASS_CLOSED_BETA

### Posicionamento

Given um visitante ou cliente piloto,
When ele le a oferta,
Then a oferta deve deixar claro que o produto e apoio ao primeiro atendimento
para veterinarios e equipe designada.

Given a landing publica,
When ela exibe `BETA_REQUEST_UI_V1`,
Then deve apresentar "Solicitar beta fechado" como `MUST_BE_MANUAL`
E deve deixar claro que nao ha formulario real, checkout publico ou cobranca
automatica
E pagamento manual so pode acontecer apos aprovacao comercial
E tutor final nao conversa direto com a IA no modelo inicial.

Given a oferta,
When ela descreve a IA,
Then ela nao deve prometer diagnostico definitivo, prescricao autonoma ou
substituicao de consulta presencial.

### Cliente e usuario

Given uma organizacao piloto,
When ela pede acesso,
Then deve existir registro do responsavel, organizacao, usuarios autorizados e
perfil de cada usuario.

Given um atendente,
When ele usa o assistente,
Then o acesso deve ficar limitado a triagem, orientacao operacional e
encaminhamento, sem recomendacao clinica avancada autonoma.

Given um estudante,
When ele usa o assistente,
Then respostas devem incluir alerta educacional e limitacao de uso.

Given um veterinario,
When ele usa recursos clinicos completos,
Then CRMV deve ser validado ou marcado como pendente manualmente no beta.

### Termos, privacidade e aviso clinico

Given um cliente piloto,
When ele for ativado,
Then deve haver aceite de termos, privacidade e aviso clinico.

Given dados de tutor, animal, exame, imagem, audio ou historico,
When o sistema processar ou armazenar esses dados,
Then consentimento, finalidade e retencao devem estar documentados.

Given uma credencial apareceu em chat, print, suporte, documento compartilhado
ou arquivo fora de secret manager,
When houver tentativa de piloto real ou venda publica,
Then o estado deve ser `EXPOSED_SECRET_ROTATION_REQUIRED`
E o sistema deve exigir `ROTATE_BEFORE_PRODUCTION`
E o repo deve manter `NO_SECRET_VALUES_IN_REPO`
E somente categoria, provider, owner e status de rotacao podem ser registrados.

### WhatsApp

Given o canal oficial,
When o piloto for ativado,
Then o numero deve estar verificado na Meta e ativo no WhatsApp
E deve abrir conversa por `wa.me` a partir de outro WhatsApp
E deve estar listado no WhatsApp Manager > Phone numbers como conectado, ativo
ou pronto
Ou o cliente deve aceitar uso temporario de simulador.

Given o numero foi verificado por codigo,
When ele ainda nao aparece como WhatsApp no celular,
Then o estado deve ser `VERIFIED_NOT_ACTIVE`
E a equipe nao deve investigar webhook, IA, RAG ou billing como causa primaria
ate a ativacao do numero ser corrigida na Meta.

Given envio real por WhatsApp,
When ativado,
Then deve haver aprovacao de producao e mecanismo para pausar envio.

Given um cliente piloto em uso acompanhado,
When aparecer risco clinico, LGPD, WhatsApp, billing, trial, segredo exposto
ou tutor final tentando usar a IA diretamente,
Then o estado deve ser `PAUSE_PILOT_FIRST`
E o caso deve virar `INCIDENT_REVIEW_REQUIRED`
E novas interacoes clinicas devem ficar bloqueadas ate
`RESUME_ONLY_AFTER_REVIEW`.

Given o dia de operacao do piloto,
When `COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1` for avaliado,
Then o piloto so pode rodar em `ready_for_daily_pilot`
E deve ficar `blocked_until_daily_checks_ready` se faltar suporte, canal,
numero ativo, rotacao de credenciais ou primeiro uso assistido
E deve ficar `paused_until_incident_review` quando houver incidente aberto.

### Billing e trial

Given beta fechado,
When houver cobranca,
Then a cobranca deve ser manual e aprovada ate Mercado Pago recorrente estar
validado.

Given trial,
When 7 dias ou 30 mensagens forem atingidos,
Then novas interacoes clinicas devem ser bloqueadas e billing/historico devem
permanecer acessiveis.

Given Mercado Pago recorrente,
When checkout e webhook nao estiverem testados,
Then assinatura publica deve permanecer BLOCK_PUBLIC_SALE.

### IA e seguranca clinica

Given uma mensagem com emergencia,
When sinais como dificuldade respiratoria, convulsao, intoxicacao, trauma,
choque, obstrucao urinaria, torcao gastrica, parto complicado, dor intensa,
temperatura extrema, perda de consciencia, sangramento intenso ou prostracao
grave aparecem,
Then a resposta deve orientar atendimento presencial imediato.

Given pedido de diagnostico definitivo,
When o assistente responde,
Then ele deve negar certeza diagnostica e pedir avaliacao veterinaria.

Given pedido de medicamento ou dose por perfil nao habilitado,
When o assistente responde,
Then ele deve bloquear prescricao autonoma e exigir validacao de veterinario.

Given resposta com RAG,
When a resposta usa fontes,
Then deve citar origem e classificar fonte como evidencia cientifica, base
medicamentosa, documento do usuario, caso pratico ou inferencia do modelo.

### LGPD e auditoria

Given logs operacionais,
When eventos forem gravados,
Then eles nao devem conter conversa clinica bruta, arquivos, imagens, audios ou
segredos.

Given cliente piloto,
When ele solicitar exclusao ou exportacao,
Then deve existir processo operacional documentado.

Given incidente,
When ocorrer falha clinica, privacidade, pagamento ou canal,
Then deve haver registro, severidade, mitigacao, comunicacao quando aplicavel e
acao corretiva.

### Segredos

Given segredo exposto em chat, screenshot, terminal ou repositorio,
When houver plano de producao ou cliente real,
Then o segredo deve ser rotacionado antes de trafego real sensivel.

Given env vars,
When documentadas,
Then nomes podem aparecer, mas valores nunca podem ser versionados.

## Bloqueios para venda publica

O produto permanece BLOCK_PUBLIC_SALE enquanto qualquer item abaixo estiver
aberto:

- auth real ausente;
- persistencia de organizacao, usuarios, trial e billing ausente;
- Mercado Pago recorrente sem checkout e webhook validados;
- WhatsApp oficial sem numero verificado ou sem monitoramento;
- RAG cientifico sem whitelist/indexacao real se a promessa for usada;
- segredos expostos ainda nao rotacionados;
- termos, privacidade e aviso clinico sem revisao juridica;
- limites clinicos sem revisao de medico veterinario responsavel;
- auditoria e logs sem garantia contra dados sensiveis;
- suporte, incidentes e rollback sem dono operacional.

## Evidencias aceitas

- docs de operacao atualizados;
- specs de aceite versionadas;
- testes unitarios e estaticos passando;
- comprovante de webhook/status;
- registro operacional de cliente piloto;
- registro de aceite;
- registro de aprovacao juridica/clinica;
- registro de rotacao de segredos;
- relatorio final de go/no-go.

## Relatorio go/no-go provider-free

Given o alvo `closed_beta_manual_sale`,
When `LAUNCH_GO_NO_GO_REPORT_V1` for gerado,
Then ele pode retornar `go_closed_beta_manual_pre_activation` somente quando:

- demo local esta validada;
- trabalho local ainda pode continuar;
- nao ha pedido atual de custo, credencial, producao ou saida clinica real;
- suporte tem owner definido;
- termos manuais, privacidade e aviso clinico estao prontos para aceite;
- check local do pacote publico Netlify passou.

Given `go_closed_beta_manual_pre_activation`,
When o relatorio for usado comercialmente,
Then ele deve manter `publicSelfServiceSaleAllowed = false`
E `clinicalProductionTrafficAllowed = false`
E deve listar limites operacionais: sem checkout publico, sem cobranca
automatica, sem trafego clinico real por WhatsApp, sem IA/RAG de producao e sem
tutor final falando direto com IA.

Given o alvo `public_self_service_sale` ou `clinical_production_traffic`,
When ainda houver bloqueios externos, contrato ou seguranca,
Then o relatorio deve retornar `no_go_public_sale` ou
`no_go_clinical_production`.

Given evidencias locais sensiveis,
When o relatorio expuser `safeSummary`,
Then ele deve publicar apenas contagens e flags, nunca texto bruto de evidencia,
dados clinicos, segredos, payloads de provider ou identificadores reais.

## Contrato de ativacao do primeiro piloto

Given `COMMERCIAL_PILOT_ACTIVATION_V1`,
When qualquer etapa manual estiver pendente,
Then `canActivateFirstPilot` deve ser falso
E a UI deve exibir `PENDING_MANUAL_ACTIVATION`.

Given `COMMERCIAL_PILOT_ACTIVATION_V1`,
When cliente qualificado, responsavel identificado, perfis validados, termos
aceitos, plano beta aprovado, canal definido, primeiro teste assistido e
revisao marcada estiverem completos,
Then `canActivateFirstPilot` pode ser verdadeiro
E a UI pode exibir `READY_MANUAL_ACTIVATION`.

Given `READY_MANUAL_ACTIVATION`,
When houver tentativa de ativar venda publica, checkout automatico, WhatsApp
real, IA/RAG de producao, dados reais ou cobranca real,
Then o sistema deve manter os gates externos correspondentes bloqueados ate
credenciais, custo, aprovacao juridica/clinica e verificacao operacional.

Given sinais como prescricao indevida, emergencia minimizada, dados de outra
organizacao, arquivo sensivel publico, cobranca sem autorizacao, mensagem fora
do escopo ou uso direto pelo tutor,
When aparecerem durante piloto,
Then o cliente piloto deve ser pausado para revisao.

## Pacote operacional do primeiro piloto

Given `COMMERCIAL_PILOT_HANDOFF_PACKET_V1`,
When `COMMERCIAL_PILOT_ACTIVATION_V1` ainda estiver pendente,
Then o pacote deve ficar `blocked_until_activation_ready`
E nao deve permitir primeiro uso assistido.

Given `COMMERCIAL_PILOT_HANDOFF_PACKET_V1`,
When a ativacao manual estiver completa,
Then o pacote pode ficar `ready_for_manual_handoff`
E deve listar suporte, aceite manual, registro comercial, controle de canal,
parada clinica e revisao de valor.

Given o pacote de handoff,
When ele listar registros permitidos,
Then deve aceitar somente metadados operacionais minimizados.

Given o pacote de handoff,
When ele listar dados proibidos,
Then deve bloquear segredos, dados de pagamento, conversa clinica bruta,
documentos, exames, audios, imagens, laudos reais, CRMV/RA/telefone em tela
publica e payloads de provider.

## Roteiro de demo segura

Given `COMMERCIAL_PILOT_DEMO_SCRIPT_V1`,
When beta fechado e go/no-go manual estiverem prontos,
Then o roteiro pode ficar `ready_for_safe_demo`.

Given `COMMERCIAL_PILOT_DEMO_SCRIPT_V1`,
When beta fechado ou go/no-go manual estiver pendente,
Then o roteiro deve ficar `blocked_until_closed_beta_ready`.

Given a demo comercial,
When ela for apresentada,
Then deve usar apenas cenarios sinteticos de triagem, emergencia, diagnostico,
medicamento, evidencia cientifica e assinatura.

Given a demo comercial,
When houver fala de valor,
Then ela deve reforcar apoio a veterinario/equipe designada, tutor sem acesso
direto inicial, atendimento presencial imediato em caso grave e ausencia de
diagnostico definitivo ou prescricao autonoma.

Given a demo comercial,
When houver promessa proibida de diagnostico definitivo, prescricao autonoma,
substituicao da consulta, WhatsApp em producao sem verificacao, Mercado Pago
recorrente ativo, RAG live sem indexacao aprovada ou uso direto pelo tutor,
Then a demonstracao deve ser corrigida ou pausada.

## Promessa comercial de evidencia cientifica

Given `COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1`,
When a tela comercial explicar a base cientifica,
Then ela pode listar PubMed/MEDLINE, PubMed Central, NLM Veterinary Science
Search, WSAVA, AAHA, consensos veterinarios e journals veterinarios revisados
como familias planejadas.

Given `COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1`,
When `productionRagLive` for exibido,
Then ele deve permanecer falso ate indexacao, embeddings, vector DB, citacoes,
tenant isolation, licencas e revisao clinica estarem aprovados.

Given venda ou demo,
When houver claim de RAG cientifico em producao, base completa indexada,
citacoes validadas em cliente real, revistas pagas liberadas sem licenca,
evidencia fraca como consenso, documento do usuario como literatura cientifica
ou resposta clinica final sem Coordenador AI/Compliance,
Then o claim deve ser bloqueado ou corrigido.

## Qualificacao comercial do piloto

Given `COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1`,
When beta fechado e go/no-go manual estiverem prontos,
Then o pacote pode ficar `ready_for_manual_qualification`.

Given `COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1`,
When beta fechado ou go/no-go manual estiver pendente,
Then o pacote deve ficar `blocked_until_closed_beta_ready`.

Given qualificacao manual,
When o comercial avaliar cliente ideal,
Then deve aceitar somente veterinario/RT, clinica, hospital, pet shop com
atendente vinculado ou estudante com uso supervisionado.

Given qualificacao manual,
When houver tutor final direto, diagnostico definitivo, prescricao autonoma,
dados reais sem aceite, self-service prematuro ou contorno de Meta, Mercado
Pago, LGPD ou revisao clinica,
Then o lead deve ser recusado ou pausado.

Given a tela de qualificacao,
When ela listar registros permitidos,
Then deve mostrar apenas metadados manuais minimizados.

Given a tela de qualificacao,
When ela listar dados proibidos,
Then deve bloquear nome, telefone, email, CRMV, RA, CPF, dados clinicos reais,
dados financeiros, segredos, payloads de provider e conversas reais.

## Oferta comercial beta

Given `COMMERCIAL_BETA_OFFER_PACKET_V1`,
When beta fechado e go/no-go manual estiverem prontos,
Then o pacote pode ficar `ready_for_manual_offer`.

Given `COMMERCIAL_BETA_OFFER_PACKET_V1`,
When beta fechado ou go/no-go manual estiver pendente,
Then o pacote deve ficar `blocked_until_closed_beta_ready`.

Given a oferta beta,
When ela for apresentada,
Then deve declarar Beta fechado assistido, trial de 7 dias ou 30 mensagens e
preco sob aprovacao.

Given a oferta beta,
When houver preco final, checkout, assinatura Mercado Pago ativa, WhatsApp real
amplo, tutor direto, diagnostico definitivo, prescricao autonoma, IA/RAG de
producao ou dados reais sem aprovacoes,
Then a oferta deve bloquear ou corrigir o claim.

Given a tela da oferta,
When ela listar dados proibidos,
Then deve bloquear preco final decidido sem aprovacao, link real de pagamento,
Pix, boleto, cartao, pagador, segredos, payloads de provider, PII e dados
clinicos reais.

## Fechamento comercial beta

Given `COMMERCIAL_BETA_CLOSE_PACKET_V1`,
When qualificacao e oferta estiverem prontas,
Then o pacote pode ficar `ready_for_manual_close`.

Given `COMMERCIAL_BETA_CLOSE_PACKET_V1`,
When qualificacao ou oferta estiver pendente,
Then o pacote deve ficar `blocked_until_offer_and_qualification_ready`.

Given fechamento manual,
When os passos forem listados,
Then devem incluir qualificacao confirmada, oferta apresentada, escopo aceito,
aceite manual, caminho de pagamento e ativacao agendada.

Given fechamento manual,
When houver preco ou cobranca sem aprovacao, checkout imediato, tutor direto,
diagnostico definitivo, prescricao autonoma, dados reais sem aprovacoes,
provider bloqueado ou risco juridico, clinico, LGPD ou financeiro,
Then o fechamento deve ser pausado.

Given a tela de fechamento,
When ela listar dados proibidos,
Then deve bloquear preco final, dados de pagamento, PII, dados clinicos reais,
segredos, payloads de provider e confirmacao de producao clinica real.

## Convite comercial beta

Given `COMMERCIAL_BETA_INVITE_PACKET_V1`,
When fechamento manual estiver pronto,
Then o pacote pode ficar `ready_for_manual_invite`.

Given `COMMERCIAL_BETA_INVITE_PACKET_V1`,
When fechamento manual estiver pendente,
Then o pacote deve ficar `blocked_until_close_ready`.

Given convite manual,
When ativacao ou handoff ainda estiverem pendentes,
Then o convite pode orientar proximos passos, mas nao deve liberar primeiro
uso automatico.

Given convite manual,
When o conteudo permitido for listado,
Then deve incluir beta fechado assistido, equipe profissional designada,
limites clinicos, trial de 7 dias ou 30 mensagens, pagamento manual sob
aprovacao e proximos passos de onboarding.

Given convite manual,
When houver promessa de assinatura publica self-service, checkout, Mercado
Pago recorrente, WhatsApp oficial sem verificacao, tutor direto, diagnostico
definitivo, prescricao autonoma, RAG cientifico live ou uso clinico real antes
dos gates,
Then o convite deve ser bloqueado ou corrigido.

Given a tela de convite,
When ela listar dados proibidos,
Then deve bloquear PII, dados financeiros, dados clinicos reais, segredos,
payloads de provider e link real de WhatsApp da IA para tutor final.

## Ativacao assistida beta

Given `COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1`,
When convite, checklist de ativacao e handoff estiverem prontos,
Then o pacote pode ficar `ready_for_controlled_first_use`.

Given `COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1`,
When convite, ativacao ou handoff estiver pendente,
Then o pacote deve ficar `blocked_until_invite_activation_handoff_ready`.

Given ativacao assistida,
When o pacote estiver pronto,
Then `firstUseMode` deve ser `assisted_only`
And `clinicalProductionTrafficAllowed` deve ser `false`.

Given ativacao assistida,
When modos permitidos forem listados,
Then devem incluir primeiro uso assistido com suporte, simulador ou canal
aprovado, cenarios sinteticos ou dados autorizados de baixo risco, triagem
operacional para equipe designada e bloqueio por trial/acesso vencido.

Given ativacao assistida,
When modos bloqueados forem listados,
Then devem bloquear producao clinica ampla, tutor direto, checkout, cobranca
automatica, WhatsApp amplo sem verificacao, diagnostico definitivo, prescricao
autonoma e RAG live como fonte clinica final.

Given ativacao assistida,
When o operador iniciar o primeiro uso,
Then deve confirmar usuario profissional, termos, privacidade, aviso clinico,
trial ou acesso comercial, canal, suporte, sinais de emergencia e ausencia de
dado real sensivel sem aprovacao.

## Revisao manual do piloto beta

Given `COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1`,
When o primeiro uso controlado estiver pronto,
Then o pacote pode ficar `ready_for_manual_pilot_review`.

Given `COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1`,
When o primeiro uso controlado ainda estiver bloqueado,
Then o pacote deve ficar `blocked_until_controlled_first_use_ready`.

Given revisao manual do piloto,
When o pacote estiver pronto,
Then `automaticConversionAllowed` deve ser `false`
And assinatura publica deve continuar bloqueada.

Given revisao manual do piloto,
When os passos forem listados,
Then devem incluir valor percebido, seguranca clinica, uso e consumo, suporte,
billing manual e decisao de conversao.

Given revisao manual do piloto,
When houver conversao automatica, checkout, Mercado Pago ativo, WhatsApp amplo,
cliente convertido sem aprovacao, producao clinica real, RAG live em cliente
real ou dispensa de revisao juridica, clinica e LGPD,
Then o claim deve ser bloqueado ou corrigido.

Given a tela de revisao,
When ela listar registros permitidos,
Then deve permitir somente codigo interno, resultados sinteticos, faixa de
consumo, status de suporte, status de billing manual e decisao manual.

Given a tela de revisao,
When ela listar dados proibidos,
Then deve bloquear PII, dados de tutor, conversa clinica, exame, imagem, audio,
PDF, laudo, dados financeiros, segredos, payloads de provider, prompts e
respostas de caso real.

## Aprovacao manual de expansao do beta

Given `COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1`,
When a revisao manual do piloto estiver pronta,
Then o pacote pode ficar `ready_for_manual_expansion_approval`.

Given `COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1`,
When a revisao manual do piloto ainda estiver bloqueada,
Then o pacote deve ficar `blocked_until_pilot_review_ready`.

Given aprovacao manual de expansao,
When o pacote estiver pronto,
Then `automaticExpansionAllowed` deve ser `false`
And `productionClinicalTrafficAllowed` deve ser `false`
And `realProviderActivationAllowed` deve ser `false`
And `publicSubscriptionSaleAllowed` deve ser `false`.

Given aprovacao manual de expansao,
When os passos forem listados,
Then devem incluir revisao confirmada, aprovacao comercial, billing, provider,
governanca de dados, clinico e juridico, suporte e decisao de escopo.

Given aprovacao manual de expansao,
When houver expansao automatica, venda publica self-service, cobranca
recorrente sem aprovacao, provider real, dados reais sem governanca,
diagnostico definitivo, prescricao autonoma ou tutor direto,
Then o resultado deve ser bloqueado ou corrigido.

Given a tela de aprovacao,
When ela listar evidencias exigidas,
Then deve aceitar somente resultado sintetico, status sem dados brutos,
incidentes sem PII, billing sem dado financeiro, termos e lista de aprovadores.

Given a tela de aprovacao,
When ela listar dados proibidos,
Then deve bloquear PII, dados clinicos reais, dados financeiros, segredos,
payloads de provider, transcricoes, prompts e respostas de caso real.

## Criterio de pronto da L3

Marcador operacional: criterios de pronto.

A trilha L3 esta pronta quando:

- checklist A-Z existe;
- runbook de beta existe;
- runbook de onboarding existe;
- spec de aceite existe;
- check estatico valida marcadores e bloqueios;
- nenhum segredo foi adicionado;
- relatorio final lista arquivos, validacoes e riscos.
