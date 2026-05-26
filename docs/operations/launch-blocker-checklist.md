# Launch Blocker Checklist - Beta Fechado

LAUNCH_BLOCKER_CHECKLIST_V1

Data: 2026-05-25

## Decisao operacional

O QuickVet Pro pode ser preparado para venda em beta fechado com processo manual
e clientes piloto selecionados. Ele ainda nao deve ser vendido como assinatura
publica self-service ate os bloqueios de pagamento recorrente, autenticacao,
persistencia, auditoria, revisao juridica/clinica e rotacao de segredos estarem
concluidos.

Status permitido agora: OK_FOR_CLOSED_BETA quando todos os itens manuais deste
documento estiverem completos.

Status bloqueado agora: BLOCKER_PUBLIC_SALE para assinatura publica automatica.

## Legenda de status

- OK_FOR_CLOSED_BETA: pode seguir para piloto pago ou gratuito controlado.
- MUST_BE_MANUAL: deve ser feito por operacao humana ate provider real estar ativo.
- ASK_BEFORE_COST: perguntar antes de qualquer custo ou plano pago.
- ASK_BEFORE_PRODUCTION: perguntar antes de expor usuarios reais a trafego real.
- BLOCKED_UNTIL_APPROVAL: depende de aprovacao juridica, clinica, financeira ou do usuario.
- BLOCKER_PUBLIC_SALE: impede venda publica self-service.

## Trilhas e agentes designados

### L1 - Produto, oferta e escopo

Agentes: product-lead, architect, docs-writer.

Responsabilidade:

- manter a promessa comercial honesta;
- separar beta fechado de produto em producao;
- transformar duvidas comerciais em specs pequenas;
- garantir que o tutor nao seja posicionado como usuario direto da IA no fluxo inicial.

Bloqueios:

- oferta sem limites clinicos claros;
- promessa de diagnostico, prescricao ou atendimento autonomo;
- preco, plano ou SLA publico sem aprovacao comercial.

### L2 - Billing, trial e acesso

Agentes: builder, billing-specialist, tester, reviewer.

Responsabilidade:

- controlar elegibilidade, trial, bloqueio e reativacao;
- manter historico preservado em bloqueios;
- separar checkout manual do Mercado Pago recorrente;
- provar que acesso clinico nao fica liberado sem plano/trial valido.

Bloqueios:

- Mercado Pago recorrente sem webhook validado;
- contador de mensagens sem persistencia confiavel;
- liberar WhatsApp clinico apos trial vencido.

### L3 - Launch checklist, seguranca e operacao comercial

Agentes: security-reviewer, clinical-safety-reviewer, docs-writer, operator.

Responsabilidade:

- manter este checklist A-Z;
- organizar runbook de beta fechado;
- exigir rotacao de segredos expostos antes de producao;
- definir suporte, incidentes, rollback e go/no-go.

Bloqueios:

- segredos expostos ainda ativos em producao;
- qualquer estado `EXPOSED_SECRET_ROTATION_REQUIRED` sem rotacao concluida;
- ausencia de plano de incidente;
- logs com dados clinicos sensiveis;
- falta de revisao juridica/clinica antes de venda publica.

### L4 - WhatsApp oficial e canais

Agentes: whatsapp-specialist, builder, tester, security-reviewer.

Responsabilidade:

- verificar numero oficial no Meta WhatsApp Business Platform;
- confirmar que numero verificado tambem esta ativo e conversavel no WhatsApp;
- manter webhook verificado;
- validar recebimento e resposta controlada;
- documentar fallback quando Meta bloquear verificacao.

Bloqueios:

- numero nao verificado;
- numero verificado por codigo, mas ainda `VERIFIED_NOT_ACTIVE`;
- app Meta sem assinatura do evento messages;
- token com permissao incorreta;
- envio real ativado sem aprovacao de producao.

### L5 - IA, RAG e seguranca clinica

Agentes: ai-coordinator, rag-specialist, clinical-safety-reviewer, tester.

Responsabilidade:

- ativar IA real somente com guardrails;
- indexar fontes cientificas permitidas;
- separar evidencia cientifica, caso pratico, documento do usuario e inferencia;
- manter bloqueios de diagnostico definitivo e prescricao autonoma.

Bloqueios:

- RAG sem whitelist cientifica;
- resposta clinica sem disclaimer e triagem de risco;
- recomendacao medicamentosa para perfil nao habilitado;
- atendimento a tutor direto no modelo inicial.

### L6 - Juridico, LGPD e consentimento

