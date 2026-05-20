# Feature Spec - File Upload

Status: provider-free, documentacao, contratos de seguranca, acesso/download/
exclusao e testes unitarios de intake e lifecycle. Nenhum storage real, OCR,
transcricao, analise clinica automatica, embeddings ou RAG de arquivo esta
autorizado nesta etapa.

## Objetivo

Preparar as regras de upload e recebimento de imagens, audios, PDFs, exames,
laudos e documentos clinicos para uma implementacao futura segura, segregada por
organizacao e alinhada a LGPD.

## Escopo Permitido Nesta Etapa

- Definir tipos de arquivo aceitos e estados de lifecycle.
- Implementar decisao deterministica provider-free para aceite de intake,
  quarentena e rejeicao.
- Definir metadados minimos e campos proibidos em logs.
- Definir consentimento, tenant scope, quarentena, retencao e exclusao.
- Definir lifecycle provider-free para acesso, download e exclusao sem storage
  real.
- Definir criterios de pronto, testes e riscos antes de conectar storage real.
- Documentar que arquivos ainda nao alimentam IA, RAG, OCR, transcricao ou
  resposta clinica automatica.

## Fora de Escopo

- Conectar S3, Supabase Storage, CDN, antivirus, OCR, STT, LLM, embeddings,
  vector DB, WhatsApp real ou qualquer provider externo.
- Fazer upload real de dados clinicos.
- Gerar URL temporaria real.
- Entregar bytes de arquivo, preview real, streaming, path interno de storage
  ou exclusao em provider real.
- Ler conteudo de PDF, imagem, audio ou documento.
- Fazer diagnostico por imagem, interpretar laudo automaticamente, transcrever
  audio ou transformar documento de usuario em evidencia cientifica.

## Tipos de Arquivo

| Tipo | Exemplos | Status inicial | Uso clinico automatico |
| --- | --- | --- | --- |
| PDF/documento clinico | laudo, exame, historico, documento enviado pelo usuario | `quarantined` | Bloqueado |
| Imagem | foto de lesao, imagem de exame, foto de paciente | `quarantined` | Bloqueado |
| Audio | relato do tutor, audio de atendimento, audio de equipe | `quarantined` | Bloqueado |
| Documento institucional | comprovante, vinculo, documento de validacao | `quarantined` | Bloqueado |

## Regras Funcionais Futuras

- Validar tipo, extensao normalizada, MIME declarado, tamanho e familia de
  arquivo antes de aceitar metadados.
- Associar todo arquivo a `organization_id`, `actor_id`, `resource_id`,
  finalidade, status e correlation_id.
- Exigir consentimento valido antes de qualquer tratamento sensivel.
- Criar registro em quarentena por padrao.
- Tratar `accept` como aceite de intake seguro; isso nao libera processamento
  clinico, OCR, transcricao, RAG, download publico ou storage real.
- Permitir liberacao manual futura apenas para usuario autorizado da mesma
  organizacao.
- Permitir consulta de metadados somente quando tenant, ator, permissao,
  consentimento, lifecycle e retencao forem confirmados no servidor.
- Modelar download futuro como contrato `temporary_url_required`, sem gerar,
  armazenar, logar ou retornar URL real nesta etapa.
- Permitir exclusao por usuario autorizado conforme politica de retencao,
  removendo tambem derivados futuros.
- Bloquear qualquer processamento quando tenant, perfil, consentimento, trial,
  assinatura, tipo ou tamanho nao puderem ser confirmados.

## Estados de Lifecycle

| Estado | Descricao | Saidas permitidas |
| --- | --- | --- |
| `declared` | Cliente declarou intencao/metadados antes do recebimento | auditoria minima |
| `quarantined` | Arquivo recebido ou simulado e bloqueado para processamento | auditoria minima |
| `validated_metadata` | Metadados tecnicos e tenant scope aprovados | auditoria minima |
| `available_for_review` | Disponivel para revisao manual autorizada futura | acesso humano autenticado futuro |
| `processing_blocked` | OCR/transcricao/analise/RAG bloqueados por politica | reason_code seguro |
| `deleted` | Exclusao solicitada/executada | evento de exclusao minimizado |
| `expired` | Retencao encerrada | evento de expiracao minimizado |

## Acesso, Download e Exclusao Provider-Free

Nesta etapa, acesso, download e exclusao de files sao decisoes de contrato, nao
operacoes de storage. Nao existe arquivo real, bucket, path, URL temporaria,
preview, byte stream, cache, OCR, transcricao, chunk, embedding ou RAG de
arquivo.

### Acesso a metadados

- Entrada minima futura: actor_id, organization_id derivado no servidor,
  file_id, finalidade, role/perfil, lifecycle esperado e correlation_id.
- Saida permitida: `allowed` ou `denied` com reason_code seguro.
- Bloqueios: tenant divergente, ator sem permissao, consentimento ausente,
  arquivo deletado/expirado, quarentena sem permissao de revisao, trial ou
  assinatura sem acesso permitido.
- Cross-tenant deve ser bloqueado antes de qualquer busca em storage, fila,
  RAG, cache ou provider futuro.

### Download

- Download futuro exige autorizacao igual ou mais restritiva que o acesso a
  metadados.
- Saida provider-free permitida nesta etapa: contrato
  `temporary_url_required`, nunca uma URL real.
