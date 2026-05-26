# Threat Model - Seguranca e LGPD

Status: inicial, documentacao apenas.
Escopo: QuickVet Pro como SaaS de assistencia veterinaria por WhatsApp e app web.
Responsaveis conceituais: security-reviewer, clinical-safety-reviewer, architect.

Este documento define ameacas iniciais, ativos sensiveis, fronteiras de confianca e controles esperados. Ele nao substitui parecer juridico, DPIA/RIPD formal, pentest ou validacao clinica independente antes de producao.

## Objetivos

- Proteger dados de tutores, profissionais, organizacoes, animais, conversas, audios, imagens, PDFs, exames, laudos, historico e logs.
- Evitar vazamento entre organizacoes em ambiente multi-tenant.
- Impedir uso indevido do assistente para diagnostico definitivo, prescricao autonoma ou orientacoes perigosas.
- Reduzir risco de abuso em integracoes externas: WhatsApp, Mercado Pago, storage, LLM, embeddings, vector DB e email/notificacoes.
- Definir criterios minimos para auditoria, resposta a incidente e aceite de seguranca/compliance.

## Escopo do Modelo

Inclui:

- Landing page, app web, cadastro, organizacoes, perfis e permissoes.
- WhatsApp inbound/outbound, webhooks, midia, filas e reprocessamento.
- Coordenador AI, agentes especialistas, tools, RAG, embeddings e prompts.
- Uploads, storage, documentos internos e bases indexadas.
- Billing, Mercado Pago, trial, bloqueio e reativacao.
- Logs operacionais, auditoria, observabilidade e administracao.

Fora do escopo inicial:

- Implementacao de controles.
- Pentest formal.
- Revisao juridica final da politica de privacidade e termos.
- Certificacoes externas.

## Ativos Sensiveis

| Ativo | Exemplos | Sensibilidade | Observacoes |
| --- | --- | --- | --- |
| Identidade do usuario | nome, email, telefone, documento, CRMV, RA, matricula | alta | Pode identificar pessoa natural e vinculo profissional |
| Organizacao | clinica, hospital, pet shop, membros, papeis | media/alta | Usado para segregacao multi-tenant |
| Dados de atendimento | texto, historico, sintomas, especie, idade, condicao clinica | alta | Pode conter dados de tutor e dados clinicos sobre animal |
| Arquivos clinicos | fotos, audios, PDFs, exames, laudos, imagens clinicas | alta | Nao devem aparecer em logs ou prompts sem controle |
| Saidas de IA | triagem, hipoteses, referencias, alertas, resposta final | alta | Risco clinico e regulatorio |
| Embeddings e chunks | vetores, trechos indexados, metadados | alta | Podem vazar contexto mesmo sem texto bruto completo |
| Billing | status de assinatura, plano, webhooks, IDs de pagamento | media/alta | Nao armazenar dados completos de cartao |
| Auditoria | eventos de acesso, permissoes, bloqueios, incidentes | alta | Deve evitar conteudo clinico bruto |
| Segredos | tokens, API keys, webhook secrets, credenciais DB/storage | critica | Nunca versionar ou expor em logs |

## Fronteiras de Confianca

| Fronteira | Entrada/Saida | Risco Principal | Controle Esperado |
| --- | --- | --- | --- |
| Usuario -> App Web | login, cadastro, uploads, billing | abuso de conta, upload malicioso, acesso cross-tenant | auth forte, validacao, RBAC, escopo por organizacao, antivirus quando aplicavel |
| WhatsApp -> Webhook | mensagens, audios, imagens, PDFs | spoofing, replay, conteudo malicioso, volume abusivo | verificacao de assinatura/token, idempotencia, rate limit, fila |
| App/Workers -> IA | prompts, contexto, arquivos processados | prompt injection, vazamento para modelo, resposta perigosa | minimizacao de contexto, guardrails, policy checks, redacao de PII |
| IA -> RAG/Vector DB | consultas, embeddings, fontes | recuperacao de dados de outro tenant, fonte fraca | filtros por organizacao, metadados obrigatorios, citacao e classificacao da fonte |
| App -> Storage | uploads e downloads | bucket publico, URL vazavel, arquivo infectado | private-by-default, signed URLs curtas, criptografia, scanning |
| Billing -> Webhook | eventos Mercado Pago | webhook forjado, replay, estado incorreto | assinatura/validacao oficial, idempotencia, reconciliacao |
| Admin -> Dados | suporte e auditoria | abuso interno, excesso de privilegio | menor privilegio, justificativa, audit trail, break-glass controlado |

