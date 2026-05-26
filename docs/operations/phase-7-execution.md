# Phase 7 Execution - Admin Dashboard, Logs and Audit Planning

## Objective

Preparar a Fase 7 de dashboard administrativo, logs, auditoria e gestao da clinica para QuickVet Pro em modo provider-free.

Esta fase define a experiencia administrativa futura sem banco real, sem auth provider real, sem dados reais, sem APIs externas, sem storage real, sem filas reais e sem integracao com providers. O resultado esperado e um plano operacional para orientar implementacoes futuras de admin dashboard, organizacoes, usuarios, roles, audit logs, filtros, exportacao futura, suporte interno e isolamento por tenant.

## Product and Clinical Boundary

QuickVet Pro apoia raciocinio veterinario, triagem e consulta de evidencias. O sistema nao substitui consulta presencial, nao emite diagnostico definitivo e nao prescreve de forma autonoma.

A area administrativa nao pode virar atalho para acessar conteudo clinico bruto, deliberacao interna de agentes, prompts completos, documentos, imagens, audios, laudos ou mensagens WhatsApp completas. Historico clinico administrativo deve ser representado por metadados minimizados, status, contadores, eventos, flags e referencias internas autorizadas.

Qualquer acao administrativa que reprocessar, liberar, bloquear, exportar, visualizar ou auditar dados de uma organizacao deve respeitar tenant isolation, perfil operacional, perfil clinico, billing/trial, LGPD e auditoria segura.

## Inputs From Earlier Phases

A Fase 7 parte destes contratos e limites ja definidos:

- organizacao e membership sao o limite primario de acesso;
- tenant scope deve vir do servidor, nunca apenas do cliente;
- roles operacionais nao substituem validacao clinica;
- trial/billing bloqueado impede nova interacao clinica, mas preserva historico autorizado;
- auditoria deve registrar metadados minimizados e falhar fechada em acoes sensiveis;
- logs nao podem conter texto clinico bruto, prompts completos, midias, PDFs, payloads de provider, tokens, segredos ou dados de pagamento;
- suporte interno nao tem acesso amplo por padrao e exige permissao, justificativa, escopo temporal e auditoria.

## Scope

Fase 7 define:

- mapa funcional do admin dashboard;
- visao provider-free de organizacoes e status operacional;
- gestao futura de usuarios, memberships e roles;
- separacao entre roles operacionais e perfis clinicos;
- leitura futura de audit logs e logs operacionais minimizados;
- filtros obrigatorios para auditoria e suporte;
- modelo de suporte/admin interno com justificativa e escopo;
- regras para historico clinico sem conteudo bruto;
- requisitos de tenant isolation para dashboard, auditoria e exportacao;
- exportacao futura redigida e auditada;
- criterios de pronto, riscos e tarefas futuras.

## Non-Goals

Phase 7 must not:

- conectar banco real, Prisma runtime, Supabase, Postgres ou migrations;
- conectar auth provider real, Clerk, Supabase Auth, Auth.js ou sessao real;
- chamar APIs externas;
- conectar WhatsApp, Mercado Pago, storage, filas, LLM, embeddings ou vector DB;
- criar usuario, organizacao, role, log ou audit event real;
- ler, importar, simular ou persistir dados reais de tutor, animal, paciente, exame, imagem, audio, PDF, pagamento ou WhatsApp;
- criar exportacao real ou arquivo exportado real;
- permitir busca global por conteudo clinico bruto;
- implementar UI, endpoints, jobs ou workers nesta entrega documental;
- alterar regras clinicas, billing, WhatsApp, RAG, FarmacoVet ou IA fora da especificacao.

## Admin Dashboard Areas

O dashboard administrativo futuro deve ser dividido em areas claras:

