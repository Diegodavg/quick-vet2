# Module Contracts

## Objetivo

Este documento define os contratos iniciais entre modulos do QuickVet Pro para permitir implementacao paralela por threads/agentes sem acoplamento prematuro.

Os contratos sao conceituais nesta etapa. Eles orientam tipos, eventos, boundaries, testes e ownership antes de qualquer integracao externa real.

## Principios de contrato

1. Modulos dependem de interfaces internas, nao de SDKs externos espalhados.
2. Regras clinicas ficam fora da camada de transporte.
3. Billing/trial bloqueia interacao clinica antes de IA, RAG ou processamento caro.
4. Toda acao sensivel gera auditoria minimizada.
5. Todo acesso a dados deve carregar `organizationId`.
6. Dados clinicos brutos nao devem aparecer em logs comuns.
7. Providers externos devem ser idempotentes, mockaveis e substituiveis.

## Tipos transversais iniciais

| Tipo | Campos minimos | Observacoes |
| --- | --- | --- |
| `OrganizationId` | `value` | Escopo obrigatorio de tenancy. |
| `UserId` | `value` | Identidade autenticada. |
| `MembershipRole` | `owner`, `admin`, `clinician`, `attendant`, `student`, `viewer` | Papel operacional dentro da organizacao. |
| `ClinicalProfileType` | `veterinarian`, `student`, `attendant` | Perfil clinico para limites de resposta. |
| `ValidationStatus` | `pending`, `approved`, `rejected`, `expired` | Controla acesso a recursos clinicos. |
| `AccessStatus` | `allowed`, `limited`, `blocked_by_trial`, `blocked_by_billing`, `blocked_by_profile`, `blocked_by_safety` | Resultado de autorizacao operacional. |
| `AuditSeverity` | `info`, `warning`, `security`, `clinical_safety`, `billing` | Classificacao de evento auditavel. |
| `SourceType` | `scientific`, `medication`, `field_case`, `user_document`, `model_inference` | Deve aparecer quando resposta clinica usar RAG ou inferencia. |

## Auth module

### Responsabilidade

Autenticar usuarios, manter sessao segura e expor identidade basica para os demais modulos.

### Contrato de entrada

- credenciais ou callback do provider escolhido;
- contexto de request;
- token/sessao do usuario autenticado.

### Contrato de saida

- `AuthenticatedUser`;
- `SessionContext`;
- erro padronizado de autenticacao.

### Nao deve fazer

- aprovar perfil clinico;
- decidir acesso a recursos clinicos sozinho;
- guardar segredos de provider em codigo;
- resolver billing ou trial.

### Dependencias permitidas

- provider de auth isolado por adapter;
- users module;
- audit module para eventos sensiveis.

### Testes obrigatorios

- sessao valida/invalida;
- logout;
- rota protegida;
- expiracao de sessao;
- tentativa de acesso sem organizacao.

### Agentes recomendados

builder, tester, security-reviewer, reviewer.

## Organizations module

### Responsabilidade

Gerenciar organizacoes, membros, papeis operacionais e segregacao multi-tenant.

### Contrato de entrada

- `AuthenticatedUser`;
- dados de criacao de organizacao;
- convite ou alteracao de membro;
- `organizationId` de escopo.

### Contrato de saida

- `Organization`;
- `Membership`;
- lista de permissoes efetivas;
- eventos de auditoria.

### Nao deve fazer

- armazenar conteudo clinico bruto;
- aprovar CRMV/RA sem validation module;
- alterar status financeiro.

### Dependencias permitidas

- auth module;
- users module;
- audit module.

### Testes obrigatorios

- criacao de organizacao;
- convite e remocao de membro;
- tentativa cross-tenant;
- alteracao de papel auditada.

### Agentes recomendados

architect, builder, tester, security-reviewer.

## Users module

### Responsabilidade

Separar identidade autenticada, perfil pessoal e perfil clinico declarado.

### Contrato de entrada

- `AuthenticatedUser`;
- perfil declarado;
- dados minimos de contato;
- preferencia de idioma/timezone.

### Contrato de saida

- `UserProfile`;
- `ClinicalProfile`;
- status de completude.

### Nao deve fazer

- conceder acesso clinico completo sem validacao;
- armazenar comprovantes em tabela de usuario;
- resolver membership.

### Testes obrigatorios

- perfil incompleto;
- troca de perfil com revalidacao;
- mascaramento de dados sensiveis em logs.

### Agentes recomendados

builder, security-reviewer, tester.

## Profile validation module

### Responsabilidade

Controlar validacao de CRMV, RA/matricula ou vinculo institucional.

### Contrato de entrada

- `ClinicalProfileType`;
- identificadores declarados;
- comprovante armazenado por files module;
- organizacao vinculada, quando aplicavel.

### Contrato de saida