Agentes: security-reviewer, privacy-reviewer, clinical-safety-reviewer.

Responsabilidade:

- revisar termos, privacidade e aviso clinico;
- definir consentimento, retencao, exclusao e exportacao;
- aprovar limites de uso por perfil;
- registrar aprovacao juridica/clinica antes da venda publica.

Bloqueios:

- ausencia de termo aceito antes do uso;
- politica de privacidade sem tratamento de dados clinicos;
- falta de fluxo de exclusao/exportacao;
- ausencia de base legal documentada.

### L7 - Suporte, monitoramento e operacao

Agentes: operator, support-lead, tester, security-reviewer.

Responsabilidade:

- acompanhar piloto;
- aplicar `PAUSE_PILOT_FIRST` quando houver risco operacional, clinico ou LGPD;
- registrar incidentes e pedidos de suporte;
- monitorar status de WhatsApp, billing, AI, storage e auditoria;
- executar rollback quando necessario.

Bloqueios:

- nenhum canal de suporte operacional;
- nenhum dono de plantao durante piloto;
- ausencia de criterios de rollback;
- incidente aberto em `INCIDENT_REVIEW_REQUIRED`;
- falhas sem registro de auditoria.

## Checklist A-Z para vender com seguranca

### A - Posicionamento comercial

Status: OK_FOR_CLOSED_BETA.

Obrigatorio:

- dizer que o produto apoia primeiro atendimento de veterinarios e equipe designada;
- dizer que o tutor nao conversa diretamente com a IA no fluxo inicial;
- dizer que nao substitui consulta presencial;
- dizer que nao emite diagnostico definitivo;
- dizer que nao prescreve de forma autonoma.

### B - Oferta de beta fechado

Status: MUST_BE_MANUAL.

Obrigatorio:

- vender somente para clinicas, hospitais, pet shops ou profissionais selecionados;
- manter cadastro e liberacao por operacao humana;
- usar contrato ou aceite manual enquanto checkout recorrente nao estiver pronto;
- nao prometer SLA publico.

### C - Termos, privacidade e aviso clinico

Status: BLOCKED_UNTIL_APPROVAL para venda publica.

Obrigatorio:

- termos de uso publicados;
- politica de privacidade publicada;
- aviso de responsabilidade clinica publicado;
- aprovacao juridica antes de dizer "pronto para producao";
- aprovacao clinica antes de vender como ferramenta clinica validada.

### C2 - Segredos e rotacao

Status: BLOCKER_PUBLIC_SALE enquanto houver `ROTATE_BEFORE_PRODUCTION`.

Obrigatorio:

- seguir `CREDENTIAL_ROTATION_RUNBOOK_V1`;
- manter `NO_SECRET_VALUES_IN_REPO`;
- tratar segredo visto em chat, print, suporte ou documento compartilhado como
  `EXPOSED_SECRET_ROTATION_REQUIRED`;
- rotacionar Meta app secret, access token, OpenAI key, Mercado Pago secret,
  Supabase service role, database URL com senha e auth secret antes de trafego
  real;
- registrar apenas categoria, provider, estado e owner, sem valor bruto.

### D - Consentimento e LGPD

Status: BLOCKER_PUBLIC_SALE enquanto nao houver fluxo completo.

Obrigatorio:

- aceite expresso de termos;
- consentimento para tratamento de dados de tutores, animais, exames, imagens e audios;
- finalidade de uso documentada;
- fluxo de exclusao;
- fluxo de exportacao;
- politica de retencao por tipo de dado.

### E - Elegibilidade de usuario

Status: MUST_BE_MANUAL no beta fechado.

Obrigatorio:

- validar CRMV para veterinario;
- validar RA, matricula ou comprovante para estudante;
- validar vinculo com organizacao para atendente;
- limitar atendente a triagem, operacao e encaminhamento;
- limitar estudante a uso educacional com alertas.

### F - WhatsApp oficial

Status: BLOCKER_PUBLIC_SALE enquanto numero nao estiver verificado, ativo no
WhatsApp e monitorado.

Obrigatorio:

- numero oficial verificado na Meta;
- numero oficial ativo e conversavel por `wa.me` a partir de outro WhatsApp;
- status em WhatsApp Manager > Phone numbers como conectado, ativo ou pronto;
- webhook publicado e confirmado;
- evento messages assinado;
- envio real testado com mensagem controlada;
- fallback documentado quando Meta bloquear verificacao;
- monitoramento de falhas de envio e recebimento.

### G - Planos e pagamento