| Area | Purpose | Provider-free expectation |
| --- | --- | --- |
| Overview | Resumo operacional da organizacao ativa | Cards estaticos/contratos com status, sem dados reais |
| Organizations | Dados da clinica, status, plano, trial e canais | Leitura por tenant, sem provider externo |
| Users and roles | Membros, convites, roles e status de membership | Contratos para owner/admin/member/support |
| Clinical profiles | Perfil veterinario, estudante e atendente | Mostrar status, nao documentos brutos |
| Billing and trial | Status financeiro e bloqueios | Reusar contratos da Fase 6, sem checkout real |
| WhatsApp readiness | Status de canal e ingestion futura | Sem chamada a Meta, Evolution ou webhook real |
| Files and history | Contadores, referencias e status de historico | Sem conteudo bruto e sem download real nesta fase |
| Audit logs | Eventos tenant-scoped, filtros e detalhe seguro | Metadados minimizados, append-only futuro |
| Operational logs | Erros, denials e correlation ids | Logs redigidos por categoria e severidade |
| Support access | Acesso interno justificado e temporario | Sem acesso amplo por padrao |
| Settings | Configuracoes administrativas | Somente contratos futuros e auditoria |

## Organizations and Clinic Management

A gestao da clinica deve ser tenant-scoped por organizacao.

Dados permitidos para exibicao futura:

- `organization_id` interno e opaco;
- nome publico da clinica, quando permitido;
- status da organizacao: `active`, `suspended`, `blocked`, `trialing`, `trial_expired` ou `billing_blocked`;
- plano/status de trial/billing, sem dados de pagamento;
- contadores agregados de usuarios, conversas, arquivos e eventos;
- status de canais configurados, sem credenciais;
- data de criacao, ultima atividade e flags operacionais;
- pendencias de validacao, billing, seguranca ou suporte.

Dados proibidos:

- segredos de provider;
- payloads brutos de webhook;
- mensagens clinicas completas;
- documentos de validacao completos;
- conteudo de exames, laudos, imagens, audios ou PDFs;
- dados financeiros completos;
- dados de outra organizacao.

## Users, Memberships and Roles

Roles operacionais iniciais:

| Role | Expected capabilities | Restrictions |
| --- | --- | --- |
| `owner` | Gerir organizacao, billing, usuarios e configuracoes sensiveis | Nao ganha autoridade clinica automaticamente |
| `admin` | Gerir usuarios, configuracoes e auditoria do tenant | Nao acessa dados de outro tenant |
| `manager` | Acompanhar operacao e membros da clinica | Sem acesso a configuracoes criticas por padrao |
| `member` | Usar recursos permitidos pelo perfil | Sem gestao administrativa |
| `viewer` | Leitura limitada e auditada | Sem acao sensivel |
| `support_admin` | Suporte interno com permissao elevada | Exige justificativa, escopo, tempo e auditoria |
| `security_admin` | Investigacao interna de seguranca | Acesso minimo necessario e auditado |

Perfis clinicos continuam separados de roles operacionais:

- veterinario validado;
- veterinario pendente;
- estudante;
- atendente;
- usuario sem perfil clinico.

Um `owner` que seja atendente nao pode executar conduta veterinaria avancada apenas por ser owner. Um `support_admin` nao pode gerar resposta clinica, reprocessar IA ou acessar conteudo bruto sem politica aprovada e justificativa auditada.

## Audit Logs

Audit logs futuros devem ser append-only por padrao e tenant-scoped quando tocarem recurso privado.

Eventos minimos para a Fase 7:

- `admin_dashboard_viewed`;
- `organization_settings_viewed`;
- `organization_status_changed_future`;
- `member_invite_created_future`;
- `member_role_changed_future`;
- `member_removed_future`;
- `clinical_profile_status_viewed`;
- `audit_log_viewed`;
- `audit_log_filter_applied`;
- `operational_log_viewed`;
- `support_access_requested`;
- `support_access_approved_future`;
- `support_access_denied`;
- `support_access_opened`;
- `support_access_closed`;
- `clinical_history_metadata_viewed`;
- `clinical_history_content_blocked`;
- `export_requested_future`;
- `export_redacted_future`;
- `cross_tenant_admin_denied`;