## Ameacas Iniciais

| ID | Ameaca | Cenario | Impacto | Controles Obrigatorios | Evidencia de Aceite |
| --- | --- | --- | --- | --- | --- |
| SEC-001 | Falha de segregacao multi-tenant | Usuario de uma clinica acessa historico, arquivo, embedding ou log de outra organizacao | Vazamento grave, perda de confianca, risco LGPD | Organization ID obrigatorio em modelos, queries escopadas, testes cross-tenant, RLS quando viavel | Teste que tenta acesso cruzado e recebe bloqueio |
| SEC-002 | Logs com dados clinicos brutos | Mensagem, laudo, foto, audio ou prompt completo aparece em log de app, fila ou LLM | Exposicao de dados sensiveis e aumento de dano em incidente | Redacao/mascara, allowlist de campos, logging estruturado, revisao de sinks | Testes/inspecao confirmam ausencia de conteudo bruto |
| SEC-003 | Prompt injection em documento ou mensagem | PDF ou mensagem instrui o modelo a ignorar regras, vazar fonte ou prescrever | Resposta perigosa, vazamento de dados ou bypass de compliance | Isolar conteudo nao confiavel, policy gate, agente compliance, tool permissions | Casos de teste de injection sao bloqueados |
| SEC-004 | RAG retorna fonte de tenant errado | Busca vetorial nao filtra organizacao/document collection | Vazamento silencioso e dificil de detectar | Metadados obrigatorios, filtros server-side, testes de isolamento | Consulta com docs de outro tenant nao retorna resultado |
| SEC-005 | Diagnostico definitivo ou prescricao indevida | Usuario pede dose/conduta e o sistema responde como autoridade clinica autonoma | Risco clinico e regulatorio | Gate por perfil, disclaimers, bloqueios para estudante/atendente, escalonamento | Testes de prescricao e diagnostico definitivo passam |
| SEC-006 | Webhook WhatsApp falso ou replay | Atacante simula evento de mensagem ou reenvia evento antigo | Consumo indevido, resposta a terceiros, poluicao de historico | Validacao de assinatura/secret, timestamp, idempotencia, fila com dedupe | Teste com assinatura invalida falha |
| SEC-007 | Webhook de pagamento falso | Evento falso libera assinatura ou altera plano | Fraude financeira e acesso indevido | Validacao oficial, consulta server-to-server, idempotencia, reconciliacao | Teste de webhook invalido nao muda estado |
| SEC-008 | Arquivo malicioso | PDF/imagem tenta explorar parser ou conter payload | Execucao indevida, indisponibilidade ou vazamento | Limite de tamanho/tipo, scanning, sandbox de parsing, timeouts | Upload invalido e arquivo suspeito sao rejeitados/quarentenados |
| SEC-009 | URL publica de arquivo | Link de midia fica publico ou duradouro | Vazamento de exames e imagens | Buckets privados, signed URL curta, revogacao, sem indexacao | Link expirado nao acessa arquivo |
| SEC-010 | Excesso de retencao | Dados clinicos ficam guardados sem finalidade clara | Risco LGPD e maior impacto em incidente | Politica de retencao, jobs de expiracao, exclusao por solicitacao | Teste de expiracao remove/anonimiza conforme politica |
| SEC-011 | Conta comprometida | Senha vazada ou sessao roubada acessa dados da clinica | Vazamento e uso indevido | MFA quando viavel, sessao curta para admin, alertas, revogacao | Eventos suspeitos geram auditoria |
| SEC-012 | Abuso de admin interno | Suporte acessa documentos sem necessidade | Vazamento interno | RBAC, menor privilegio, justificativa, logs imutaveis, break-glass | Acesso admin sem permissao e bloqueado |
| SEC-013 | Vazamento em observabilidade/terceiros | Ferramentas externas recebem PII/PHI-like data ou prompts | Exposicao fora do escopo contratado | DPA/contratos, mascaramento, amostragem segura, opt-out para dados sensiveis | Lista de sinks revisada e aprovada |
| SEC-014 | Falha de disponibilidade em emergencia | Sistema fica indisponivel quando usuario relata sinal critico | Atraso no encaminhamento presencial | Mensagens fallback, status, timeouts, resposta conservadora | Fallback orienta atendimento presencial imediato |
| SEC-015 | Exposicao de segredos | Token ou chave entra em repositorio, log ou resposta de IA | Comprometimento de sistemas | Secret manager, scans, rotacao, .env fora do Git | Scan de segredos sem achados criticos |