- URL temporaria futura deve ter TTL curto, ser resource-scoped, tenant-scoped,
  nao persistente, nao logada e invalidada em exclusao, expiracao, revogacao de
  consentimento ou mudanca de permissao.
- Arquivo em quarentena nao pode ser baixado sem politica aprovada de revisao
  manual e permissao explicita.

### Exclusao

- Exclusao futura deve bloquear novos acessos/downloads antes de remover dados.
- Exclusao deve remover arquivo bruto, metadados ativos, jobs pendentes,
  thumbnails/previews, OCR, transcricoes, chunks, embeddings, caches,
  snapshots, referencias de RAG e indices derivados quando existirem.
- Auditoria minima pode permanecer quando houver base legal, sem conteudo,
  URL, path interno, nome livre de arquivo ou payload bruto.
- Legal hold deve ser limitado, justificado, auditado e tenant-scoped.

## Metadados Permitidos

- file_id;
- organization_id;
- actor_id;
- conversation_id ou case_id quando aplicavel;
- purpose_code;
- normalized_file_family;
- declared_mime_family;
- size_bucket ou tamanho bruto quando necessario para seguranca;
- lifecycle_status;
- consent_id;
- retention_policy_id;
- created_at;
- expires_at;
- correlation_id;
- reason_code.
- requested_action;
- access_decision;
- deletion_scope_code.

## Campos Proibidos em Logs

- conteudo de PDF, imagem, audio ou documento;
- texto extraido, OCR, transcricao, resumo ou caption;
- nome livre de arquivo quando puder conter dados pessoais;
- URL assinada ou caminho interno completo de storage;
- contrato de URL temporaria com valor real, token ou query string;
- payload bruto de webhook ou formulario;
- prompt, resposta clinica, chunk, embedding ou citacao derivada;
- documentos, tokens, segredos ou identificadores completos de terceiros.

## Consentimento e LGPD

- O usuario deve conhecer a finalidade do upload antes de enviar arquivo
  clinico ou documento sensivel.
- Consentimento deve ser versionado e associado ao arquivo ou lote.
- Revogacao deve bloquear novos processamentos e iniciar fluxo de exclusao ou
  restricao conforme base legal aplicavel.
- Dados privados de uma organizacao nao podem ser usados para treinar, avaliar,
  responder, demonstrar ou testar outra organizacao.

## Quarentena e Seguranca Clinica

- Todo arquivo clinico nasce em quarentena.
- Quarentena impede OCR, transcricao, preview publico, RAG, embeddings, download
  sem autorizacao e uso em resposta clinica automatica.
- Imagem clinica nao pode gerar diagnostico isolado.
- PDF/laudo isolado nao pode gerar conclusao definitiva sem correlacao clinica.
- Audio nao pode ser transcrito automaticamente nesta etapa.
- Para atendentes e estudantes, arquivo recebido limita-se a coleta de contexto,
  triagem e encaminhamento, sem prescricao ou conduta autonoma.

## Retencao e Exclusao

- Seguir `docs/architecture/data-retention-policy.md`.
- Retencao padrao futura proposta: arquivos clinicos brutos por 90 dias, audio
  bruto por 30 dias quando transcricao futura for aprovada, e metadados de
  auditoria por prazo minimo necessario.
- Exclusao deve remover arquivo bruto, metadados ativos, jobs pendentes, caches,
  thumbnails, OCR, transcricoes, chunks, embeddings e referencias derivadas.
- Auditoria minima pode ser preservada sem conteudo clinico bruto quando houver
  base legal, seguranca ou defesa de direitos.
- Exclusao tambem deve invalidar qualquer URL temporaria futura, preview,
  cache, job, indice, chunk, embedding, OCR, transcricao ou referencia derivada.

## Riscos

- Vazamento cross-tenant de arquivo ou metadado.
- Conteudo clinico bruto em logs, traces, analytics ou mensagens de erro.
- Provider de storage publico por configuracao incorreta.
- OCR/transcricao ou analise automatica ativados antes de consentimento e
  revisao clinica.
- Arquivo de usuario promovido indevidamente a evidencia cientifica.
- Falha de exclusao deixando chunks, embeddings, caches ou jobs pendentes.
- Acesso ou download cross-tenant por metadado sem escopo de organizacao.
- URL temporaria futura armazenada, logada, com TTL longo ou reutilizavel.
- Exclusao futura removendo somente o arquivo bruto e deixando derivados.
- Malware, arquivo corrompido ou prompt injection em documento.
- Retencao maior que a finalidade ou contrato permite.

## Criterios de Pronto

- Spec, aceite, politica de retencao e revisao de seguranca atualizados.
- Contratos provider-free de intake, acesso, download e exclusao com testes
  unitarios passando.
- Storage real continua fora de escopo ou possui ADR aprovada separadamente.
- Regras de consentimento, tenant scope, safe logs, quarentena, retencao e
  exclusao estao documentadas.
- Acesso, download e exclusao estao definidos como provider-free, sem URL real,
  storage real, byte stream, preview ou dados reais.
- Cross-tenant access/download/delete esta documentado como bloqueio
  obrigatorio.
- Nenhum teste, fixture ou exemplo usa dados clinicos reais.
- OCR, transcricao, analise clinica automatica, embeddings e RAG de arquivo
  permanecem bloqueados por politica.
- Riscos residuais e proximos passos estao registrados no relatorio operacional.