Status: MUST_BE_MANUAL no beta fechado.

Obrigatorio:

- plano beta definido por escrito;
- valor aprovado pelo usuario antes de cobrar;
- pagamento manual permitido somente com registro operacional;
- Mercado Pago recorrente bloqueado ate checkout e webhook estarem testados;
- nenhuma cobranca automatica sem ASK_BEFORE_COST.

### H - Trial e consumo

Status: BLOCKER_PUBLIC_SALE sem persistencia real.

Obrigatorio:

- regra 7 dias ou 30 mensagens, o que vier primeiro;
- contabilizar texto, audio, foto, PDF e interacao relevante;
- bloquear nova interacao clinica apos fim do trial;
- preservar historico;
- liberar billing mesmo em bloqueio;
- avisar no app e WhatsApp.

### H2 - Suporte e incidente de piloto

Status: MUST_BE_MANUAL no beta fechado.

Obrigatorio:

- seguir `PILOT_SUPPORT_INCIDENT_RUNBOOK_V1`;
- manter `PILOT_SUPPORT_READY` antes do primeiro uso acompanhado;
- aplicar `PAUSE_PILOT_FIRST` para risco clinico, LGPD, WhatsApp, billing,
  segredo, trial ou uso direto por tutor;
- tratar incidente aberto como `INCIDENT_REVIEW_REQUIRED`;
- permitir retomada somente como `RESUME_ONLY_AFTER_REVIEW`;
- registrar evidencia minima, redigida e sem dado clinico bruto.

### I - Autenticacao

Status: BLOCKER_PUBLIC_SALE sem provider real.

Obrigatorio:

- login real;
- sessoes seguras;
- controle de perfil;
- protecao de rotas;
- logout;
- recuperacao de acesso;
- trilha de auditoria para eventos sensiveis.

### J - Organizacoes e multi-tenant

Status: BLOCKER_PUBLIC_SALE sem persistencia e isolamento real.

Obrigatorio:

- cada organizacao isolada;
- usuarios vinculados a organizacao;
- nenhuma conversa ou arquivo cruzando organizacoes;
- hashes ou identificadores seguros em logs;
- testes de isolamento.

### K - Dados sensiveis e logs

Status: BLOCKER_PUBLIC_SALE sem redacao e retencao.

Obrigatorio:

- nao logar conversa clinica bruta;
- nao logar documentos, imagens ou audios;
- mascarar telefone, e-mail e identificadores;
- registrar somente metadados necessarios;
- auditoria sem vazamento clinico.

### L - Uploads e arquivos

Status: BLOCKER_PUBLIC_SALE sem storage seguro.

Obrigatorio:

- validar tipo e tamanho;
- armazenar em bucket segregado;
- controlar retencao;
- impedir acesso publico por URL aberta;
- excluir sob solicitacao;
- manter antivirus ou verificacao equivalente antes de producao.

### M - IA e orquestracao

Status: BLOCKED_UNTIL_APPROVAL para trafego clinico real.

Obrigatorio:

- Coordenador AI sempre aplica triagem de risco;
- Compliance revisa respostas clinicas;
- resposta nunca crava diagnostico;
- resposta nunca prescreve de forma autonoma;
- caso grave encaminha para atendimento presencial imediato;
- prompts e ferramentas versionados.

### N - RAG cientifico

Status: BLOCKER_PUBLIC_SALE para promessa "baseado em evidencias" sem indexacao real.

Obrigatorio:

- whitelist de fontes cientificas;
- preferencia para PubMed, PubMed Central, guidelines e revistas revisadas por pares;
- citacao de fonte quando RAG for usado;
- classificacao de evidencia forte, moderada, fraca ou caso pratico;
- separacao entre documento do usuario e evidencia cientifica.

### O - Medicamentos

Status: BLOCKED_UNTIL_APPROVAL.

Obrigatorio:

- bloquear dose e prescricao para atendente e estudante;
- exigir validacao de veterinario habilitado;
- alertar especies sensiveis, toxicidade, contraindicacoes e interacoes;
- registrar quando informacao vier de base medicamentosa;
- nunca substituir bula, julgamento clinico ou consulta presencial.

### P - Encaminhamento presencial

Status: OK_FOR_CLOSED_BETA se regras estiverem ativas.

Obrigatorio encaminhar imediatamente em:

- dificuldade respiratoria;
- convulsoes;
- sangramento intenso;
- trauma;
- intoxicacao;
- perda de consciencia;
- dor intensa;
- suspeita de torcao gastrica;
- obstrucao urinaria;
- parto complicado;
- choque;
- temperatura extrema;
- animal prostrado com sinais graves.

