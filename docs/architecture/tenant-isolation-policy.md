# Tenant Isolation Policy

Status: inicial, documentacao apenas.
Escopo: isolamento multi-tenant para QuickVet Pro.
Responsavel conceitual: security-reviewer.

Esta politica define como dados de clinicas, hospitais, pet shops, profissionais, estudantes, atendentes, conversas, arquivos, billing, auditoria, RAG e configuracoes devem ser isolados por organizacao.

## Objetivo

Garantir que uma organizacao nunca acesse, liste, busque, processe, exporte, audite ou use em IA dados privados de outra organizacao.

## Definicoes

- Tenant: organizacao cadastrada no QuickVet Pro.
- Organization ID: identificador interno e opaco do tenant.
- Active organization: organizacao escolhida pelo usuario autenticado para a sessao/operacao atual.
- Membership: relacao entre usuario e organizacao, com role, status e datas.
- Private resource: qualquer recurso que pertenca a uma organizacao ou usuario dentro dela.
- Global resource: recurso aprovado para uso global, como guideline publico, base cientifica curada ou template institucional sem dados privados de cliente.

## Principios Obrigatorios

- Tenant scope vem do servidor, nunca apenas do cliente.
- Toda entidade privada deve ter `organizationId` ou uma cadeia de relacionamento inequivoca ate a organizacao.
- Toda query privada deve receber filtro de organizacao antes de executar.
- Toda resposta privada deve ser autorizada com base em sessao, membership, role, status de validacao e finalidade.
- Dados privados de um tenant nao podem ser usados para treinar, responder, ranquear, indexar ou recuperar informacao para outro tenant.
- Excecoes globais precisam ser explicitamente marcadas, revisadas e documentadas.

## Recursos que Devem Ter Tenant Scope

- Usuarios dentro de organizacao e memberships.
- Perfis clinicos e status de validacao.
- Documentos de CRMV, RA, matricula e vinculo institucional.
- Conversas WhatsApp e app web.
- Mensagens, anexos, midias, audios, imagens, PDFs, exames e laudos.
- Configuracao de WhatsApp e webhooks por organizacao.
- Trial, consumo de mensagens, assinatura, billing e plano.
- Arquivos em storage.
- Chunks, embeddings, metadados e collections privadas de RAG.
- Jobs, filas, retries e dead-letter queues.
- Logs de auditoria, alertas de seguranca e eventos clinicos.
- Dashboard, historico, relatorios e exportacoes.

## Recursos Globais Permitidos

Recursos globais podem existir apenas quando nao contiverem dado privado de cliente:

- literatura cientifica publica;
- guidelines e consensos publicos;
- base medicamentosa licenciada para uso global;
- prompts base sem dados de usuario;
- templates operacionais;
- configuracoes de produto aplicaveis a todos os tenants.

Requisitos para recurso global:

- deve ter classificacao `global`;
- deve informar origem e licenca quando aplicavel;
- nao pode conter documento enviado por cliente;
- nao pode conter historico, caso, imagem, laudo ou conversa privada;
- deve ser revisado antes de entrar no RAG global.

## Resolucao de Organizacao Ativa

Fluxo esperado:

1. Autenticar usuario.
2. Resolver usuario interno.
3. Resolver organizacoes em que o usuario tem membership ativo.
4. Validar a organizacao ativa escolhida.
5. Recalcular role e permissoes no servidor.
6. Aplicar status de validacao profissional e restricoes clinicas.
7. Aplicar trial/billing quando a operacao for clinica ou cobrada.
8. Executar a operacao somente com tenant scope resolvido.

Se qualquer etapa falhar, a operacao deve ser negada com erro seguro e auditoria minimizada.

## Regras por Camada

### App Web

- Rotas privadas exigem sessao valida.
- Rotas clinicas exigem organizacao ativa.
- UI pode esconder botoes, mas autorizacao real fica no servidor.
- Mensagens de erro nao devem revelar existencia de recurso em outro tenant.

### API e Backend

- Endpoints privados recebem `organizationId` de contexto autenticado.
- DTOs vindos do cliente nao podem decidir tenant.
- Services devem exigir tenant scope em assinatura de metodo quando manipularem recurso privado.
- Repositories devem aplicar filtro por tenant de forma padronizada.
- Operacoes sem tenant scope em recurso privado devem falhar em desenvolvimento e teste.

### Banco de Dados

- Tabelas privadas devem incluir `organizationId` ou FK para entidade com organizacao.
- Indices devem considerar `organizationId` para evitar vazamento por listagem e melhorar performance.
- Unicidade deve ser avaliada por tenant quando fizer sentido, por exemplo nome de equipe ou identificador interno.
- RLS deve ser avaliado para PostgreSQL antes de producao, especialmente para tabelas de alto risco.
- Migracoes que criem tabela privada sem tenant scope devem ser bloqueadas em revisao.

### Storage