## Controles Minimos por Camada

### Identidade e Acesso

- Autenticacao por provedor aprovado por ADR.
- RBAC por papel: owner/admin, veterinario, estudante, atendente, billing, suporte.
- Escopo obrigatorio por organizacao em toda leitura/escrita.
- Bloqueio de recursos clinicos quando trial vencer ou assinatura estiver inativa.
- Revisao especial para acesso administrativo e suporte.

### Dados e Storage

- Criptografia em transito sempre.
- Criptografia em repouso para banco, storage e backups quando suportado.
- Buckets privados por padrao.
- Signed URLs com expiracao curta para midia clinica.
- Metadados minimizados e sem conteudo clinico bruto.
- Segregacao clara de documentos internos globais, documentos de tenant e historico de conversa.

### IA, RAG e Tools

- Toda resposta clinica passa pelo Coordenador AI e pelo Agente de Compliance e Seguranca.
- Tools devem declarar permissoes, entrada, saida, tenant scope, limites e erro seguro.
- RAG deve registrar origem: base cientifica, base medicamentosa, caso pratico, documento do usuario ou inferencia do modelo.
- Conteudo de usuario e documentos devem ser tratados como nao confiaveis.
- Prompt injection deve ser testado antes de liberar qualquer fluxo com PDF, imagem, audio ou RAG.

### Webhooks e Filas

- Validar autenticidade do provider antes de enfileirar.
- Usar idempotency key para eventos externos.
- Nao processar evento sem organizacao/conta resolvida.
- Registrar eventos de seguranca sem payload sensivel bruto.
- Garantir reprocessamento seguro e sem duplicar consumo de mensagens.

### Auditoria e Observabilidade

- Logs devem responder: quem, quando, qual acao, qual organizacao, qual resultado.
- Logs nao devem conter textos clinicos completos, documentos, imagens, audios ou prompts brutos.
- Eventos de alto risco devem ser auditaveis: mudanca de permissao, acesso admin, exportacao, exclusao, trial/billing, bloqueios clinicos, incidente.
- Retencao de logs deve seguir `docs/architecture/data-retention-policy.md`.

## Resposta a Incidentes

Fluxo minimo:

1. Detectar e classificar o evento.
2. Conter o acesso, revogar credenciais e preservar evidencias.
3. Avaliar se houve dados pessoais, dados sensiveis, escala, titulares afetados e risco ou dano relevante.
4. Acionar responsavel interno de seguranca, encarregado/DPO e juridico.
5. Comunicar controlador/operador relevante conforme contratos.
6. Quando aplicavel, comunicar ANPD e titulares no prazo regulatorio vigente.
7. Corrigir causa raiz, registrar postmortem e criar testes/regressoes.

Nota operacional: a pagina da ANPD sobre Comunicacao de Incidente de Seguranca informa que incidentes confirmados envolvendo dados pessoais e risco ou dano relevante devem ser comunicados a ANPD e aos titulares, e apresenta prazo de tres dias uteis conforme regulamento vigente. Este requisito deve ser validado juridicamente antes de producao.

## Perguntas Pendentes

- Quem sera formalmente controlador e operador em cada fluxo: Quick Vet, clinica, gateways e providers?
- Qual sera o encarregado/DPO e canal publico de contato?
- Qual provedor de auth sera aprovado e quais requisitos de MFA por plano?
- Quais subprocessadores serao usados para LLM, storage, observabilidade e mensagens?
- Qual politica final de retencao sera aprovada por juridico e clientes B2B?
- Havera uso de dados reais para avaliacao de IA? Se sim, qual base legal, anonimizacao e opt-in?

## Referencias Externas

- LGPD, Lei 13.709/2018, texto compilado: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
- ANPD, Comunicacao de Incidente de Seguranca: https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis
- ANPD, Guia Orientativo de Seguranca da Informacao para Agentes de Tratamento de Pequeno Porte: https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-vf.pdf
