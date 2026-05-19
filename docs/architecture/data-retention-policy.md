# Politica Inicial de Retencao de Dados

Status: inicial, documentacao apenas.
Escopo: dados tratados pelo Quick Vet 2 em app web, WhatsApp, IA, RAG, billing, arquivos, logs e auditoria.
Responsaveis conceituais: security-reviewer, clinical-safety-reviewer, architect, docs-writer.

Esta politica e uma proposta inicial para MVP. Ela deve ser revisada por juridico, encarregado/DPO, lideranca clinica e clientes piloto antes de qualquer tratamento em producao.

## Principios

- Minimizar coleta e armazenamento.
- Manter dados apenas enquanto houver finalidade clara, contrato, obrigacao legal/regulatoria ou consentimento valido.
- Separar dados por organizacao e por finalidade.
- Evitar retencao de conteudo clinico bruto em logs.
- Permitir exportacao, correcao, revogacao de consentimento, bloqueio, anonimizacao e exclusao quando aplicavel.
- Preservar trilha de auditoria minima para seguranca, billing e defesa de direitos.
- Nao usar dados privados de uma organizacao para treinar, avaliar ou responder outra organizacao sem base legal e autorizacao explicita.

## Classificacao de Dados

| Classe | Exemplos | Sensibilidade | Regra Inicial |
| --- | --- | --- | --- |
| Conta e identidade | nome, email, telefone, ID de auth | alta | Reter enquanto conta/contrato estiver ativo e pelo periodo necessario para obrigacoes legais/contratuais |
| Perfil profissional | CRMV, RA, matricula, comprovante institucional, vinculo com clinica | alta | Reter somente dados necessarios para validacao e auditoria de acesso |
| Organizacao | nome, CNPJ se houver, membros, papeis, plano | media/alta | Reter enquanto contrato estiver ativo e para historico contratual necessario |
| Conversas WhatsApp/app | mensagens, sintomas, orientacoes, anexos referenciados | alta | Reter por prazo configuravel por organizacao; proposta MVP: 180 dias para historico completo |
| Resumos clinicos derivados | resumo da conversa, classificacao de risco, flags de seguranca | alta | Preferir resumos minimizados apos prazo do historico bruto; proposta MVP: 2 anos para auditoria clinica minimizada |
| Arquivos enviados | fotos, audios, PDFs, exames, laudos, imagens clinicas | alta | Proposta MVP: 90 dias por padrao, prorrogavel por configuracao contratual |
| Embeddings e chunks de documentos privados | vetores e metadados de docs do usuario/organizacao | alta | Mesma retencao do documento fonte; excluir/invalidar ao apagar fonte |
| Documentos cientificos publicos | artigos, guidelines, consensos, metadados | baixa/media | Reter conforme licenca, fonte e necessidade operacional |
| Billing | plano, status, IDs Mercado Pago, webhooks, notas/eventos | media | Reter conforme obrigacoes fiscais, contratuais e antifraude; nao armazenar dados completos de cartao |
| Consentimento e termos | aceite, versao, IP aproximado, data/hora, finalidade | alta | Reter enquanto necessario para prova de consentimento e defesa de direitos |
| Logs de seguranca e auditoria | login, acesso, permissoes, bloqueios, admin, eventos criticos | alta | Proposta MVP: 2 anos, sem conteudo clinico bruto |
| Logs tecnicos | erros, performance, filas, webhooks | media/alta | Proposta MVP: 30 a 90 dias, com redacao de payloads sensiveis |
| Backups | banco, storage, configuracoes | alta | Proposta MVP: 30 dias para backups rotativos; restauracao deve respeitar exclusoes logicas quando possivel |

## Prazos Propostos para MVP