### Q - Suporte ao cliente

Status: MUST_BE_MANUAL.

Obrigatorio:

- canal de suporte definido;
- horario de atendimento definido;
- dono operacional do piloto;
- modelo de resposta para falha de WhatsApp, billing, login e IA;
- regra de escalonamento para incidente clinico, privacidade ou pagamento.

### R - Incidentes

Status: BLOCKER_PUBLIC_SALE sem runbook.

Obrigatorio:

- classificar incidente por severidade;
- congelar envio clinico quando houver risco;
- preservar evidencias sem expor dados sensiveis;
- comunicar cliente quando aplicavel;
- registrar acao corretiva;
- revisar prompts e regras apos incidente clinico.

### S - Auditoria

Status: BLOCKER_PUBLIC_SALE sem persistencia confiavel.

Obrigatorio:

- registrar eventos de acesso, plano, trial, WhatsApp, arquivos e seguranca;
- nao registrar conteudo clinico bruto;
- permitir revisao por organizacao;
- reter evidencias pelo prazo aprovado;
- proteger logs contra alteracao indevida.

### T - Monitoramento

Status: MUST_BE_MANUAL no beta fechado.

Obrigatorio:

- checar status do webhook WhatsApp;
- checar erros de envio;
- checar consumo de mensagens;
- checar bloqueios de trial;
- checar falhas de IA;
- checar incidentes de seguranca.

### U - Rollback

Status: OK_FOR_CLOSED_BETA se documentado.

Obrigatorio:

- desligar envio WhatsApp;
- desativar resposta clinica da IA;
- manter landing e billing acessiveis;
- preservar historico;
- restaurar versao anterior do deploy;
- comunicar clientes piloto.

### V - Env vars e segredos

Status: BLOCKER_PUBLIC_SALE ate revisao.

Obrigatorio:

- segredos somente em ambiente seguro;
- nenhum segredo em repositorio;
- nomes de env vars documentados sem valores;
- tokens expostos em chat, screenshot ou ferramenta devem ser rotacionados;
- Meta app secret, token WhatsApp, OpenAI key e credenciais de pagamento devem ser novos antes de producao.

### W - Revisao de seguranca

Status: BLOCKED_UNTIL_APPROVAL.

Obrigatorio:

- secret scan;
- revisao de rotas publicas;
- revisao de permissao por perfil;
- revisao de logs;
- teste de tenant isolation;
- teste de bloqueio de trial;
- teste de prescricao indevida.

### X - Aprovacao juridica e clinica

Status: BLOCKED_UNTIL_APPROVAL.

Obrigatorio:

- juridico aprova termos, privacidade e contrato beta;
- medico veterinario responsavel aprova limites clinicos;
- registro de aprovacao fica em docs ou sistema interno;
- qualquer mudanca relevante exige nova revisao.

### Y - Materiais de venda

Status: OK_FOR_CLOSED_BETA se linguagem for controlada.

Obrigatorio:

- proposta comercial fala em "apoio ao primeiro atendimento";
- materiais nao prometem diagnostico definitivo;
- materiais nao prometem prescricao automatica;
- materiais deixam claro que uso inicial e para profissional ou equipe designada;
- CTA deve direcionar para beta fechado ou contato, nao checkout publico automatico.

### Z - Go/no-go

Status: MUST_BE_MANUAL.

Go para beta fechado somente se:

- cliente piloto foi qualificado;
- termo/aceite foi coletado;
- perfil dos usuarios foi validado manualmente;
- WhatsApp oficial esta funcional ou ha simulador aceito;
- suporte esta definido;
- incidentes e rollback estao documentados;
- segredos expostos foram rotacionados antes de trafego real sensivel.

No-go para venda publica se qualquer item BLOCKER_PUBLIC_SALE ou
BLOCKED_UNTIL_APPROVAL permanecer aberto.

## Ordem de ataque sem depender do usuario

1. Fechar docs e specs de beta.
2. Validar checklists por script.
3. Manter landing honesta para beta fechado.
4. Preparar fluxo operacional manual de piloto.
5. Criar contratos de billing/trial sem provider.
6. Preparar rotacao de segredos como tarefa obrigatoria antes de producao.
7. Aguardar Meta liberar verificacao do numero para teste real.
8. So pedir decisao quando houver custo, credencial nova, aprovacao juridica/clinica ou ativacao de producao.