Cada evento deve carregar, quando aplicavel:

- `organization_id` derivado no servidor;
- `actor_user_id`;
- `actor_role`;
- `target_type`;
- `target_id`;
- `action`;
- `outcome`;
- `reason_code`;
- `correlation_id`;
- `occurred_at`;
- `request_channel`;
- `metadata_redacted`.

## Operational Logs

Logs operacionais servem para diagnostico tecnico e suporte, nao para armazenar prontuario, mensagens ou documentos.

Campos permitidos:

- categoria do modulo;
- nivel: `debug`, `info`, `warn`, `error`, `security`;
- `organization_id` quando tenant-scoped;
- `actor_user_id` quando necessario;
- `correlation_id`;
- `request_id`;
- `reason_code`;
- `outcome`;
- status anterior e novo quando nao sensivel;
- duracao, retry count, idempotency hash e provider ref mascarada quando aplicavel;
- familia de rota, nao URL com dados sensiveis.

Campos proibidos:

- texto clinico bruto;
- conteudo completo de mensagens WhatsApp;
- prompt completo, tool trace completo ou resposta completa de modelo;
- documentos, imagens, audios, PDFs, exames ou laudos;
- tokens, cookies, API keys, JWTs, OTPs ou secrets;
- payload bruto de providers;
- dados de cartao, Pix, boleto, CPF/CNPJ sem mascaramento;
- telefone, email, CRMV, RA ou documento completo quando nao houver finalidade clara e mascaramento;
- detalhes que confirmem existencia de tenant estrangeiro.

## Filters and Search

Filtros futuros do dashboard devem ser server-side e tenant-safe.

Filtros obrigatorios:

- organizacao ativa;
- intervalo de data/hora;
- categoria do modulo;
- action/event type;
- actor;
- target type;
- target id interno;
- outcome: `allowed`, `denied`, `blocked`, `failed`, `redacted`;
- severity;
- reason code;
- correlation id;
- request channel;
- role;
- profile type;
- support access session id.

Regras:

- filtros nao podem remover tenant scope;
- busca textual livre nao deve pesquisar conteudo clinico bruto;
- resultado vazio ou negado nao deve revelar se outro tenant possui recurso;
- filtros aplicados em auditoria tambem devem gerar audit event minimizado;
- paginacao deve ter limite seguro e ordenacao previsivel;
- exportacao futura deve reaplicar os mesmos filtros e permissoes.

## Clinical History Without Raw Content

A area administrativa pode mostrar historico clinico apenas como metadados autorizados.

Permitido:

- identificador interno da conversa/caso;
- canal: WhatsApp, web, upload ou suporte;
- timestamps;
- status do caso;
- contadores de mensagens e arquivos;
- codigo de risco ou emergencia;
- source types usados: base cientifica, base medicamentosa, caso pratico, documento do usuario ou inferencia;
- decisions de compliance/safety;
- flags de bloqueio, escalation ou reprocessamento;
- usuario/role responsavel, quando autorizado;
- correlation id para investigacao.

Proibido:

- narrativa clinica completa;
- mensagem completa do tutor;
- resposta final completa do assistente;
- prompt do sistema ou deliberacao dos agentes;
- conteudo de documento, exame, laudo, imagem, audio ou PDF;
- dados identificaveis sem necessidade;
- exportacao de prontuario real nesta fase.

Qualquer necessidade futura de abrir conteudo bruto deve ter spec propria, justificativa, permissao granular, mascaramento, trilha de auditoria e revisao LGPD/clinica.

## Support and Internal Admin

Suporte interno deve falhar fechado por padrao.

Regras:

- `support_admin` nao acessa tenant automaticamente;
- acesso exige permissao explicita, justificativa padronizada e escopo temporal;
- acesso deve ser limitado a organizacao, modulo, target e finalidade;
- sessao de suporte deve ter inicio, expiracao e fechamento auditados;
- break-glass deve ser excecao, com severidade alta e revisao posterior;
- suporte nao pode usar dados de uma organizacao para responder outra;
- suporte nao pode exportar dados sem permissao especifica;
- suporte nao pode executar acao clinica, IA, RAG ou FarmacoVet em nome do tenant sem spec aprovada.