| Dado | Prazo Proposto | Acao ao Expirar | Observacoes |
| --- | --- | --- | --- |
| Mensagens brutas de conversa | 180 dias | excluir ou anonimizar | Organizacao pode contratar prazo menor; prazo maior exige justificativa |
| Arquivos clinicos brutos | 90 dias | excluir do storage e remover indices | Exames/laudos podem ter prazo configuravel se cliente precisar |
| Audio original | 30 dias apos transcricao validada | excluir audio, manter transcricao conforme regra de conversa | Reduz risco por biometria/voz e conteudo sensivel |
| Transcricoes de audio | 180 dias | excluir ou anonimizar | Tratar como conteudo clinico |
| Resumos minimizados de atendimento | 2 anos | anonimizar ou excluir | Usar para auditoria e melhoria de seguranca, sem dados excessivos |
| Embeddings de docs privados | igual ao documento fonte | excluir vetor e metadados | Excluir tambem caches e snapshots quando viavel |
| Eventos de auditoria | 2 anos | arquivar ou excluir | Sem mensagem clinica bruta |
| Logs tecnicos | 30 a 90 dias | excluir | Payloads sensiveis devem ser mascarados desde a origem |
| Billing e webhooks financeiros | conforme exigencia fiscal/contratual | arquivar seguro | Validar prazo juridico/contabil |
| Consentimentos e aceite de termos | enquanto necessario para prova | arquivar seguro | Manter versao dos termos e finalidade |
| Backups operacionais | 30 dias | rotacao/descarte seguro | Excluir definitiva pode depender do ciclo de backup |

## Regras de Exclusao

Quando uma exclusao for solicitada ou um prazo expirar:

1. Identificar organizacao, titular, usuario, conversa, arquivos e indices relacionados.
2. Bloquear novo processamento antes de apagar.
3. Excluir ou anonimizar dados primarios.
4. Excluir arquivos brutos no storage.
5. Excluir embeddings, chunks, caches e filas pendentes relacionados.
6. Preservar somente auditoria minima quando houver base legal, defesa de direitos ou obrigacao contratual.
7. Registrar evento de exclusao sem conteudo clinico bruto.
8. Propagar exclusao para subprocessadores quando aplicavel.

## Retencao por Estado da Conta

| Estado | Politica |
| --- | --- |
| Trial ativo | Reter dados conforme prazos normais, com aviso claro de finalidade |
| Trial vencido sem pagamento | Bloquear novas interacoes clinicas, preservar historico pelo prazo padrao, permitir assinatura e exclusao |
| Assinatura ativa | Reter conforme configuracao da organizacao e prazos maximos aprovados |
| Assinatura cancelada | Bloquear novas interacoes, manter acesso a exportacao por periodo definido, iniciar janela de expiracao |
| Conta encerrada | Excluir/anonimizar dados clinicos conforme prazos, preservar billing/auditoria minima quando necessario |
| Incidente ou disputa | Aplicar legal hold limitado e documentado |

## Regras para IA e RAG

- Dados de uma organizacao nunca podem ser usados para responder outra.
- Documentos privados devem ter tenant scope e retention scope.
- Ao apagar documento fonte, apagar chunks, embeddings e referencias derivadas.
- Caches de prompts/respostas devem ter TTL curto e nao guardar payload clinico bruto sem necessidade.
- Dados reais de usuarios nao devem ser usados para treinamento ou avaliacao permanente sem base legal, consentimento quando aplicavel, anonimizacao e aprovacao explicita.

## Requisitos de Auditoria

Eventos obrigatorios:

- aceite ou revogacao de consentimento;
- criacao/alteracao/exclusao de organizacao e membros;
- mudanca de papel/permissao;
- acesso administrativo a dados sensiveis;
- upload, download, exclusao e expiracao de arquivos;
- bloqueio/desbloqueio por trial, billing ou seguranca;
- resposta clinica bloqueada por compliance;
- solicitacao de exportacao/exclusao;
- incidente de seguranca e acoes de contencao.

Campos permitidos em auditoria:

- event_id;
- timestamp;
- actor_id;
- organization_id;
- action;
- resource_type;
- resource_id;
- outcome;
- reason_code;
- correlation_id.

Campos proibidos por padrao:

- texto clinico bruto;
- prompt completo;
- resposta clinica completa;
- arquivo, imagem, audio ou PDF;
- numero completo de documento;
- segredos e tokens.

## Perguntas Pendentes

- Quais prazos serao aceitos comercialmente por clinicas e hospitais?
- O cliente podera configurar retencao por organizacao ou plano?
- Havera exigencias especificas de conselho profissional, seguro ou contrato B2B?
- Qual sera o fluxo de exportacao de historico antes da exclusao?
- Quem aprovara legal hold e por quanto tempo?

## Referencias Externas

- LGPD, Lei 13.709/2018, texto compilado: https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
- ANPD, Comunicacao de Incidente de Seguranca: https://www.gov.br/anpd/pt-br/canais_atendimento/agente-de-tratamento/comunicado-de-incidente-de-seguranca-cis
- ANPD, Guia Orientativo de Seguranca da Informacao para Agentes de Tratamento de Pequeno Porte: https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-vf.pdf