- `ValidationStatus`;
- motivo padronizado de rejeicao;
- permissoes clinicas efetivas.

### Nao deve fazer

- validar documentos por IA sem revisao humana quando risco for alto;
- expor documentos a logs;
- conceder acesso sem trilha de auditoria.

### Testes obrigatorios

- veterinario pendente nao recebe acesso completo;
- estudante fica em modo educacional;
- atendente sem organizacao fica limitado;
- rejeicao remove permissoes avancadas.

### Agentes recomendados

builder, security-reviewer, clinical-safety-reviewer, tester.

## Trial module

### Responsabilidade

Controlar o trial de 7 dias ou 30 mensagens, o que vencer primeiro.

### Contrato de entrada

- `organizationId`;
- evento de ativacao;
- evento de consumo;
- relogio confiavel do servidor.

### Contrato de saida

- `TrialStatus`;
- `remainingDays`;
- `remainingMessages`;
- `AccessStatus`;
- eventos `trial_started`, `trial_message_consumed`, `trial_expired_by_days`, `trial_expired_by_messages`, `trial_converted`.

### Nao deve fazer

- chamar Mercado Pago diretamente;
- apagar historico;
- contar mensagens sem idempotencia.

### Testes obrigatorios

- limite por dias;
- limite por mensagens;
- empate de limites;
- consumo idempotente;
- bloqueio preservando acesso ao billing.

### Agentes recomendados

builder, tester, reviewer.

## Billing module

### Responsabilidade

Gerenciar planos, assinatura, status financeiro, bloqueio e liberacao.

### Contrato de entrada

- checkout request;
- webhook normalizado de pagamento;
- `organizationId`;
- status de assinatura vindo do provider.

### Contrato de saida

- `BillingStatus`;
- `SubscriptionState`;
- `AccessStatus`;
- eventos de billing auditados.

### Nao deve fazer

- confiar no frontend para liberar acesso;
- processar webhook sem idempotencia;
- armazenar dados completos de cartao;
- bloquear acesso a tela de assinatura.

### Testes obrigatorios

- webhook duplicado;
- webhook fora de ordem;
- pagamento aprovado reativa acesso;
- `past_due` bloqueia interacao clinica conforme politica;
- usuario bloqueado acessa billing.

### Agentes recomendados

architect, builder, tester, security-reviewer, reviewer.

## WhatsApp module

### Responsabilidade

Receber eventos do provider, validar webhook, normalizar mensagens, aplicar checagem de acesso e publicar processamento.

### Contrato de entrada

- webhook bruto do provider;
- assinatura/token de verificacao;
- eventos de texto, audio, imagem, PDF/documento e status.

### Contrato de saida

- `NormalizedInboundMessage`;
- `MediaAttachment`;
- evento de fila `message.received`;
- resposta de webhook idempotente.

### Nao deve fazer

- chamar agentes de IA diretamente;
- decidir conduta clinica;
- armazenar midia sem files module;
- processar mensagens clinicas se acesso estiver bloqueado.

### Testes obrigatorios

- validacao de webhook;
- idempotencia por message/provider id;
- bloqueio por trial/billing antes da fila;
- normalizacao de texto, audio, imagem e PDF;
- erro recuperavel de provider.

### Agentes recomendados

architect, builder, tester, security-reviewer.

## Files module

### Responsabilidade

Armazenar e controlar arquivos, midias, PDFs, exames, laudos e comprovantes.

### Contrato de entrada

- arquivo ou referencia externa;
- `organizationId`;
- `ownerUserId`;
- finalidade do arquivo;
- tipo MIME e tamanho.

### Contrato de saida

- `FileRecord`;
- URL temporaria;
- metadados minimizados;
- evento de exclusao/retencao.

### Nao deve fazer

- logar conteudo de arquivo;
- gerar URL publica permanente;
- misturar arquivos entre tenants;
- extrair dados clinicos sem permissao explicita da pipeline.

### Testes obrigatorios

- validacao de tipo/tamanho;
- isolamento por organizacao;
- URL temporaria;
- exclusao logica/fisica conforme politica;
- erro de storage sem perda de auditoria.

### Agentes recomendados

builder, tester, security-reviewer.

## Audit module

### Responsabilidade

Registrar eventos relevantes com payload minimo e rastreabilidade.

### Contrato de entrada

- ator;
- organizacao;
- acao;
- severidade;
- metadados minimizados;
- correlation id.

### Contrato de saida

- `AuditEvent`;
- trilha consultavel por permissao;
- alerta para eventos criticos.

### Nao deve fazer

- armazenar texto clinico bruto;
- armazenar token, senha ou dados de cartao;
- expor eventos entre organizacoes.

### Testes obrigatorios

- minimizacao de payload;
- filtro por organizacao;
- evento sensivel sem segredo;
- correlation id propagado.