## Future Export

Exportacao futura deve ser planejada, mas nao implementada nesta fase.

Requisitos:

- somente usuarios autorizados podem solicitar export;
- export deve respeitar tenant scope, filtros e finalidade;
- export administrativo deve ser redigido por padrao;
- export clinico bruto exige spec, base legal, consentimento/finalidade e revisao;
- arquivos gerados devem expirar;
- download deve ser auditado;
- export deve registrar `export_requested_future`, `export_redacted_future`, `export_downloaded_future` e `export_expired_future`;
- export nao pode incluir segredos, tokens, payload bruto de provider, prompts completos ou dados de outro tenant.

## Threads

| Thread | Assigned role | Scope | Output |
| --- | --- | --- | --- |
| F7-A | Architect/Planner | Definir admin dashboard, logs, auditoria, gestao da clinica, suporte e ADR provider-free | Este documento, feature spec, acceptance spec, report e ADR |
| F7-B | Admin Domain Designer | Futuro contrato de organizacoes, roles, memberships e suporte | Posterior, apos aprovacao |
| F7-C | Audit Log Designer | Futuro registry de eventos, metadados permitidos e filtros | Posterior, apos aprovacao |
| F7-D | Dashboard Builder | Futuro UI provider-free com fixtures fake e sem dados reais | Posterior, apos aprovacao |
| F7-E | Security/LGPD Reviewer | Revisao de tenant isolation, logs minimizados, suporte e exportacao | Posterior, apos aprovacao |
| F7-F | Tester | Futuro plano/testes para filtros, cross-tenant denial, redaction e support access | Posterior, apos aprovacao |
| F7-G | Integrator | Handoff para implementacao provider-free controlada | Posterior, apos aprovacao |

## Tasks for Future Work

1. Aprovar esta documentacao de Fase 7.
2. Definir contrato de Admin Dashboard DTOs provider-free.
3. Criar registry de roles operacionais e permissoes administrativas.
4. Criar registry de audit actions e target types permitidos.
5. Definir allow-list de `metadata_redacted` por action.
6. Definir modelo de filtros server-side e paginacao segura.
7. Definir contrato de support access session com justificativa e expiracao.
8. Criar plano de exportacao futura redigida e auditada.
9. Criar testes estaticos/unitarios para tenant isolation, filtros, redaction e suporte.
10. Submeter logs, auditoria e suporte interno a revisao LGPD/security antes de dados reais.

## Risks

- Dashboard administrativo pode virar vazamento centralizado se exibir conteudo bruto.
- Suporte interno pode contornar tenant isolation se nao exigir justificativa e escopo.
- Filtros mal implementados podem remover tenant scope ou revelar existencia de outro tenant.
- Exportacao pode vazar dados sensiveis se reutilizar consultas sem redaction.
- Roles operacionais podem ser confundidas com autoridade clinica.
- Logs podem acumular prompts, mensagens ou payloads se nao houver allow-list estrita.
- Falha de auditoria pode deixar acao sensivel sem trilha investigavel.

## Definition of Done for Phase 7 Planning

- escopo limitado a documentacao/specs/ADR;
- sem banco real, auth provider real, dados reais, APIs externas ou providers reais;
- admin dashboard provider-free documentado;
- organizacoes, usuarios, memberships e roles documentados;
- separacao entre role operacional e perfil clinico documentada;
- audit logs e operational logs minimizados documentados;
- filtros tenant-safe documentados;
- suporte/admin interno com justificativa e escopo documentado;
- tenant isolation para dashboard, logs, suporte e exportacao documentado;
- historico clinico sem conteudo bruto documentado;
- exportacao futura redigida e auditada documentada;
- criterios de aceite, riscos e proximos passos definidos;
- docs atualizados somente nos arquivos aprovados.