- Buckets sensiveis sao privados por padrao.
- Caminhos de objeto devem incluir tenant scope ou metadado equivalente.
- Download exige autorizacao server-side.
- URLs assinadas devem ter expiracao curta e finalidade clara.
- Exclusao de arquivo deve invalidar referencias, previews, chunks, embeddings e caches relacionados.

### Filas e Jobs

- Jobs privados carregam `organizationId`, `actorId`, `correlationId` e idempotency key quando aplicavel.
- Workers revalidam tenant scope antes de processar.
- Payloads de fila devem ser minimizados e evitar conteudo clinico bruto.
- Dead-letter queues nao devem virar deposito permanente de dados sensiveis.

### WhatsApp

- Numero, phone number ID ou configuracao de canal deve resolver uma organizacao antes de processar mensagem.
- Evento sem organizacao resolvida nao gera resposta clinica.
- Mensagens duplicadas nao devem duplicar consumo, auditoria ou processamento.
- Payload bruto do provider nao deve aparecer em logs.

### RAG e IA

- RAG privado exige filtro por `organizationId` e collection.
- Documentos privados de usuario nao entram em base global.
- Embeddings privados devem carregar metadados de tenant e origem.
- Resposta de IA nao pode misturar contexto de tenants.
- Prompt e tool calls recebem apenas o minimo necessario para a tarefa.
- Auditoria de IA registra origem e policy decisions sem prompt completo.

### Billing e Trial

- Consumo de mensagens e arquivos e sempre por organizacao ou conta claramente definida.
- Billing de um tenant nao pode ser lido por outro.
- Webhook de pagamento deve resolver assinatura/tenant por IDs internos confiaveis e validacao server-to-server.
- Trial vencido bloqueia novas interacoes clinicas daquele tenant/conta conforme regra aprovada.

### Admin e Suporte

- Suporte interno nao tem acesso amplo por padrao.
- Acesso cross-tenant administrativo exige role especifica, justificativa, escopo temporal e auditoria.
- Break-glass deve ser excecao documentada e revisada.
- Ferramentas admin devem evitar busca global por dados clinicos brutos.

## Padroes de Autorizacao

Toda decisao de acesso deve considerar:

- usuario autenticado;
- membership ativo;
- organizacao ativa;
- role operacional;
- perfil clinico;
- status de validacao;
- status de trial ou assinatura;
- tipo de recurso;
- finalidade da acao;
- politica clinica aplicavel.

Resultado esperado:

- `allow`: operacao permitida e auditada quando sensivel.
- `deny`: operacao bloqueada com motivo padronizado.
- `needs_validation`: acesso reduzido ate validacao profissional.
- `needs_subscription`: interacao clinica bloqueada ate pagamento/trial valido.
- `needs_escalation`: caso exige revisao admin, compliance ou clinica.

## Anti-Patterns Bloqueadores

- Usar `organizationId` enviado pelo cliente como fonte de verdade.
- Fazer query por `id` sem combinar com tenant scope.
- Salvar arquivo em bucket publico.
- Criar collection vetorial privada sem metadados de tenant.
- Registrar payload completo de WhatsApp, prompt, documento ou laudo.
- Permitir acesso admin sem justificativa e auditoria.
- Misturar role operacional com validacao clinica.
- Retornar erro como "recurso existe, mas pertence a outra organizacao".

## Matriz de Testes de Isolamento

| Area | Caso minimo |
| --- | --- |
| Auth | usuario sem membership ativo nao acessa tenant |
| Organizations | membro de tenant A nao lista membros do tenant B |
| Users | perfil de usuario em tenant A nao altera dados de tenant B |
| Validation | documento de CRMV/RA fica privado ao tenant autorizado |
| Files | download cross-tenant e bloqueado |
| WhatsApp | canal de tenant A nao cria conversa em tenant B |
| Trial | consumo de tenant A nao altera limite de tenant B |
| Billing | assinatura de tenant A nao reativa tenant B |
| Audit | eventos de tenant B nao aparecem no dashboard de tenant A |
| RAG | busca de tenant A nao recupera chunk privado de tenant B |
| AI | resposta nao usa historico de outro tenant |
| Admin | acesso suporte exige justificativa e fica auditado |

## Evidencias de Pronto

- Testes cross-tenant automatizados para recursos privados da feature.
- Revisao de queries e repositories confirma filtro por tenant.
- Revisao de storage confirma bucket privado e autorizacao.
- Revisao de filas confirma tenant scope e payload minimizado.
- Revisao de logs confirma ausencia de dado clinico bruto.
- Auditoria minimizada existe para acesso negado, mudanca de papel e acesso admin.
- Riscos residuais estao documentados no relatorio final da tarefa.

## Referencias

- LGPD, Lei 13.709/2018, texto compilado: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
- ANPD, Comunicacao de Incidente de Seguranca: https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis
- ANPD, Guia Orientativo de Seguranca da Informacao para Agentes de Tratamento de Pequeno Porte: https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-guia-de-seguranca-para-agentes-de-tratamento-de-pequeno-porte
