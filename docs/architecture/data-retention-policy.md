# Politica Inicial de Retencao de Dados

Status: inicial, documentacao apenas.
Escopo: dados tratados pelo QuickVet Pro em app web, WhatsApp, IA, RAG, billing, arquivos, logs e auditoria.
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

## Marco Files/Upload Provider-Free

Status: politica e criterios apenas. Nesta etapa nao existe storage real, bucket,
OCR, transcricao, extracao estruturada, embeddings, RAG sobre arquivo, analise
clinica automatica nem processamento por provider externo.

O lifecycle de acesso, download e exclusao tambem permanece provider-free nesta
rodada. Nao ha arquivo real, objeto de storage, URL temporaria gerada, preview,
streaming, download de bytes, delecao em provider ou dado clinico real.
Solicitacoes de acesso/download/exclusao existem somente como contrato futuro,
com decisao tenant-scoped, auditoria minimizada e falha fechada.

Regras obrigatorias para PDFs, imagens, audios e documentos clinicos:

- Upload so pode ser modelado depois de consentimento valido para a finalidade
  declarada.
- Todo arquivo deve pertencer a uma organizacao e a um escopo de caso/conversa
  quando aplicavel.
- Arquivos entram em estado de quarentena logica antes de qualquer uso clinico,
  OCR, transcricao, pre-visualizacao, download ou indexacao futura.
- Logs e auditoria registram somente metadados minimizados: tipo normalizado,
  tamanho, hash/fingerprint nao reversivel quando aprovado, organization_id,
  actor_id, resource_id, action, outcome, reason_code e correlation_id.
- Logs nunca registram conteudo de PDF, texto extraido, imagem, audio,
  legenda, nome de arquivo livre, URL assinada, prompt, resposta clinica ou
  payload bruto.
- Retencao, exclusao e exportacao devem ser definidas antes de conectar S3,
  Supabase Storage ou qualquer provider equivalente.
- Exclusao futura deve remover arquivo bruto, metadados ativos, jobs pendentes,
  caches, pre-visualizacoes, OCR, transcricoes, chunks, embeddings e referencias
  derivadas, preservando apenas auditoria minima quando houver base legal.
- Acesso e download futuros devem derivar autorizacao no servidor a partir de
  organizacao, ator, papel/perfil, finalidade, lifecycle, consentimento,
  retencao e status de assinatura/trial; qualquer mismatch entre tenants deve
  ser `denied`.
- URLs temporarias sao contrato futuro: devem ser curtas, escopadas ao recurso,
  nao armazenadas de forma duradoura, nao exibidas em logs e invalidadas em
  exclusao, expiracao, revogacao de consentimento ou mudanca de permissao.
- Dados de uma organizacao nunca podem ser reusados em outra organizacao, em
  testes, avaliacoes, prompts, RAG ou treinamento sem base legal, anonimizacao
  e autorizacao explicita.

Familias de arquivo no marco provider-free:

| Familia | Exemplos | Tratamento nesta etapa | Retencao futura proposta |
| --- | --- | --- | --- |
| PDF/documento clinico | laudo, exame, receita enviada pelo usuario, historico | Metadados e regras apenas; sem OCR, parsing, resumo ou RAG | 90 dias por padrao, configuravel por contrato |
| Imagem clinica | foto de lesao, exame de imagem, foto de paciente | Metadados e quarentena apenas; sem diagnostico por imagem | 90 dias por padrao, menor se organizacao exigir |
| Audio | audio de tutor, equipe ou atendimento | Metadados e quarentena apenas; sem transcricao automatica | 30 dias para audio bruto quando transcricao futura for aprovada |
| Documento institucional | comprovante, vinculo, politica interna | Metadados e validacao documental futura; sem analise clinica | Enquanto necessario para validacao e auditoria |

As linhas de retencao para OCR, transcricao, chunks e embeddings abaixo sao
regras futuras condicionadas a ADR, revisao de seguranca, revisao juridica e
teste de exclusao ponta a ponta. Elas nao autorizam processamento automatico no
marco atual.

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

## Ciclo de Vida de Arquivos Clinicos

Estados minimos esperados antes de qualquer implementacao real:

| Estado | Significado | Pode ser usado para resposta clinica? |
| --- | --- | --- |
| `declared` | Intencao de upload registrada com finalidade e consentimento | Nao |
| `quarantined` | Arquivo recebido ou simulado, ainda sem liberacao | Nao |
| `validated_metadata` | Tipo/tamanho/tenant/permissao validados sem ler conteudo clinico | Nao |
| `available_for_review` | Disponivel para usuario autorizado revisar manualmente | Somente como contexto humano, nao automatico |
| `processing_blocked` | OCR/transcricao/analise bloqueados por politica ou falta de aprovacao | Nao |
| `deleted` | Exclusao logica executada e jobs/caches bloqueados | Nao |
| `expired` | Prazo de retencao encerrado | Nao |

Eventos provider-free de acesso, download e exclusao:

| Evento | Significado | Saida permitida nesta etapa |
| --- | --- | --- |
| `access_requested` | Usuario autorizado tenta consultar metadados do arquivo | decisao `allowed` ou `denied`, sem conteudo |
| `access_denied` | Tenant, papel, consentimento, lifecycle ou retencao nao permite acesso | reason_code seguro |
| `download_requested` | Usuario tenta baixar arquivo futuro | contrato `temporary_url_required`, sem URL real |
| `download_denied` | Download bloqueado por tenant, permissao, quarentena, expiracao ou exclusao | reason_code seguro |
| `deletion_requested` | Usuario autorizado solicita exclusao futura | decisao e lista de derivados a remover |
| `deletion_blocked` | Exclusao nao pode prosseguir por permissao, legal hold ou escopo invalido | reason_code seguro |

Todo processamento futuro deve falhar fechado quando consentimento, organizacao,
permissao, status de assinatura/trial, tipo de arquivo, tamanho, malware scan,
quarentena ou politica clinica nao puderem ser confirmados.

## Regras de Exclusao

No marco atual, exclusao e somente contrato/documentacao. Nao existe provider de
storage, objeto real, arquivo real, URL temporaria real, cache real, OCR real,
transcricao real, chunk real ou embedding real a apagar.

Quando uma exclusao for solicitada ou um prazo expirar:

1. Identificar organizacao, titular, usuario, conversa, arquivos e indices relacionados.
2. Confirmar que a solicitacao e tenant-scoped; qualquer cross-tenant deve ser bloqueado antes de tocar em storage futuro.
3. Bloquear novo processamento antes de apagar.
4. Invalidar contratos futuros de download, URLs temporarias, previews e sessoes de acesso.
5. Excluir ou anonimizar dados primarios.
6. Excluir arquivos brutos no storage futuro quando existir.
7. Excluir thumbnails, OCR, transcricoes, chunks, embeddings, caches, snapshots e filas pendentes relacionados.
8. Preservar somente auditoria minima quando houver base legal, defesa de direitos ou obrigacao contratual.
9. Registrar evento de exclusao sem conteudo clinico bruto, URL, path interno, nome livre de arquivo ou payload.
10. Propagar exclusao para subprocessadores quando aplicavel.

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
- upload, acesso, tentativa de download, download, exclusao e expiracao de arquivos;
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