### Agentes recomendados

builder, tester, security-reviewer, reviewer.

## AI Coordinator module

### Responsabilidade

Orquestrar agentes, classificar intencao/risco, consolidar resposta e passar por compliance antes de qualquer resposta ao usuario interno/equipe da clinica.

### Contrato de entrada

- `NormalizedInboundMessage`;
- perfil e permissoes do usuario;
- contexto de conversa autorizado;
- anexos processaveis;
- status de acesso.

### Contrato de saida

- `CoordinatorDecision`;
- `AgentCallPlan`;
- `AssistantResponseDraft`;
- `FinalAssistantResponse`;
- eventos de seguranca clinica.

### Nao deve fazer

- responder sem compliance;
- ignorar bloqueio de trial/billing;
- cravar diagnostico definitivo;
- prescrever autonomamente;
- citar fonte inexistente.

### Testes obrigatorios

- risco grave aciona encaminhamento;
- perfil atendente limita resposta;
- estudante recebe modo educacional;
- veterinario ainda recebe cautela e limites;
- RAG ausente nao gera citacao inventada.

### Agentes recomendados

architect, builder, clinical-safety-reviewer, tester.

## Agents module

### Responsabilidade

Agrupar agentes especialistas com contratos isolados: triage, diagnosis, rag-clinical, pharmacovet, exams, images, cases, compliance e commercial.

### Contrato comum de agente

- nome do agente;
- versao do prompt/politica;
- input schema;
- output schema;
- permissoes;
- fontes permitidas;
- limites;
- testes de comportamento.

### Nao deve fazer

- acessar provider externo sem tool declarada;
- responder diretamente ao WhatsApp;
- misturar relato pratico com evidencia cientifica;
- operar fora do perfil autorizado.

### Testes obrigatorios

- schema de entrada/saida;
- limites por perfil;
- casos de risco clinico;
- ausencia de fonte confiavel;
- bloqueios de prescricao.

### Agentes recomendados

builder, tester, clinical-safety-reviewer, security-reviewer.

## RAG module

### Responsabilidade

Ingerir, indexar e recuperar fontes autorizadas com citacao e classificacao de fonte.

### Contrato de entrada

- documento autorizado;
- metadados de fonte;
- `organizationId` quando fonte for privada;
- query clinica do coordenador.

### Contrato de saida

- trechos recuperados;
- referencias;
- score;
- `SourceType`;
- aviso de confiabilidade.

### Nao deve fazer

- cruzar tenants;
- inventar citacao;
- tratar evidencia fraca como consenso;
- recuperar documento sem permissao.

### Testes obrigatorios

- filtro por organizacao;
- citacao obrigatoria quando usa fonte;
- resposta sem fonte confiavel;
- classificacao de fonte cientifica, medicamentosa, caso, documento ou inferencia.

### Agentes recomendados

architect, builder, tester, security-reviewer, clinical-safety-reviewer.

## Admin module

### Responsabilidade

Expor telas e endpoints administrativos para organizacao, usuarios, billing, consumo, WhatsApp, arquivos e auditoria.

### Contrato de entrada

- usuario autenticado;
- membership e role;
- filtros administrativos;
- comandos sensiveis.

### Contrato de saida

- dashboards;
- listas filtradas por organizacao;
- eventos de auditoria;
- erros de permissao.

### Nao deve fazer

- exibir conteudo clinico bruto sem finalidade;
- permitir acao sensivel sem auditoria;
- permitir acesso por usuario sem role adequada.

### Testes obrigatorios

- acesso por role;
- tentativa cross-tenant;
- acao sensivel auditada;
- dados sensiveis minimizados.

### Agentes recomendados

builder, tester, security-reviewer, reviewer.

## Ordem de contratos para implementacao

1. Auth, Users e Organizations.
2. Audit e permissoes transversais.
3. Profile validation.
4. Trial.
5. Billing.
6. Files.
7. WhatsApp.
8. AI Coordinator e Agents.
9. RAG e FarmacoVet.
10. Admin.

## Checkpoint de contrato pronto

Um contrato de modulo esta pronto para implementacao quando:

- entradas e saidas estao descritas;
- estados de erro estao previstos;
- dados sensiveis foram classificados;
- eventos de auditoria foram definidos;
- testes obrigatorios estao listados;
- dependencias externas foram isoladas por adapter;
- futuras portas de repository/endpoint aceitam somente superficies seguras
  com `organizationId`, `correlationId`, hashes/codigos/contagens/flags e
  `metadataRedacted`;
- payload interno rico, texto clinico bruto, provider payload, prompt, URL,
  segredo, IDs crus de RAG e flags de runtime provider/DB/storage/queue/export
  sao bloqueados antes da fronteira;
- riscos clinicos e LGPD foram revisados quando aplicavel.
