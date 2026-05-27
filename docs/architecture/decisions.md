# Decisions

## ADR-0001 - Estrutura inicial de repositorio

Status: Aceita.

Decisao: criar fundacao documental e modular antes de implementar produto.

Justificativa: o dominio envolve dados sensiveis, seguranca clinica, billing e integracoes externas. A base precisa orientar Codex, agentes e futuras implementacoes.

## ADR-0002 - WhatsApp oficial como recomendacao inicial de producao

Status: Aceita para o primeiro slice provider-free.

Decisao: usar WhatsApp Business Platform API oficial como caminho de producao. Evolution API pode ser avaliada como middleware sobre Cloud API ou prototipo Baileys.

Justificativa: menor risco de bloqueio, melhor compliance e maior adequacao para SaaS comercial.

## ADR-0003 - pgvector/Supabase Vector para MVP

Status: Proposta.

Decisao: iniciar com pgvector/Supabase Vector para RAG.

Justificativa: reduz complexidade operacional, fica proximo do PostgreSQL e atende o MVP. Qdrant/Pinecone podem ser avaliados em escala.

## ADR-0004 - Boundary provider-free para ingestao WhatsApp na Fase 3

Status: Proposta.

Decisao: modelar a ingestao WhatsApp por um boundary provider-free antes de credenciais reais. O lifecycle deve verificar assinatura, aplicar idempotencia, normalizar texto/audio/imagem/PDF, checar gates de organizacao/perfil/trial antes de IA, entregar midias ao modulo `files` e registrar somente auditoria segura.

Justificativa: reduz risco de LGPD, evita acoplamento com provider, impede consumo duplicado de trial e preserva os limites clinicos antes da entrada de APIs reais.

## ADR-0005 - Coordenador AI skeleton provider-free na Fase 4

Status: Proposta.

Decisao: definir o Coordenador AI e os agentes basicos de triagem, diagnostico-suporte e compliance como contratos puros antes de LLM real, OpenAI, RAG, banco, filas, WhatsApp real ou Mercado Pago. A Fase 4 deve produzir um plano interno de resposta, nao uma mensagem final enviada ao usuario.

Justificativa: a orquestracao precisa fixar emergencia antes de billing, limites por perfil, bloqueio de diagnostico definitivo, bloqueio de prescricao autonoma, source types permitidos e auditoria minimizada antes de qualquer integracao com modelos, evidencia, medicamentos ou canais reais.

## ADR-0006 - RAG cientifico e FarmacoVet provider-free na Fase 5

Status: Proposta.

Decisao: planejar RAG cientifico e FarmacoVet como contratos provider-free antes de qualquer embeddings/vector DB, ingestion real, base medicamentosa real ou resposta clinica final. Todo uso futuro de RAG deve exigir fonte/proveniencia, citacao, classificacao de evidencia, tenant scope e revisao de Compliance/Safety.

Justificativa: citacao obrigatoria, segregacao por tenant, classificacao de evidencia e bloqueio de prescricao autonoma reduzem risco clinico, LGPD e falsa autoridade antes de conectar fontes cientificas ou medicamentos reais.

## ADR-0007 - Citation gate, tenant gate e medication gate para RAG/FarmacoVet

Status: Proposta.

Decisao: a Fase 5 deve tratar RAG, documentos do usuario, casos praticos e base medicamentosa futura como fontes de alto risco. Toda recuperacao privada exige tenant scope derivado no servidor antes de busca vetorial ou leitura de fonte. Toda citacao exibida precisa mapear para fonte recuperada e autorizada. Toda informacao medicamentosa passa por bloqueio de prescricao autonoma, limites por perfil e compliance antes de qualquer resposta.

Justificativa: RAG pode vazar dados entre organizacoes, alucinar citacoes, promover evidencia fraca como consenso ou transformar documento do usuario em instrucao de sistema. FarmacoVet adiciona risco clinico elevado por dose, protocolo, intoxicacao e prescricao indevida. A arquitetura precisa falhar fechada antes de embeddings, base medicamentosa, documentos reais ou respostas clinicas em runtime.

## ADR-0008 - Billing/trial provider-free antes de Mercado Pago real na Fase 6

Status: Proposta.

Decisao: preparar billing, trial, assinatura recorrente e Mercado Pago futuro por contratos provider-free antes de qualquer credencial, checkout real, webhook real, SDK ou cobranca. O trial inicial termina no primeiro limite entre 7 dias corridos ou 30 mensagens/interacoes relevantes. O backend futuro deve aplicar um gate de acesso clinico antes de WhatsApp, app web, IA, RAG e FarmacoVet. Trial vencido ou billing bloqueado impede novas interacoes clinicas, mas preserva historico autorizado e mantem a tela de billing acessivel para owner/admin. Webhooks futuros devem ser idempotentes, tolerar eventos fora de ordem, prever assinatura/replay antes de qualquer webhook real e registrar somente auditoria segura sem dados de pagamento. Status financeiro deve permanecer separado de autoridade clinica, e emergencia nao consome trial nem vira cobranca.

Justificativa: billing controla acesso a capacidades clinicas e pode afetar seguranca, LGPD, disponibilidade clinica e experiencia do usuario. Definir estados, gates, idempotencia, eventos fora de ordem, bloqueio apos trial, preservacao de historico, assinatura/replay futura e logs seguros antes do provider reduz risco de cobranca indevida, liberacao clinica incorreta, vazamento de dados de pagamento, confusao entre pagamento e permissao clinica, e acoplamento prematuro ao Mercado Pago. A fase deve falhar fechada e sem Mercado Pago real ate que contratos, testes, DPO/legal e dono financeiro aprovem a integracao.

## ADR-0009 - Admin dashboard e auditoria provider-free na Fase 7

Status: Proposta.

Decisao: preparar dashboard administrativo, gestao da clinica, usuarios, roles, audit logs, operational logs, suporte interno e exportacao futura por contratos provider-free antes de qualquer banco real, auth provider real, dados reais, APIs externas ou providers reais. O dashboard futuro deve ser tenant-scoped, separar roles operacionais de perfis clinicos, mostrar historico clinico apenas como metadados minimizados por padrao, aplicar filtros server-side que nao removem tenant scope, registrar auditoria append-only para acoes sensiveis e exigir justificativa, escopo temporal e auditoria para suporte/admin interno. Exportacao futura deve ser redigida por padrao, expirar, reaplicar permissoes/filtros e nunca incluir segredos, payload bruto de provider, prompts completos, conteudo clinico bruto ou dados de outro tenant sem spec e revisao propria.

Justificativa: a area administrativa concentra dados de organizacao, usuarios, billing, historico, logs, suporte e seguranca. Sem contratos provider-free e minimizacao desde o inicio, ela pode se tornar o maior ponto de vazamento de dados clinicos, dados pessoais, dados de pagamento, prompts e informacoes cross-tenant. Definir tenant isolation, roles, audit actions, filtros, support access e exportacao antes de banco/auth/providers reduz risco LGPD, evita confusao entre autoridade administrativa e clinica, impede acesso amplo de suporte e prepara uma implementacao auditavel e falha-fechada.

## ADR-0010 - Admin, suporte interno e auditoria provider-free na Fase 7

Status: Proposta.

Decisao: modelar admin dashboard, logs operacionais, auditoria e suporte interno como contratos provider-free antes de qualquer console real, storage de auditoria em producao, exportacao real, provider de observabilidade ou integracao de suporte. Admin e auditoria devem ser tenant-scoped por contexto derivado no servidor, com RBAC por capacidade, suporte interno justificado e time-bound, audit trail append-only, minimizacao/mascaramento de metadados, dados financeiros redigidos, exportacao futura controlada, retencao/exclusao conforme politica e respostas cross-tenant sem vazamento. Role administrativo, billing, auditoria e suporte nao conferem autoridade clinica.

Justificativa: admin e auditoria concentram dados sensiveis e podem virar backdoor cross-tenant ou fonte de vazamento se forem implementados antes dos limites. Definir RBAC, suporte com justificativa, auditoria imutavel, redacao, exportacao, retencao e separacao de autoridade clinica antes de providers reais reduz risco LGPD, risco interno, vazamento financeiro e perda de evidencia em incidentes.

## ADR-0011 - Safety eval gates e hardening provider-free na Fase 8

Status: Proposta.

Decisao: preparar testes clinicos de seguranca, avaliacao de qualidade, hardening e readiness de producao por gates provider-free antes de qualquer release real, IA real, WhatsApp real, Mercado Pago real, banco real, observabilidade externa, dados reais ou provider real. A Fase 8 deve exigir safety eval gates para emergencia, diagnostico, prescricao, limites por perfil, source integrity, prompt injection, tenant isolation, LGPD/logs, billing/trial, observabilidade segura, rollback e aprovacoes externas. Golden scenarios, red-team, release readiness, rollback e incident response devem usar fixtures sinteticas e bloquear producao quando houver falha critica ou ausencia de aprovacao legal/DPO e clinica.

Justificativa: antes de producao, o maior risco do QuickVet Pro nao e apenas integrar providers, mas liberar um fluxo clinico que diagnostica, prescreve, ignora emergencia, vaza dados sensiveis, mistura tenants, aceita prompt injection, registra conteudo bruto ou nao consegue ser desligado com seguranca. Gates provider-free e aprovacao externa reduzem risco clinico, LGPD, seguranca, operacional e reputacional antes de conectar modelos, canais, pagamentos, banco, observabilidade ou dados reais.

## ADR-0012 - Literatura cientifica como base primaria do RAG clinico

Status: Proposta.

Decisao: o RAG clinico deve usar revistas cientificas veterinarias revisadas
por pares, guidelines, consensos, revisoes e artigos indexados como base
primaria para respostas clinicas. PubMed, PubMed Central e bases cientificas
veterinarias devem ser os conectores prioritarios quando providers reais forem
aprovados. Documentos internos, laudos, PDFs enviados, historico autorizado e
casos praticos podem ser usados como contexto complementar ou dado do caso, mas
nao podem ser apresentados como consenso cientifico nem substituir citacao de
literatura quando a resposta exigir evidencia.

Justificativa: o produto atua em apoio ao raciocinio clinico e triagem. Usar
literatura cientifica como base primaria reduz risco de falsa autoridade,
alucinacao, promocao de relato anedotico como evidencia, vies de documentos
internos e condutas sem sustentacao. A separacao entre fonte cientifica,
documento do usuario, caso pratico e inferencia do modelo precisa existir antes
de conectar RAG real, embeddings, vector DB, PubMed ou qualquer LLM.

## ADR-0013 - FarmacoVet como pacote de seguranca antes de base medicamentosa real

Status: Proposta.

Decisao: FarmacoVet deve permanecer provider-free e retornar somente pacote
estruturado de risco, contexto minimo, bloqueios, flags e handoff para
Coordenador AI/Compliance ate que uma base medicamentosa real seja aprovada. A
base futura precisa ter fonte licenciada/curada, versao, data de revisao,
responsavel tecnico, cobertura por especie, interacoes, contraindicacoes,
toxicidade, gestacao/lactacao, comorbidades, update cadence e testes clinicos.
Mesmo com base real, o sistema nao deve gerar prescricao autonoma, dose, via,
intervalo, duracao, antidoto, inducao de emese, descontaminacao ou protocolo
terapeutico sem politica aprovada e validacao profissional.

Justificativa: informacao medicamentosa tem risco clinico alto e pode causar
dano direto se virar conduta remota automatica. Antes de conectar provider,
database, LLM ou RAG medicamentoso, o sistema precisa provar bloqueio por perfil,
encaminhamento em toxicidade/intoxicacao, safe logs, separacao de fonte e
revisao veterinaria obrigatoria.

## ADR-0014 - Files/upload provider-free antes de storage real

Status: Proposta.

Decisao: o modulo `files` deve comecar como contrato provider-free de intake
seguro antes de S3, Supabase Storage, CDN, URL assinada real, OCR, transcricao,
malware scan real, embeddings, RAG de arquivo ou processamento clinico
automatico. O contrato pode aceitar metadados sinteticos de PDFs, textos,
imagens e audios para classificar aceite, quarentena ou rejeicao, mas qualquer
arquivo aceito nasce com lifecycle `quarantined`, `clinicalProcessingAllowed`
falso e safe log minimizado. Nomes originais, conteudo bruto, base64, URL,
token, caption, OCR/transcricao, prompt e resposta clinica ficam fora dos logs.

Justificativa: arquivos clinicos concentram dados pessoais e sensiveis, alem de
risco de malware, prompt injection, vazamento cross-tenant e retencao indevida.
Separar intake seguro de processamento clinico reduz risco LGPD e operacional
antes de conectar storage real, IA, RAG, OCR/STT, downloads ou dados reais.

## ADR-0015 - Files access/download/delete provider-free antes de URL temporaria e storage real

Status: Proposta.

Decisao: acesso, download e exclusao de arquivos devem ser modelados como
contratos provider-free antes de qualquer storage real, URL temporaria real,
preview, streaming, byte download, cache, OCR, transcricao, chunk, embedding ou
delecao em provider. O contrato deve validar tenant, ator, permissao,
consentimento, lifecycle, retencao, trial/assinatura e finalidade antes de
retornar `allowed`, `denied` ou `temporary_url_required`. Qualquer tentativa
cross-tenant deve falhar fechada. Logs e auditoria devem registrar somente
metadados minimizados, sem URL, path, nome livre, payload, conteudo clinico,
prompt, resposta, OCR, transcricao ou arquivo real.

Justificativa: depois do intake, os maiores riscos passam a ser acesso indevido,
download por URL vazada, exclusao incompleta, restos em derivados e logs com
informacao sensivel. Fixar o lifecycle provider-free antes de storage real
permite testar autorizacao, safe logs, invalidacao de downloads, retencao e
remocao de derivados sem expor dados reais nem acoplar o produto a S3,
Supabase Storage, CDN ou subprocessadores.

## ADR-0016 - Hardening provider-free de admin, audit read, suporte e export futuro

Status: Proposta.

Decisao: depois da Fase 8, o marco admin/audit deve permanecer limitado a
contratos provider-free para dashboard administrativo, leitura de auditoria,
suporte interno e exportacao futura. Toda leitura administrativa ou de auditoria
deve derivar tenant scope no servidor, aplicar RBAC por capacidade, devolver
apenas projecoes redigidas e registrar auditoria minimizada. Suporte interno
deve exigir justificativa, tenant alvo, escopo minimo, expiracao, autorizacao
quando elevada e eventos append-only de request/open/view/deny/close/expiry.
Exportacao futura deve ser redigida por padrao e documentada sem criar arquivo,
storage object, bucket, object key, URL temporaria, provider job, byte stream ou
download real. Role administrativa, billing, auditoria ou suporte nunca concede
autoridade clinica nem permite executar IA clinica, RAG ou FarmacoVet por si so.

Justificativa: admin, audit read, suporte e export concentram metadados de
tenant, seguranca, billing, arquivos, historico clinico e investigacao. Mesmo
sem conteudo bruto, estes dados podem revelar operacao, incidentes, uso clinico,
pagamento e existencia de recursos de outro tenant. Manter o hardening
provider-free antes de banco/auth/storage/observabilidade/suporte reais reduz
risco LGPD, vazamento interno, export excessivo, URL exposta, logs sensiveis e
confusao entre autoridade operacional e autoridade clinica.

## ADR-0017 - Audit read provider-free com filtros tenant-safe, paginacao e projection redigida

Status: Proposta.

Decisao: audit read deve permanecer provider-free enquanto contratos, testes e
documentacao modelam filtros tenant-safe, paginacao obrigatoria, projection
redigida por allow-list, suporte interno wrong-scope/time-scope e limites de
export antes de qualquer endpoint, audit store, provider, suporte real, storage,
arquivo, URL, job ou dado real. Tenant scope deve ser derivado no servidor antes dos filtros; filtros
apenas reduzem o conjunto tenant-scoped; cursor/offset deve estar preso ao mesmo
ator, tenant, filtros, sort e correlation context; projection deve falhar
fechada quando a familia de evento, metadata key ou redaction profile for
desconhecida; support grant wrong-tenant, wrong-scope, expirado, fechado ou sem
autorizacao exigida, ou sem expiracao valida, deve negar antes de planejar
linhas; leitura sem limite, janela total ou page walking excessivo deve ser
tratada como tentativa de export e ficar no contrato futuro de manifesto
redigido.

Justificativa: audit read pode vazar dados mesmo quando nao retorna conteudo
bruto, porque filtros, contagens, cursores, identificadores, support grants e
metadados podem revelar existencia de recursos, uso clinico, incidentes,
billing, arquivos e atividade de outro tenant. Fixar estes limites antes de
codigo/provider reduz risco LGPD, risco interno, export implicito, vazamento por
denial e acoplamento prematuro com storage, suporte ou audit store.

## ADR-0018 - Safe Metadata Central Helper para redaction e allow-list

Status: Proposta.

Decisao: criar e iniciar adocao de um helper central provider-free de redaction e allow-list para
metadados antes de qualquer log, auditoria, projection admin, audit read,
WhatsApp, files, billing, RAG, AI/agents, qualidade, suporte ou export futuro.
Cada contexto deve declarar um `redaction_profile`; o helper deve aceitar
somente chaves allow-listed, remover ou negar campos proibidos, exigir
`correlation_id`, exigir `organization_id` em eventos tenant-scoped e falhar
fechado para perfil, familia de evento ou metadata key desconhecidos em caminhos
sensiveis. O helper nao deve chamar provider, banco, storage, fila,
observabilidade, LLM, embeddings, vector DB, WhatsApp, Mercado Pago ou qualquer
rede.

Primeiro slice aceito em 2026-05-20: `src/modules/core/safe-metadata.ts`
centraliza boundary provider-free, corpus de marcadores proibidos, normalizacao
deterministica de valores escalares, redacao de strings longas/URLs/tokens e
merge seguro; `src/modules/audit/audit-policy.ts` passa a usar esse helper
mantendo os contratos de auditoria existentes.

Justificativa: regras de safe logs e auditoria minimizada ja existem em varios
modulos, mas a ausencia de um ponto central aumenta risco de drift entre admin,
audit read, WhatsApp, files, billing, RAG e quality. Um helper central reduz
vazamento de dado clinico, pagamento, provider payload, prompt, arquivo, segredo
e metadado cross-tenant antes de conectar providers reais, audit store,
observabilidade, suporte ou exportacao.

## ADR-0019 - Adocao incremental do Safe Metadata Helper em billing e quality

Status: Aceita.

Decisao: migrar `billing-policy` e `quality-gate` para o helper central de
safe metadata mantendo as funcoes publicas existentes. Billing passa a usar o
perfil `billing_event_safe` para metadados de trial, subscription, Mercado Pago
contract-only, idempotencia e acesso clinico. Quality passa a usar o perfil
`quality_gate_safe` para release readiness, blockers, findings, dependencia
externa e gates. A migracao continua provider-free e nao adiciona credenciais,
checkout, webhook real, observability sink, provider SDK, banco, storage, fila,
LLM, embeddings, vector DB ou dados reais.

Justificativa: billing e quality ja tinham helpers locais de redaction. Manter
essas regras separadas aumenta risco de drift, especialmente para URL de
checkout, payload de pagamento, provider credentials, transcripts de avaliacao,
prompts e dados clinicos reais. Usar o helper central preserva o contrato
publico atual e reduz superficie de vazamento antes de ligar Mercado Pago,
observabilidade, suporte, exportacao ou providers de IA.

## ADR-0020 - Adocao do Safe Metadata Helper em files e WhatsApp

Status: Aceita.

Decisao: migrar os safe logs provider-free de files e WhatsApp para carregar uma
projecao `metadataRedacted` gerada pelo helper central, preservando os contratos
publicos existentes. Files passa a usar os perfis `files_intake_safe` e
`files_access_safe` para intake, acesso, download e delecao provider-free.
WhatsApp passa a usar o perfil `whatsapp_ingestion_safe` para normalizacao de
entrada e decisao de webhook. A migracao permanece aditiva: safe logs continuam
expondo flags e estruturas legadas, mas qualquer futura persistencia/auditoria
deve preferir `metadataRedacted`.

O slice atual usa flags de presenca, contadores, codigos, familia de midia,
estado de gates e estado futuro de URL/storage. Hashes estaveis para provider
ids, file ids, idempotency keys e tenant scoped identifiers ficam adiados ate
uma politica de hash/salt por tenant ser aprovada. Nenhum storage, WhatsApp,
webhook real, provider SDK, banco, fila, rede, observability sink, LLM,
embeddings, vector DB, dado real ou segredo e conectado.

Justificativa: files e WhatsApp sao fronteiras de alto risco porque recebem
PDFs, imagens, audio, texto clinico, payloads de provider, nomes de arquivo,
URLs, tokens e identificadores de contato. A adocao centralizada reduz drift e
prepara audit/log persistence sem ampliar o contrato para providers reais.

## ADR-0021 - Adocao do Safe Metadata Helper em RAG clinico e AI Coordinator

Status: Aceita.

Decisao: migrar os metadados seguros provider-free do RAG clinico e do AI
Coordinator para projecoes `metadataRedacted` geradas pelo helper central,
preservando os contratos publicos existentes. RAG clinico passa a usar o perfil
`rag_source_safe` para status do pacote, status de retrieval, contagens de
fontes/evidencias/citacoes, outcome da source policy e contagens por bucket de
evidencia. AI Coordinator passa a usar o perfil `ai_agent_safe` para decisao,
canal, tipo de input, contagens de conteudo/anexos, intencao, risco, rota,
agentes planejados, disclaimers, familias de fonte e estado da decisao.

Query text, termos de busca, chunks recuperados, excerpts, findings, URLs de
fonte, ids de documentos privados, texto clinico bruto, draft final, model
output, tool trace, prompt e texto de dose/protocolo continuam proibidos na
projecao persistivel. O slice permanece aditivo e provider-free: nenhum PubMed,
revista real, LLM, embeddings, vector DB, banco, storage, fila, WhatsApp,
Mercado Pago, observability sink, dado real ou segredo foi conectado.

Justificativa: RAG e Coordenador AI sao fronteiras centrais para seguranca
clinica e LGPD. Sem uma projecao centralizada, futuras auditorias poderiam
registrar trechos de literatura, documentos privados, prompts ou narrativas
clinicas em logs. A migracao reduz drift antes de conectar fontes cientificas,
revistas, modelos, embeddings ou armazenamento real.

## ADR-0022 - Adocao do Safe Metadata Helper em agentes especialistas

Status: Aceita.

Decisao: criar o helper compartilhado `ai_agent_safe` e migrar os safe logs
provider-free de FarmacoVet, triagem, diagnostico e compliance para carregar
`metadataRedacted`, preservando os campos publicos legados. A projecao segura
usa apenas enums, booleans e contadores: outcome, classification, response mode,
effective mode, risk/counts, primary reason/block codes, counts de contexto,
capabilities, hipoteses placeholder, source status e flags provider-free.

Campos como `sanitizedClinicalSummary`, sintomas, achados, comorbidades,
medicamentos atuais, nome/ingrediente de medicamento, dose, protocolo,
prescricao, labels/notas de sinais medicamentosos, nomes de campos auditados,
draft final, prompt, model output, tool trace, URL, document id, provider
payload e dados reais continuam fora de `metadataRedacted`.

Justificativa: estes agentes ficam no caminho entre triagem, diagnostico,
medicamentos e compliance. Mesmo em contratos provider-free, os safe logs
legados mantem arrays e metadados estruturais para testes e coordenacao interna.
Adicionar a projecao central permite que futura auditoria/persistencia use a
versao minimizada antes de qualquer LLM, RAG real, base medicamentosa, WhatsApp,
storage, banco ou observabilidade real.

## ADR-0023 - Adocao do Safe Metadata Helper em admin, suporte, export e audit read

Status: Aceita.

Decisao: criar o perfil central provider-free `governance_surface_safe` e
aplica-lo aos contratos de dashboard/admin projection, suporte interno,
manifesto futuro de export e audit read. As estruturas continuam aditivas:
`auditSafeMetadata` permanece para compatibilidade com eventos de auditoria,
mas `metadataRedacted` passa a existir em decisoes admin, snapshot de dashboard,
boundary de autoridade clinica, justificativa de suporte, cross-tenant block,
contrato de export futuro, decisao de audit read e projection de audit read.

Audit read tambem passa a ter `projectAuditReadRecord`, uma funcao provider-free
que reaplica redaction em `metadataRedacted` no momento da leitura, mesmo quando
o registro persistido declara que ja estava redigido. Referencias de ticket de
suporte deixam de ser copiadas como texto livre em metadata de auditoria/admin;
o contrato atual usa apenas `supportTicketIdPresent` ate existir politica de
hash/salt por tenant.

Justificativa: admin, suporte, exportacao e audit read sao caminhos de alto
risco porque podem agrupar eventos clinicos, billing, arquivos, WhatsApp e
seguranca. A adocao central reduz risco de bypass antes de qualquer audit store,
endpoint, suporte real, export provider, storage, URL assinada, banco,
observability sink ou dado real.

## ADR-0024 - Hash tenant-scoped e cursor seguro para audit read

Status: Aceita.

Decisao: criar o helper provider-free `tenant-scoped-hash` para mascarar
referencias tecnicas com HMAC-SHA256 escopado por tenant, tipo de referencia e
versao de salt. O helper falha fechado quando falta tenant, tipo, salt,
referencia tecnica ou quando a entrada aparenta ser URL, token, payload, texto
clinico, conteudo de arquivo ou valor livre. O helper tambem oferece
fingerprint interno deterministico para contratos estruturados que nao saem do
servidor, como contexto de audit read.

Audit read passa a usar cursor envelope `audit_read_cursor_v1` vinculado ao
tenant, ator, correlation id, filtros normalizados, projection e order. Cursor
malformado ou reutilizado com outro contexto falha antes de query/projection,
sem expor cursor bruto em decision, metadata, logs ou projection. A saida
persistivel recebe somente `qvhash_v1_audit_cursor_*` e metadata booleana de
estado do cursor.

Justificativa: provider ids, file ids, tickets, idempotency keys e cursores
podem virar identificadores duraveis sensiveis se forem persistidos crus ou
compartilhados entre tenants. O contrato tenant-scoped reduz correlacao
indevida antes de banco, audit store, endpoint, suporte real, exportacao, RAG
real, storage, WhatsApp, Mercado Pago ou observability provider.

## ADR-0025 - Adocao de hash tenant-scoped em WhatsApp e Files

Status: Aceita.

Decisao: aplicar o helper `tenant-scoped-hash` nas primeiras superficies de
referencias tecnicas fora do audit read. O `WhatsAppAuditSafeLogSummary` deixa
de carregar `idempotencyKey`, `providerEventId` e `providerMessageId` crus e
passa a expor apenas `idempotencyKeyHash`, `providerEventIdHash` e
`providerMessageIdHash` quando houver tenant resolvido. O evento normalizado
mantem os ids crus como contrato interno de ingestao/idempotencia, mas o safe
log persistivel fica minimizado.

Files passa a tratar `FileUploadFutureStorageReference` como contrato de
planejamento, nao como caminho real. A referencia futura nao retorna `uploadId`
ou `objectKey` crus; retorna `uploadIdHash`, `objectKeyHash`, template
provider-free e flags de URL/storage. File access safe log tambem recebe
`fileIdHash` e `objectKeyHash`, sem expor object key, URL, token, nome original
ou conteudo.

Justificativa: WhatsApp e arquivos sao as primeiras entradas de dados clinicos
e midias. IDs de provider, idempotency keys, upload ids e object keys podem
virar rastreadores duraveis ou vazar estrutura interna se forem persistidos
por logs/auditoria/admin. A mudanca reduz esse risco sem conectar storage,
WhatsApp real, banco, fila, audit store, LLM, embeddings, vector DB ou dados
reais.

## ADR-0026 - Adocao de hash tenant-scoped em safe logs RAG

Status: Aceita.

Decisao: aplicar o helper `tenant-scoped-hash` ao safe log provider-free do RAG
clinico. `RagClinicalSafeLog` deixa de expor `requestId` cru e passa a expor
`requestIdHash`. Referencias de fontes, documentos e itens de evidencia passam
a aparecer apenas como `sourceIdHashes`, `documentIdHashes` e
`evidenceIdHashes` quando houver tenant confiavel. `metadataRedacted` recebe
apenas hashes e contagens (`sourceHashCount`, `documentHashCount`,
`evidenceHashCount`), sem query text, chunks, excerpts, findings, URLs, ids de
documentos privados ou identificadores crus.

Os contratos internos de `retrieval`, `sourcePolicy`, `evidence` e `citations`
mantem IDs crus neste momento porque ainda sao usados para validacao de
citacao, integridade de evidencias e sintese pelo Coordenador AI. Esses objetos
nao devem ser persistidos em logs/admin/support/export sem uma projecao segura
dedicada. A proxima rodada deve tratar source policy/citations publicas e
billing antes de qualquer RAG real, PubMed, revista cientifica, vector DB,
embeddings, banco, observability sink ou endpoint.

Justificativa: o RAG sera baseado em revistas e bases cientificas, mas IDs de
fonte/documento/evidencia tambem podem virar rastreadores duraveis ou revelar
estrutura interna de indices e documentos. A mudanca prepara a entrada futura de
fontes cientificas reais sem conectar providers e sem ampliar superficie LGPD.

## ADR-0027 - Adocao de hash tenant-scoped em billing seguro

Status: Aceita.

Decisao: aplicar o helper `tenant-scoped-hash` nas superficies seguras de
billing/trial e do contrato provider-free de Mercado Pago. `auditSafeMetadata`
de billing deixa de permitir `provider_event_id`, `last_provider_event_id` e
`converted_by_provider_event_id` crus e passa a permitir
`provider_event_id_hash`, `idempotency_key_hash`,
`last_provider_event_id_hash` e `converted_by_provider_event_id_hash`.

Os campos internos `providerEventId` e `idempotencyKey` continuam existindo em
`BillingWebhookEnvelope`, `BillingProviderEvent`, `BillingIdempotencyDecision`
e no schema planejado, porque idempotencia, deduplicacao e reconciliacao de
webhook precisam de referencias operacionais. Esses campos nao devem ser
copiados para logs, audit metadata, admin/support/export ou observabilidade sem
hash tenant-scoped.

Justificativa: eventos de pagamento e idempotency keys podem se tornar
rastreadores duraveis entre tenants, suporte, exportacoes e logs. A adocao de
hash reduz risco LGPD e prepara Mercado Pago recorrente sem conectar checkout,
webhook real, provider SDK, banco, fila, rede, dado real ou segredo.

## ADR-0028 - Adocao de hash tenant-scoped em referencias de suporte

Status: Aceita.

Decisao: aplicar o helper `tenant-scoped-hash` a referencias tecnicas de ticket
de suporte nas superficies seguras de admin, suporte interno, governance
metadata e leitura de auditoria. `supportTicketId` continua sendo um dado
interno/transiente da justificativa de suporte, mas `auditSafeMetadata` e
`metadataRedacted` passam a expor apenas `supportTicketIdPresent` e
`supportTicketIdHash` quando existe tenant confiavel e o ticket parece uma
referencia tecnica.

Quando o valor informado como ticket aparenta ser texto clinico, URL, token,
payload ou valor livre, o contrato falha para hash duravel e preserva somente a
flag de presenca, sem copiar o valor bruto. A leitura de auditoria tambem
preserva `supportTicketIdHash` ja persistido e remove `supportTicketId` cru ao
reprojetar `metadataRedacted`.

Justificativa: tickets de suporte podem virar identificadores duraveis entre
admin, suporte, auditoria, exportacoes e observabilidade. O hash escopado por
tenant reduz correlacao indevida e evita que texto de suporte seja usado como
canal indireto de dados clinicos, sem conectar ferramenta de suporte real,
banco, audit store, endpoint, storage, observability sink, provider SDK, LLM,
embeddings, vector DB, dado real ou segredo.

## ADR-0029 - Projecao segura de RAG source policy e citations

Status: Aceita.

Decisao: criar uma projecao provider-free dedicada para transformar
`RagClinicalCoordinatorPackage` em uma superficie segura para admin, suporte,
auditoria, export e fronteira do coordenador. O pacote interno continua rico e
restrito ao fluxo RAG -> Coordenador AI -> Compliance, pois ainda precisa de
`retrieval`, `sourcePolicy`, `evidence`, `citations`, `SourceReference` e IDs
crus para validar fonte, evidencia e sintese.

A nova projecao publica somente status, surface, contagens, outcome da policy,
hashes tenant-scoped, codigos de blocks/warnings, severidade, source type,
bucket, evidence strength e flags booleanas. Ela nao expõe `sourceId`,
`documentId`, `evidenceId`, `citationId`, `SourceReference`, label de citacao,
titulo, URL, citation string, matched query terms, pergunta sanitizada,
excerpt, finding, prompt, chunk, texto clinico ou documento do usuario. Quando
nao ha `organizationId` confiavel, a projecao omite hashes em vez de reutilizar
identificadores ou criar correlacao fora do tenant.

Justificativa: o RAG sera baseado em revistas cientificas, guidelines e outras
fontes confiaveis, mas os contratos internos de validacao ainda podem carregar
IDs e referencias sensiveis. Separar o pacote interno da projecao segura evita
que admin, suporte, exportacao, auditoria ou observabilidade recebam dados crus
antes de qualquer PubMed, revista real, LLM, embeddings, vector DB, banco,
endpoint, audit store, storage, dado real ou segredo.

## ADR-0030 - Salt readiness para tenant-scoped hashes

Status: Aceita para contrato provider-free.

Decisao: criar um contrato central de readiness para salt material usado em
hashes tenant-scoped. O contrato atual e provider-free: nao le secrets, nao
consulta secret manager, nao acessa banco, rede, storage, fila, provider, LLM,
embeddings ou vector DB, e nunca retorna salt material bruto. Ele permite salts
placeholder apenas fora de producao e marca esses casos como
`productionReady=false`. Em producao, falha fechado quando detectar salt
provider-free, placeholder, contract/test/dummy/fake/example, ausencia de
purpose/version/material, material curto, source manager desconhecido,
ausencia de politica de rotacao ou rotacao vencida.

Justificativa: os hashes tenant-scoped reduzem vazamento de IDs tecnicos, mas
salt hardcoded e exportado nao e segredo e permitiria recomputacao/correlacao
em producao. Antes de endpoints reais, Mercado Pago, WhatsApp, storage,
auditoria, suporte, observabilidade, RAG cientifico ou banco real, cada
superficie precisa de salt server-side, ownership, rotacao e rollback
documentados. O contrato atual transforma esse risco em gate testavel sem
conectar credenciais reais.

## ADR-0031 - Safe repository and endpoint surface contracts

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateSafeSurfaceContract` como gate provider-free antes de
qualquer repository, endpoint, queue, suporte, exportacao ou observabilidade
consumir payload persistivel. O contrato exige `organizationId` resolvido no
servidor e `correlationId`, inspeciona a superficie recebida, nunca retorna nem
persiste o payload, e nega chaves/valores associados a texto clinico bruto,
payload de provider, prompt, URL, segredo, conteudo de arquivo, IDs crus de RAG,
dados de pagamento, dados cross-tenant e flags de runtime provider/DB/storage/
queue/export.

`allowed=true` nao e permissao generica: consumers devem checar tambem
`safeForRepository` ou `safeForEndpoint` conforme a fronteira. A saida segura
do contrato contem apenas outcome, codigos de violacao, contagens,
`metadataRedacted` e flags provider-free. Neste marco nao ha endpoint real,
repository real, Prisma Client, banco, storage, fila, provider, dado real ou
segredo.

Justificativa: as fases anteriores criaram superficies seguras para audit,
admin, suporte, export, RAG, billing, files e WhatsApp, mas uma futura camada
de repository/endpoint poderia acidentalmente aceitar o pacote interno rico ou
payload cru. Este gate torna essa fronteira testavel antes de abrir banco,
rotas, audit store, observability sink, suporte real ou exportacao real.

## ADR-0032 - Safe surface fake adapters provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `planProviderFreeSafeSurfaceAdapter` como adapter fake e
deterministico para futuras fronteiras de repository e endpoint. O adapter nao
executa rota, repository, Prisma Client, banco, storage, fila, provider,
observabilidade, suporte, exportacao, LLM, embeddings ou vector DB. Ele aceita
apenas uma decisao previa de `evaluateSafeSurfaceContract`, exige que o
consumer correto esteja aprovado (`safeForRepository` ou `safeForEndpoint`) e
tambem nega operacoes incompativeis com o adapter, como endpoint tentando
`append_audit_event` ou repository tentando `return_safe_status`.

A saida do adapter e somente um plano seguro: `payloadAccepted=false`,
`payloadReturned=false`, `payloadPersisted=false`, `repositoryWriteExecuted=false`,
`routeHandlerExecuted=false`, `responseBodyCreated=false`,
`providerBacked=false` e metadata redigida. O plano nunca inclui payload
inspecionado, texto clinico, provider payload, prompt, URL, segredo, dado de
pagamento, arquivo, dado real ou identificador cru.

Justificativa: depois do gate de superficies seguras, a proxima falha provavel
seria uma camada de adapter futura usar uma decisao certa no lugar errado ou
transformar o plano em execucao prematura. Este contrato cria uma ponte
testavel entre policy e implementacao real sem abrir banco, rota, provider ou
dado sensivel.

## ADR-0033 - Safe surface DTO schemas before runtime adapters

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateSafeSurfaceDto` como gate provider-free de DTOs
explicitos por superficie antes de qualquer repository, endpoint, fila,
suporte, exportacao ou observabilidade real consumir dados persistiveis. O
primeiro slice cobre `admin_dashboard_snapshot`, `audit_read_query`,
`future_export_manifest` e `rag_safe_surface_projection`. Superficies ainda sem
payload positivo aprovado, como `admin_support_access`, `billing_safe_metadata`,
`files_safe_metadata` e `whatsapp_safe_metadata`, ficam bloqueadas com
`deny_unsupported_surface` ate ganharem schema proprio.

Todo DTO tenant-scoped exige `organizationId` resolvido no servidor e
`correlationId` gerado no servidor. O avaliador nega chaves top-level fora da
allow-list da superficie, chaves aninhadas associadas a conteudo clinico bruto,
provider payload, prompt, URL, segredo, source/reference cru, valores com
aparencia de URL/token/payload/prompt e flags runtime verdadeiras. A decisao
nunca retorna chaves desconhecidas, required keys, payload inspecionado ou
dado sensivel.

Justificativa: o safe surface contract por marcadores reduz risco, mas ainda
aceita `Record<string, unknown>`. DTOs por superficie fecham a porta antes do
adapter, diminuem falso negativo estrutural e impedem que uma superficie use o
payload de outra. O contrato segue sem banco, rota, Prisma, storage, fila,
provider, observabilidade, LLM, embeddings, vector DB, dado real ou segredo.

## ADR-0034 - Safe surface DTO schemas for billing files WhatsApp and support

Status: Aceita para contrato provider-free.

Decisao: estender `evaluateSafeSurfaceDto` com schemas explicitos para
`billing_safe_metadata`, `files_safe_metadata`, `whatsapp_safe_metadata` e
`admin_support_access`. Esses DTOs aceitam somente escopo tenant resolvido no
servidor, correlation id gerado no servidor, flags de redacao, counts, enums,
presence flags e hashes tenant-scoped. Dados crus de pagamento, arquivo,
WhatsApp, provider, suporte, URL, token, prompt, texto clinico, IDs crus,
assinaturas e tickets de suporte crus continuam bloqueados por chave, valor ou
runtime flag.

O schema de billing nao concede acesso clinico por si so; ele apenas valida
metadados seguros para superficies futuras. O schema de files permite presence
flags e contratos futuros, mas nao permite URL assinada, object key, nome
original ou conteudo. O schema de WhatsApp permite contagens e hashes, mas nao
mensagem, telefone, caption, raw webhook ou assinatura. O schema de suporte
permite justificativa codificada, hash de ticket, escopo temporal e auditoria,
mas nao acesso permanente, texto livre de justificativa ou conteudo clinico.

Justificativa: depois do primeiro slice DTO, as superficies que mais
concentram risco operacional ainda estavam bloqueadas. Esta decisao reduz a
lacuna antes de portas in-memory, endpoints, repositories ou observabilidade,
mantendo Mercado Pago, WhatsApp, storage, suporte real, banco, fila, LLM,
embeddings, vector DB, dado real e segredo fora do runtime.

## ADR-0035 - Composed safe surface gate before in-memory ports

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateSafeSurfaceComposedGate` como gate composto e
provider-free para futuras portas in-memory, repositories e endpoints. O gate
so permite `allow_composed_gate` quando tres decisoes independentes estao
aprovadas e coerentes: `evaluateSafeSurfaceDto`, `evaluateSafeSurfaceContract`
e `planProviderFreeSafeSurfaceAdapter`.

O gate compara surface, consumer, tenant, correlation id, adapter e operation.
Ele tambem revalida versoes e invariantes de nao-execucao: nenhum payload
aceito, retornado ou persistido; nenhum repository write, route handler ou
response body criado; nenhuma chamada a DB, Prisma, auth, API externa, storage,
fila, provider, LLM, embeddings, vector DB, rede, dado real ou segredo. Decisoes
adulteradas com `allowed=true` mas flags inconsistentes falham com
`deny_invalid_decision`.

Justificativa: DTO, safe surface contract e fake adapter isolados ainda podem
ser usados incorretamente por uma camada futura. O contrato composto fecha
surface drift, consumer drift, tenant drift, correlation drift e adapter drift
antes de qualquer porta in-memory ou runtime real existir.

## ADR-0036 - Provider-free in-memory port plan after composed gate

Status: Aceita para contrato provider-free.

Decisao: criar `planProviderFreeInMemorySafeSurfacePort` como plano de porta
in-memory nao executavel para futuras fronteiras de repository e endpoint. A
porta aceita somente uma decisao composta com `allowed=true` e
`outcome=allow_composed_gate`, produzida pelo gate que ja validou DTO, safe
surface contract e fake adapter plan.

O plano exige que `in_memory_repository_port` consuma apenas gates com
`consumer=repository` e `adapter=fake_repository`, e que
`in_memory_endpoint_port` consuma apenas gates com `consumer=endpoint` e
`adapter=fake_endpoint`. Quando informados, `expectedSurface` e
`expectedOperation` tambem precisam bater com a decisao composta.

A porta revalida versao, outcome, surface/consumer/adapter/operation e todos os
invariantes provider-free e non-executing. Decisoes forjadas com
`payloadPersisted`, `providerBacked`, `responseBodyCreated`, provider calls, DB,
storage, fila ou dado real sao negadas antes de qualquer planejamento.

Tambem foi ajustado o safe surface contract para tratar
`storageProviderConfigured` e `urlReturned` como flags runtime explicitas:
quando falsas, elas podem existir em manifestos futuros; quando verdadeiras,
geram violacoes `storage_provider_configured` e `url_returned`.

Justificativa: a porta in-memory e o primeiro ponto em que um implementador
poderia transformar contrato em pseudo-runtime. Por isso ela permanece sem
storage em memoria, sem payload aceito, sem payload retornado, sem escrita,
sem rota, sem response body, sem banco, sem provider, sem rede e sem dado real.
Ela e apenas uma prova mecanica de que a futura implementacao tera de passar
pelo gate composto antes de abrir qualquer runtime.

## ADR-0037 - Provider-free local fake adapter plan after in-memory port

Status: Aceita para contrato provider-free.

Decisao: criar `planProviderFreeLocalSafeSurfaceFakeAdapter` como plano de fake
local tipado, ainda nao executavel, para futuras implementacoes controladas de
repository e endpoint. O plano aceita somente `SafeSurfaceInMemoryPortPlan` e
nao aceita payload, DTO, safe surface payload, composed gate cru, request HTTP,
response body, linhas de auditoria, chunks de RAG ou conteudo clinico.

O fake local de repository exige `in_memory_repository_port`; o fake local de
endpoint exige `in_memory_endpoint_port`. Quando informados,
`expectedSurface` e `expectedOperation` precisam bater com a porta aprovada. O
plano tambem revalida versao, `outcome=allow_in_memory_port_plan`, surface,
operation, tenant e correlation em `metadataRedacted`, alem de todos os flags
provider-free e non-executing.

Denials usam mensagens fixas e nao copiam `requiredActions` vindas de planos
negados ou forjados. Isso evita que valores inseguros sejam ecoados por uma
decisao adulterada. A saida continua sem runtime local criado, sem storage em
memoria, sem payload aceito, sem payload retornado, sem payload persistido, sem
repository write, sem route handler, sem response body, sem DB, sem storage,
sem fila, sem provider, sem rede e sem dado real.

Justificativa: depois da porta in-memory, a proxima tentacao seria criar um
fake local que ja se comporta como runtime. Esta ADR mantem o marco como plano
audivel e testavel, sem pseudo-persistencia nem atalho para modulo clinico,
Mercado Pago, WhatsApp, storage, observabilidade, LLM, embeddings ou vector DB.

## ADR-0038 - Static safe surface boundary guard

Status: Aceita para contrato provider-free.

Decisao: criar `scripts/check-safe-surface-boundary.mjs` e
`tests/static/safe-surface-boundary-expected.json` como guarda estatica da cadeia
safe surface provider-free. O check valida allow-list de imports relativos,
marcadores obrigatorios, ausencia de imports/provider fragments proibidos,
ausencia de marcadores runtime e flags que precisam permanecer falsas em:
`safe-surface-contract`, `safe-surface-dtos`, `safe-surface-adapters`,
`safe-surface-composed-gate`, `safe-surface-in-memory-port` e
`safe-surface-local-fake-adapter`.

O check passa a integrar a suite estatica agregada antes de traceability. Ele
nao substitui testes unitarios, typecheck, lint, build, integracao, e2e,
seguranca, avaliacao clinica ou revisao legal. Ele existe para impedir que a
cadeia safe surface ganhe acoplamento prematuro com Prisma, Next routes,
storage, filas, providers, auth, rede, IA ou runtime real enquanto estes
contratos ainda forem provider-free.

Justificativa: a cadeia safe surface agora tem varias camadas encadeadas. Mesmo
com testes unitarios, uma importacao acidental de provider, uma flag runtime
verdadeira ou um marker de execucao real poderia abrir caminho para banco, rota,
storage, fila, API externa, LLM, observabilidade ou payload sensivel antes dos
gates de integracao. Um check estatico dedicado transforma essa fronteira em
contrato permanente dentro da suite de governanca.

## ADR-0039 - Provider-free local fake runtime dry run

Status: Aceita para contrato provider-free.

Decisao: criar `runProviderFreeLocalSafeSurfaceFakeRuntime` como primeiro
runtime local fake controlado depois de `planProviderFreeLocalSafeSurfaceFakeAdapter`.
Este runtime executa apenas um dry-run deterministico e payload-free, consumindo
somente planos `allow_local_fake_adapter_plan`. Ele separa runtime de repository
e runtime de endpoint, revalida adapter, surface, operation, tenant,
correlation, versao, outcome e todos os invariantes provider-free antes de
retornar um recibo deterministico seguro.

O dry-run nao aceita payload, nao retorna payload, nao persiste payload, nao
cria storage em memoria, nao escreve repository, nao executa route handler, nao
cria response body, nao chama DB, Prisma, auth, provider, storage, fila,
observabilidade, rede, LLM, embeddings, vector DB, WhatsApp, Mercado Pago ou
dado real. Planos negados ou forjados usam acoes fixas e nao ecoam valores
inseguros de `reasons` ou `requiredActions`.

Justificativa: a cadeia safe surface precisava sair de plano puro para uma
primeira execucao local controlada, mas sem abrir persistencia, rota ou provider.
O dry-run permite testar a composicao completa ate um ponto executavel e ainda
mantem as fronteiras de LGPD, seguranca clinica e ausencia de dados reais antes
de qualquer adapter real.

## ADR-0040 - Provider-free repository and endpoint interface contract

Status: Aceita para contrato provider-free.

Decisao: criar `bindProviderFreeSafeSurfaceRepositoryEndpointInterface` como
contrato de interface para futuras camadas de repository e endpoint, consumindo
somente `SafeSurfaceLocalFakeRuntimeDryRun`. A interface de repository exige
`local_fake_repository_runtime`; a interface de endpoint exige
`local_fake_endpoint_runtime`. O contrato revalida versao, outcome, dry-run
executado, recibo enum-only, surface, operation, tenant, correlation e todos os
flags provider-free/non-executing antes de retornar
`allow_provider_free_interface_contract`.

Este contrato nao e repository, endpoint, handler HTTP, cache, storage em
memoria, persistencia, adapter Prisma, fila, provider, suporte, exportacao,
observabilidade, LLM, embeddings ou vector DB. Ele tambem nao aceita payload,
nao retorna payload, nao persiste payload, nao cria response body e nao ecoa
valores inseguros de dry-runs negados ou forjados.

Justificativa: antes de abrir qualquer repository ou endpoint real, o projeto
precisa de uma fronteira mecanica que prove que a cadeia safe-surface completa
foi executada e validada. A interface provider-free permite preparar o contrato
de consumo futuro sem criar persistencia, rota, storage, provider ou superficie
de vazamento de dados clinicos, pagamento, arquivo, prompt ou tenant.

## ADR-0041 - Provider-free repository and endpoint shell contracts

Status: Aceita para contrato provider-free.

Decisao: criar `bindProviderFreeSafeSurfaceRepositoryEndpointShell` como shell
de repository/endpoint depois da interface provider-free. O shell de repository
exige `provider_free_repository_interface`; o shell de endpoint exige
`provider_free_endpoint_interface`. O contrato revalida versao, outcome,
interface pronta, dry-run verificado, surface, operation, tenant, correlation e
todos os flags provider-free/non-executing antes de retornar
`allow_provider_free_shell_contract`.

O shell nao expoe metodo futuro, nao aceita payload, nao retorna payload, nao
persiste payload, nao cria storage em memoria, nao escreve repository, nao
executa route handler, nao cria response body, nao chama DB, Prisma, auth,
provider, storage, fila, observabilidade, rede, LLM, embeddings, vector DB,
WhatsApp, Mercado Pago ou dado real.

Justificativa: a interface provider-free prova que a cadeia safe-surface foi
executada. O shell adiciona a proxima fronteira de consumo para futuros adapters
sem ainda expor metodos ou aceitar payloads. Isso permite preparar a arquitetura
de repositories/endpoints em marcos pequenos, mantendo LGPD, seguranca clinica e
ausencia de dados reais antes de qualquer implementacao operacional.

## ADR-0042 - Provider-free repository and endpoint method descriptors

Status: Aceita para contrato provider-free.

Decisao: criar `describeProviderFreeSafeSurfaceRepositoryEndpointMethod` como
descritor provider-free de metodos futuros para repository e endpoint. O
descritor consome somente `SafeSurfaceRepositoryEndpointShellContract`; descritores
de repository exigem `provider_free_repository_shell` e descritores de endpoint
exigem `provider_free_endpoint_shell`. Cada descritor mapeia um metodo futuro
para uma operacao enum-only ja aprovada pela cadeia safe-surface.

O contrato revalida versao, outcome, shell pronto, interface verificada,
surface, operation, tenant, correlation, operacao do metodo e todos os flags
provider-free/non-executing antes de retornar
`allow_provider_free_method_descriptor`.

O descritor nao e metodo executavel, repository real, endpoint real, handler,
storage em memoria, persistencia, resposta HTTP, adapter Prisma, fila,
provider, suporte, exportacao, observabilidade, LLM, embeddings ou vector DB.
Ele tambem nao aceita payload, nao retorna payload, nao persiste payload, nao
torna metodo chamavel e nao ecoa valores inseguros de shells negados ou
forjados.

Justificativa: antes de expor qualquer metodo futuro de repository ou endpoint,
o projeto precisa de um descritor mecanico que prove que o shell provider-free
foi aprovado e que o metodo ainda e apenas contrato, nao execucao. Isso permite
avancar a arquitetura em passos pequenos, mantendo fronteiras de LGPD,
seguranca clinica e ausencia de dados reais.

## ADR-0043 - Provider-free repository and endpoint method registry

Status: Aceita para contrato provider-free.

Decisao: criar `registerProviderFreeSafeSurfaceRepositoryEndpointMethods` como
registry provider-free e nao chamavel para agregar descritores de metodos
futuros de repository e endpoint. O registry de repository exige somente
`provider_free_repository_method_descriptor`; o registry de endpoint exige
somente `provider_free_endpoint_method_descriptor`.

O contrato revalida versao, outcome, descritor pronto, shell verificado,
surface, operation, tenant, correlation, duplicidade, operacoes obrigatorias e
todos os flags provider-free/non-executing antes de retornar
`allow_provider_free_method_registry`.

O registry nao e metodo executavel, repository real, endpoint real, handler,
storage em memoria, persistencia, resposta HTTP, adapter Prisma, fila,
provider, suporte, exportacao, observabilidade, LLM, embeddings ou vector DB.
Ele tambem nao aceita payload, nao retorna payload, nao persiste payload, nao
torna metodo chamavel, nao vincula handler e nao ecoa valores inseguros de
descritores negados ou forjados.

Justificativa: antes de criar qualquer metodo ou adapter chamavel, o projeto
precisa de um ponto de agregacao que confirme quais descritores estao prontos
sem transformar esse preparo em execucao. Isso permite organizar o contrato de
repository/endpoint em um registro audivel e ainda manter LGPD, seguranca
clinica, ausencia de dados reais e bloqueio total de providers.

## ADR-0044 - Provider-free adapter readiness manifest

Status: Aceita para contrato provider-free.

Decisao: criar `createProviderFreeSafeSurfaceAdapterReadinessManifest` como
manifest provider-free e nao chamavel para declarar prontidao de adapters
futuros a partir do registry aprovado de metodos. O manifest de repository exige
`provider_free_repository_method_registry`; o manifest de endpoint exige
`provider_free_endpoint_method_registry`.

O contrato revalida versao, outcome, registry pronto, descritores verificados,
surface, operacoes obrigatorias, tenant, correlation e todos os flags
provider-free/non-executing antes de retornar
`allow_provider_free_adapter_readiness_manifest`.

O manifest tambem nega explicitamente qualquer tentativa de configuracao de
provider nessa camada. Ele nao e adapter executavel, metodo executavel,
repository real, endpoint real, handler, storage em memoria, persistencia,
resposta HTTP, adapter Prisma, fila, provider, suporte, exportacao,
observabilidade, LLM, embeddings ou vector DB. Ele tambem nao aceita payload,
nao retorna payload, nao persiste payload, nao torna adapter chamavel, nao
vincula handler e nao ecoa valores inseguros de registries negados ou forjados.

Justificativa: a autorizacao de trabalho permite avancar tudo que nao envolve
custo ou producao real. Este manifest cria a ultima fronteira local antes de
adapters chamaveis, deixando claro que provider, conta paga, credencial, deploy
e decisoes clinicas/juridicas continuam em gates separados.

## ADR-0045 - First-attendance policy contract for internal clinic support

Status: Aceita para contrato provider-free.

Decisao: criar um contrato provider-free de apoio ao primeiro atendimento que
fixa o fluxo correto do produto antes de novas integracoes reais. O tutor,
cliente ou responsavel pelo animal nao conversa diretamente com a IA do Quick
Vet 2. O canal de IA e usado pela equipe autorizada da clinica, hospital
veterinario ou pet shop, dentro do plano ou trial da organizacao. O contrato
valida canal de entrada, papel interno, gate comercial, contexto minimo,
tentativa de acesso direto do tutor e suspeita de emergencia antes de permitir
consulta clinica interna.

Emergencia gera apenas encaminhamento imediato e nao deve ser atrasada por
billing, trial, RAG, diagnostico ou dose. Atendente e limitado a triagem
operacional; estudante e limitado a apoio educacional; veterinario validado
pode receber apoio profissional cauteloso, sem diagnostico definitivo nem
prescricao autonoma. A decisao retorna apenas sumario seguro e metadados de
controle, sem texto clinico bruto, dados pessoais, telefone, arquivo, prompt,
provider payload ou segredo.

Justificativa: o posicionamento comercial e clinico do QuickVet Pro depende de
nao confundir suporte interno da equipe com atendimento automatizado ao tutor.
Transformar esse fluxo em contrato testavel reduz risco juridico, clinico,
LGPD, billing incorreto e drift de produto antes de WhatsApp real, IA real,
Mercado Pago, banco, storage, RAG ou dados reais.

## ADR-0046 - Launch readiness contract provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateLaunchReadiness` como contrato local e deterministico
para separar tres estados: demo local que pode continuar, piloto bloqueado e
producao bloqueada. O contrato recebe gates declarativos de auth, WhatsApp,
OpenAI, Mercado Pago, storage, RAG, clinico/juridico, deploy e incident
response. Ele retorna bloqueadores, acoes locais possiveis, decisao de
prontidao e sumario seguro sem expor evidencias brutas, payloads, dados
clinicos, telefones, documentos, tokens ou segredos.

O contrato falha fechado para trafego real quando ha pedido de provider real,
saida clinica de producao ou acao com custo. Tambem mantem producao bloqueada
enquanto houver pendencia de credenciais, aprovacao de custo, aprovacao
legal/LGPD, aprovacao clinica, webhook seguro, tenant runtime, curadoria de RAG
com revistas cientificas, retencao de storage, hardening de deploy ou runbook
de incidente.

Justificativa: o usuario autorizou avancar tudo que nao depende dele, mas
exigiu pergunta somente quando houver custo ou decisao externa. Este contrato
transforma essa regra operacional em uma fronteira testavel e exibida na tela
de seguranca, permitindo acelerar trabalho local sem confundir demo com uso
real, pago ou clinico em producao.

## ADR-0047 - Auth/RBAC/tenant runtime readiness provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuthRuntimeReadiness` no modulo `auth` para avaliar,
sem provider real, se sessao, RBAC, tenant runtime, perfil clinico, isolamento
cross-tenant, suporte/admin e audit metadata estao prontos para dados reais. O
contrato e deterministico, nao usa banco, rede, SDK externo, credenciais,
usuarios reais, dados clinicos reais ou dados de organizacao reais.

O contrato bloqueia dados reais e producao quando auth real nao esta
configurado, `local_dev` aparece em runtime de producao, sessao server-side nao
e obrigatoria, vencimento de sessao nao falha fechado para valores ausentes,
expirados, revogados ou malformados, tenant nao e resolvido no servidor,
membership ativo nao e exigido, matriz RBAC nao existe, papel de organizacao e
perfil clinico sao misturados, validacao de CRMV/RA/vinculo nao e exigida,
leitura/escrita/RAG cross-tenant nao sao bloqueados, suporte/admin nao e
tenant-scoped, auditoria nao e metadata-only ou log sensivel bruto e permitido.

Justificativa: o proximo salto do QuickVet Pro e sair de demo para piloto
controlado. Antes de integrar Clerk/Supabase/Auth.js, banco, WhatsApp real ou
OpenAI real, a fronteira de auth precisa impedir que uma sessao valida vire
permissao clinica, que um papel administrativo vire CRMV aprovado, ou que uma
organizacao consiga ler dados de outra.

## ADR-0048 - Auth route guard scaffold provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuthRouteGuard` no modulo `auth` como guard puro para
rotas scaffold. O contrato compoe `decideAuthAccess`, `decideTenantAccess` e
`AuthRuntimeReadinessResult` para decidir se uma rota publica, app, admin, API,
billing, files, RAG ou WhatsApp pode seguir no modo scaffold. Ele nao instala
middleware real, nao chama banco, rede, SDK de auth, storage, billing,
WhatsApp, IA, RAG ou provider externo.

O guard bloqueia rota protegida sem sessao, bloqueia dados reais quando a
readiness de auth runtime nao permite, bloqueia producao quando runtime nao
esta pronto, rejeita `organizationId` vindo do cliente como fonte autoritativa
de tenant, exige tenant server-side para permissoes RBAC e nega permissao
insuficiente antes da execucao da rota. A metadata de auditoria e allow-list e
nao inclui organizationId, email, telefone, token, cookie, payload clinico,
prompt, provider payload, pagamento ou detalhes brutos da rota.

Justificativa: antes de conectar auth real, e preciso que a aplicacao tenha uma
fronteira testavel para distinguir rota publica, rota protegida, tenant
server-side confiavel, permissao RBAC e bloqueio de dados reais. Isso evita que
um parametro enviado pelo cliente seja usado para trocar tenant ou que uma
sessao autenticada vire autorizacao completa.

## ADR-0049 - Auth route registry provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `AUTH_ROUTE_REGISTRY` no modulo `auth` como catalogo estatico
das rotas scaffold atuais. O registry declara path, surface, kind, protecao,
sessao humana, assinatura de provider, mapeamento de tenant, exigencia de
organizacao ativa e permissao RBAC esperada para landing, dashboard,
onboarding, billing, WhatsApp, simulador, security, admin, APIs demo e webhook
do provider. O registry nao instala middleware, nao chama banco, rede, auth
real, storage, billing, WhatsApp, IA, RAG ou provider externo.

O catalogo separa duas excecoes deliberadas. `/onboarding` exige sessao humana,
mas nao exige organizacao ativa nem permissao RBAC porque precisa permitir a
criacao da primeira organizacao e o envio inicial de validacao CRMV/RA/vinculo.
`/api/whatsapp/official/webhook` nao usa sessao humana/RBAC porque e transporte
de provider; antes de trafego real ele deve exigir verificacao/assinatura do
provider, idempotencia e mapeamento de tenant no servidor.

As demais rotas protegidas exigem tenant server-side e permissao explicita, como
`organization.read`, `billing.manage`, `whatsapp.configure`,
`clinical.triage`, `audit.read` ou `admin.manage`. Todas as entradas mantem
`realDataAllowed: false` e `middlewareInstalled: false`, para nao confundir
contrato com protecao runtime real.

Justificativa: o guard de rotas ja sabe avaliar sessao, tenant e RBAC, mas a
aplicacao precisa de uma fonte unica para saber qual permissao cada superficie
deve exigir. Esse catalogo reduz drift entre UI, APIs demo, testes e futuro
middleware real, sem transformar webhook de provider em rota humana e sem
bloquear o primeiro cadastro de organizacao. Dados reais continuam bloqueados
ate provider e tenant runtime serem aprovados.

## ADR-0050 - Static auth route registry drift check

Status: Aceita para contrato provider-free.

Decisao: criar `scripts/check-auth-route-registry.mjs` como checagem estatica
provider-free para comparar as rotas descobertas em `src/app` com
`AUTH_ROUTE_REGISTRY`. A checagem considera apenas arquivos `page.*` e
`route.*` suportados pelo App Router, ignora componentes, arquivos internos e
segmentos privados, e exige que toda rota real tenha path, surface, sessao
humana/provider signature, tenant mapping e permissao RBAC declarados no
registry. O check fica ligado em
`scripts/check-static-suite.mjs` e documentado em
`tests/static/checks-manifest.json`.

A checagem preserva as duas excecoes intencionais do catalogo: `/onboarding`
exige sessao humana mas nao organizacao ativa, porque cria a primeira
organizacao; `/api/whatsapp/official/webhook` e transporte de provider e deve
ser protegido futuramente por assinatura/verificacao, idempotencia e tenant
mapping, nao por sessao humana.

O check nao instala middleware, nao chama auth provider, banco, storage,
WhatsApp, Mercado Pago, OpenAI, filas, rede ou qualquer provider externo. Ele
tambem nao usa dado real de usuario, organizacao, tutor, animal, clinica,
pagamento, provider payload ou segredo.

Justificativa: depois de criar o registry de rotas, o risco passa a ser drift:
uma nova tela ou API pode ser adicionada sem contrato de permissao. A checagem
estatica transforma isso em falha mecanica na suite, reduzindo risco de rota
sensivel sem RBAC, webhook tratado como rota humana, API demo confundida com
trafego real ou onboarding inicial bloqueado por regra de tenant indevida.

## ADR-0051 - Real auth adapter contract provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateRealAuthAdapterContract` no modulo `auth` para avaliar,
sem SDK real, sem credenciais e sem provider externo, se a futura integracao de
Clerk, Supabase Auth ou Auth.js respeita as fronteiras de sessao server-side,
tenant server-side, membership local, RBAC, separacao entre role operacional e
perfil clinico, metadata segura, segredo server-side e revogacao de sessao. O
contrato tambem mantem uma matriz provisoria de candidatos em
`AUTH_PROVIDER_CANDIDATES`.

Clerk fica como hipotese recomendada para MVP B2B pela velocidade em Next.js e
suporte a organizacoes, membros, roles e permissions. Supabase Auth permanece
viavel se o produto consolidar banco, storage e vector no Supabase com RLS bem
desenhado. Auth.js permanece como alternativa de maior controle, mas com maior
responsabilidade de engenharia e hardening. Nenhum destes caminhos instala SDK,
middleware real, credenciais, custo, usuarios reais, tenants reais, dados
clinicos reais ou trafego de producao neste marco.

O contrato falha fechado quando provider real nao esta configurado, sessao nao
e resolvida no servidor, expiracao nao e validada, tenant nao e server-side,
membership/RBAC nao foram sincronizados, metadata editavel pelo usuario vira
autoridade, permissao custom nao e legivel no servidor, segredo pode vazar,
payload bruto de provider pode ser logado ou Auth.js usa JWT-only sem estrategia
de revogacao. Qualquer custo, credencial, dado real ou producao exige perguntar
ao usuario antes de prosseguir.

Justificativa: o Quick Vet precisa acelerar MVP sem transformar login em
autoridade clinica nem acoplar modulos clinicos a um fornecedor. Um contrato
provider-free permite comparar fornecedores, fixar requisitos de seguranca e
testar bloqueios antes de instalar Clerk, Supabase Auth, Auth.js ou qualquer
middleware real.

## ADR-0052 - Auth provider selection provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `selectAuthProviderAdapter` no modulo `auth` para escolher, sem
SDK real, sem credenciais, sem middleware, sem banco e sem rede, qual adapter
de autenticacao pode ser usado em cada runtime. `local_dev` so pode retornar
`LocalAuthAdapter` quando o guard local permitir ambiente `development` ou
`test` com opt-in explicito. Clerk, Supabase Auth e Auth.js retornam
`UnavailableRealAuthAdapter`, um placeholder fail-closed que preserva o provider
solicitado e responde `session_unavailable` ou `unsupported_operation` sem
processar dados reais. Provider desconhecido, contrato de provider divergente ou
runtime bloqueado impedem a selecao de adapter.

O seletor tambem fixa que provider real indisponivel nunca cai para
`local_dev`. Isto impede que falta de SDK, erro de configuracao, credencial
ausente, ambiente de producao ou falha externa autentique usuario com fixture
local. A camada retorna apenas resumo seguro, contagem de motivos, acoes
necessarias e limitacoes, sem ecoar session id, token, cookie, email, telefone,
CRMV, RA, payload bruto do provider, dados de tutor, animal, exame ou historico
clinico.

Justificativa: o produto precisa andar rapido com testes locais e demo segura,
mas o caminho para login real nao pode abrir uma porta silenciosa para dados de
cliente. Um seletor provider-free deixa explicito que fixture local e ferramenta
de desenvolvimento, nao fallback operacional. O futuro adapter real so deve ser
ativado depois de escolha de provider, aprovacao de custo, credenciais,
middleware, LGPD, tenant isolation, RBAC e testes de integracao.

## ADR-0053 - Provider identity mapping candidate provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateProviderIdentityMapping` no modulo `auth` para avaliar
quando uma identidade de Clerk, Supabase Auth ou Auth.js pode gerar apenas um
candidato seguro de identidade interna do Quick Vet. O contrato nao autentica
usuario real, nao cria sessao, nao consulta banco, nao instala SDK, nao chama
rede, nao usa credenciais e nao processa dados reais. `local_dev` e `unknown`
falham fechado neste contrato, porque o objetivo e proteger o caminho de
providers reais para identidade interna.

O mapper exige subject de provider presente, verificado no servidor e vindo de
fonte confiavel como server session, webhook verificado ou link interno. Email,
telefone, nome de exibicao, role de provider e metadata editavel nao podem virar
`UserId`, tenant, permissao, assinatura ou autoridade clinica. O candidato so
pode apontar para usuario interno quando o link interno existe, organizacao
ativa foi resolvida server-side, membership interna esta ativa, RBAC foi
mapeado e perfil clinico foi carregado do estado interno do Quick Vet. Mesmo
quando o candidato esta pronto, `canUseRealData`, `productionAllowed` e
`canAuthenticateUser` permanecem falsos neste marco provider-free.

Justificativa: a plataforma precisa conectar futuramente login real ao dominio
Quick Vet sem deixar o provider externo decidir acesso clinico, tenant, billing
ou permissao administrativa. Separar "provider subject confiavel" de "usuario
interno autorizado" reduz risco de LGPD, cross-tenant, metadata editavel, role
visual confundida com CRMV/RA e fallback local indevido.

## ADR-0054 - Auth safe metadata profile

Status: Aceita para contrato provider-free.

Decisao: criar `auth-safe-metadata` como perfil central de metadados seguros
para eventos de autenticacao. O perfil permite apenas escalares de estado
operacional, como superficie, acao, provider, outcome, decision, adapter kind,
contagens, flags de tenant/RBAC, flags de runtime e booleans de inclusao
sensivel. Ele bloqueia subject cru, session id, identity id, claims, metadata
editavel, token, cookie, authorization, email, telefone, nome, CRMV, RA, payload
bruto, URL, webhook, arquivo, imagem, PDF, mensagem, prompt e texto clinico.

O helper `createAuthSafeMetadata` passa a ser usado pelo route guard, pela
selecao de provider e pelo mapping de identidade. As saidas preservam apenas
codigos, contagens, booleans e enums seguros; nao incluem ids de usuario,
organizacao, rota ou provider subject. O perfil continua sem SDK, banco, rede,
credenciais, middleware, dados reais, provider externo ou custo.

Justificativa: os contratos anteriores ja bloqueiam acesso indevido, mas os
eventos de auth tambem precisam de uma fronteira unica para nao vazar PII,
segredos ou dados clinicos por logs e auditoria. Centralizar o perfil reduz
drift entre guard, provider selection e identity mapping, e cria uma base para
auditoria real antes de ligar qualquer provider de producao.

## ADR-0055 - Provider identity repository contract

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateProviderIdentityRepositoryContract` no modulo `auth`
para declarar e validar, sem banco real, SDK, rede, middleware, credenciais,
custo ou dados reais, a ponte entre subject de provider real e usuario interno
do Quick Vet. O contrato exige provider suportado, subject resolvido em fonte
server-side confiavel, lookup por hash/fingerprint, interface de repository
declarada, link interno unico, organizacao ativa resolvida no servidor,
membership ativa, RBAC declarado, separacao entre role operacional e perfil
clinico, perfil clinico vindo do estado interno e metadados seguros.

O contrato so gera `mappingInput` para `evaluateProviderIdentityMapping` quando
todos os guardrails estao verdes. Ele nunca autentica usuario real, nunca
retorna `Membership`, nunca retorna `ClinicalProfile`, nunca retorna subject
cru, nunca registra payload bruto de provider e nunca cai para `local_dev`
quando Clerk, Supabase Auth ou Auth.js falham ou estao incompletos. Qualquer
custo, credencial, dado real ou trafego de producao exige pergunta explicita ao
usuario antes de prosseguir.

Justificativa: o SaaS precisa liberar a IA via WhatsApp apenas para usuarios
profissionais e equipes autorizadas por organizacao pagante. Antes de ligar
Clerk, Supabase Auth ou Auth.js de verdade, a fronteira de identidade precisa
impedir cross-tenant, vazamento LGPD, subject bruto em logs, metadata editavel
como autoridade, role de provider como CRMV/RA, e fallback local em operacao
comercial.

## ADR-0056 - Auth audit event contract

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuthAuditEventContract` no modulo `auth` para
transformar eventos de autenticacao em candidatos de auditoria append-only,
sem SDK, banco, rede, middleware, credenciais, custo, dados reais ou trafego de
producao. O contrato recebe apenas acoes `auth.*`, passa a entrada por
`AuthSafeMetadata`, mapeia somente um subconjunto seguro para `AuditSafeMetadata`
e delega a decisao final para `evaluateAuditEventPolicy`.

O contrato falha fechado quando a metadata de auth contem chaves proibidas,
chaves desconhecidas, payload bruto de provider, subject cru, PII, dados
clinicos, credenciais, metadata nao minimizada, custo, dados reais ou producao.
`auth.provider_callback_rejected` e `auth.login_failed_pre_tenant` podem gerar
eventos globais pre-tenant quando nao revelam existencia de usuario,
organizacao ou provider payload. `auth.logout` e demais eventos tenant-scoped
exigem organizacao resolvida no servidor quando aplicavel. O contrato nao
persiste evento; ele apenas constroi uma decisao segura e append-only para o
repository futuro.

Justificativa: a trilha de auditoria precisa existir antes do provider real de
auth, mas auditoria de auth e uma area de alto risco LGPD. Payloads de provider
tendem a carregar subject, claims, sessao, email, telefone e tokens. Mapear
somente reason code, outcome, provider seguro, route family, permissao e target
family preserva rastreabilidade sem transformar auditoria em armazenamento
duravel de dados sensiveis.

## ADR-0057 - Auth anti-stale access contract

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuthStaleAccessContract` no modulo `auth` para
consolidar as regras anti-stale antes de qualquer provider real, banco,
middleware, credencial, custo, dado real ou trafego de producao. O contrato
nega sessao ausente, anonima, expirada, revogada, timestamp malformado, falta de
checagem server-side de revogacao/versao, claims de provider autoritativas,
claims obsoletas, claims vindas do cliente, tenant nao resolvido no servidor,
membership nao resolvida, membership ausente, removida, suspensa, convidada ou
desconhecida, mismatch de identidade, RBAC nao recomputado, perfil clinico nao
recomputado, payload bruto, subject cru, PII, dados clinicos e credenciais.

Tambem atualizar `decideAuthAccess` para falhar fechado quando `issuedAt`,
`expiresAt` ou `now` forem timestamps malformados, retornando
`malformed_session_timestamp` antes de tenant, membership ou RBAC. O contrato
anti-stale nao consulta banco; ele recebe um snapshot seguro do estado interno
server-side e prova que nenhum cache de sessao ou claim externo pode autorizar
dashboard, billing, admin, WhatsApp, arquivos, RAG ou IA clinica.

Justificativa: em SaaS B2B com WhatsApp, o risco mais perigoso depois do login
nao e apenas "quem entrou", mas "o que mudou depois que entrou". Sessao antiga,
claim antiga, membership removida ou perfil clinico alterado nao podem continuar
liberando atendimento. O estado interno atual do Quick Vet deve vencer claims do
provider, cache de sessao e dados enviados pelo cliente.

## ADR-0058 - Audit append repository contract provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuditAppendRepositoryContract` no modulo `audit` para
validar o limite entre candidatos de eventos de auditoria e o futuro repository
append-only, sem banco, Prisma, fila, storage, rede, provider, credenciais,
custo, dados reais ou trafego de producao. O contrato exige uma decisao previa
de `evaluateAuditEventPolicy`, evento append-only, interface de repository
declarada, chave de idempotencia preparada, metadados redigidos e, quando a
acao exigir, tenant scope e correlation id.

O contrato falha fechado quando a politica de auditoria nega o evento, quando o
draft falta, quando `appendOnly` foi violado, quando nao ha idempotencia,
quando metadados nao foram minimizados, quando ha payload bruto, referencia
crua de provider, dados clinicos, PII, credenciais, tentativa de provider real,
escrita em banco, Prisma, storage, fila, dados reais, producao ou custo. A
saida nunca persiste evento; ela retorna apenas um candidato seguro com flags,
tipo de acao, categoria, severidade, resultado, tipo de alvo, presenca de
escopos e `AuditSafeMetadata`.

Justificativa: a auditoria precisa ser preparada antes de ligar banco real,
WhatsApp, Mercado Pago, RAG e IA clinica, mas ela nao pode virar um deposito de
payloads sensiveis. Separar a decisao de append do provider real permite
testar LGPD, idempotencia, correlation id, tenant scope e append-only agora, e
deixa a implementacao de persistencia para um marco posterior com migracao,
RLS/tenant isolation, retencao, backup, observabilidade e aprovacao explicita.

## ADR-0059 - Audit outbox contract provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuditOutboxContract` no modulo `audit` para preparar a
fronteira de outbox/fila de auditoria antes de existir Redis, BullMQ, banco,
Prisma, storage, rede, provider, credenciais, dados reais ou producao. O
contrato depende de um `AuditAppendRepositoryContractResult` pronto, exige
interface de outbox, politica de entrega, disposicao explicita do envelope
(`first_seen`, `duplicate_ignored`, `retry_scheduled` ou
`dead_letter_planned`), retry limitado, dead-letter, fail-closed para eventos
sensiveis, revalidacao futura de worker, correlation id preservado, hash de
idempotencia preservado, tenant scope quando requerido e metadados redigidos.

O contrato falha fechado quando append nao esta pronto, quando nao ha candidato
de evento, interface, politica de entrega, disposicao do envelope, retry,
dead-letter, fail-closed, revalidacao, idempotencia, correlation id, tenant
scope ou metadados seguros.
Tambem bloqueia payload bruto, referencia crua de provider, dados clinicos,
PII, credenciais, Redis, BullMQ, publicacao em fila, escrita em banco, Prisma,
storage, provider real, dados reais, producao ou custo. A saida nao persiste
outbox nem cria job; ela apenas cria um envelope minimizado e seguro para a
futura implementacao.

Justificativa: eventos de auditoria sensiveis nao podem sumir silenciosamente,
mas tambem nao podem forcar uma integracao de fila antes da governanca estar
pronta. A outbox provider-free explicita a politica de retry e fail-closed
agora, preserva LGPD e tenant isolation, e deixa Redis/BullMQ/PostgreSQL para
um marco posterior com schema, transacao, idempotencia duravel, observabilidade
e aprovacao de custo/credenciais.

## ADR-0060 - Audit worker contract provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuditWorkerContract` no modulo `audit` para preparar a
fronteira de worker de auditoria antes de existir Redis, BullMQ, banco, Prisma,
storage, rede, provider, credenciais, dados reais ou producao. O contrato
depende de um `AuditOutboxContractResult` pronto e de um envelope minimizado.
Ele exige interface de worker, contrato de dequeue futuro, metadata segura,
janela de stale (`enqueuedAt`, `now`, `maxStalenessMs`), plano de lease/lock
futuro, tentativa valida, hash de idempotencia, tenant/correlation quando
requeridos e revalidacao de tenant, organizacao, membership, billing/trial e
acesso clinico antes de qualquer efeito colateral futuro.

O contrato tambem modela as decisoes de worker sem executar nada:
`ready_to_process`, `duplicate_ignored`, `retry_planned` e
`dead_letter_planned`. Jobs stale por organizacao inativa, membership removida,
billing/trial bloqueado ou perfil/acesso clinico bloqueado falham fechado.
Jobs fora da janela de stale tambem bloqueiam antes de dequeue/ack. Payload
bruto, referencia crua de provider, dados clinicos, PII, credenciais, Redis,
BullMQ, dequeue, ack, banco, Prisma, storage, provider, API externa, WhatsApp,
AI/RAG, dados reais, producao ou custo bloqueiam o plano.

Justificativa: depois de outbox, o maior risco e um job antigo executar quando
o estado do cliente mudou. Em SaaS veterinario com WhatsApp, membership
removida, assinatura vencida, trial bloqueado, organizacao suspensa ou perfil
clinico alterado nao podem deixar IA, RAG, arquivos, billing ou mensagens
andarem por inercia de fila. O contrato provider-free fixa essa revalidacao
antes de qualquer worker real.

## ADR-0061 - Audit recovery and replay contract provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuditRecoveryContract` no modulo `audit` para preparar
a recuperacao manual de dead-letter e replay de entrega de auditoria antes de
existir Redis, BullMQ, banco, Prisma, storage, rede, provider, credenciais,
dados reais ou producao. O contrato depende de um `AuditWorkerContractResult`
pronto e de um plano de worker minimizado. Ele exige interface de recuperacao,
politica de revisao manual, permissao do revisor, tenant scope confirmado,
estado atual revalidado, recurso confirmado no mesmo tenant, justificativa
codificada, correlacao original preservada, nova correlacao de recuperacao,
hash de idempotencia original preservado e hash de replay preparado.

Replay neste contrato significa somente replay de entrega de auditoria. Ele
nao pode refazer triagem, diagnostico, compliance, RAG, FarmacoVet, arquivos,
WhatsApp, billing, trial ou qualquer efeito clinico/comercial. O contrato
bloqueia se nao houver garantia contra duplicar consumo de trial, mutacao de
billing, envio de WhatsApp, processamento clinico ou chamada AI/RAG. Alem de
dead-letter review, o contrato tambem aceita planos provider-free de incident
review e reconciliation review, sempre sem payload bruto. Tambem bloqueia
payload bruto, referencia crua de provider, dados clinicos, PII, credenciais,
Redis, BullMQ, fila, banco, Prisma, storage, provider, API externa, WhatsApp,
billing, trial, clinica, AI/RAG, dados reais, producao ou custo.

Justificativa: dead-letter e replay sao necessarios para operacao confiavel,
mas podem ser perigosos se tratados como "rodar de novo". Em um produto
veterinario com trial, billing e WhatsApp, replay inseguro pode duplicar
mensagens, consumo, cobranca ou atendimento clinico. O contrato fixa que
recuperacao e investigacao auditavel e replay e apenas da entrega de auditoria,
sempre com autorizacao, justificativa e trilha segura.

## ADR-0062 - Audit incident review contract provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuditIncidentReviewContract` no modulo `audit` para
preparar revisao de incidentes a partir de um `AuditRecoveryContractResult`
com disposicao `incident_review_ready`. O contrato classifica o incidente por
tipo e severidade e permite planejar acoes provider-free como classificacao,
contencao, linha do tempo, triagem LGPD, revisao de seguranca clinica, revisao
de fronteira de provider, rascunho de postmortem e fechamento sem incidente.

O contrato exige interface de revisao de incidente, politica de incidente,
permissao do revisor, tenant scope, suporte com janela de tempo, justificativa
codificada, correlacao original, correlacao do incidente, hash de
idempotencia, snapshot atual redigido, recurso confirmado no mesmo tenant,
escopo afetado limitado, janela temporal valida, taxonomia de causa raiz,
plano de contencao, politica de escalonamento, politica de notificacao ao
cliente, minimizacao de dados, avaliacoes LGPD/clinica/cross-tenant/provider
quando aplicaveis, owner por papel e evento de auditoria de follow-up.

O contrato nao executa investigacao real, nao cria ticket, nao grava incidente,
nao notifica cliente/DPO/legal/provider, nao executa remediacao e nao acessa
banco, fila, storage, provider, WhatsApp, billing, trial, IA ou RAG. Payload
bruto, dados clinicos, referencia crua de provider, PII e credenciais bloqueiam
o plano. Qualquer notificacao externa, aprovacao legal/clinica, custo,
credencial, dado real ou producao retorna `must_ask_user`.

Justificativa: investigacao de incidente e indispensavel para operacao, mas
e uma fronteira perigosa em produto veterinario com dados clinicos, LGPD,
WhatsApp e billing. Antes de qualquer ferramenta real de suporte ou DPO, o
contrato fixa que revisao de incidente e somente plano seguro, redigido,
append-only e sem efeito colateral.

## ADR-0063 - Audit incident timeline contract provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuditIncidentTimelineContract` no modulo `audit` para
preparar cronologia de incidente a partir de um
`AuditIncidentReviewContractResult` com disposicao `timeline_review_ready`. O
contrato monta apenas um plano de timeline redigida, com acoes provider-free
para montar cronologia, classificar gaps, revisar sequencia, revisar
correlacao, revisar escopo de ator, revisar checkpoints de contencao, revisar
eventos de follow-up e fechar sem timeline.

O contrato exige interface de timeline, politica de timeline, permissao do
revisor, tenant scope, suporte com janela de tempo, justificativa codificada,
correlacao do incidente, correlacao da timeline, hash de idempotencia, recurso
confirmado no mesmo tenant, janela temporal valida, snapshot atual redigido,
entradas de timeline redigidas, contagem limitada, ordem deterministica, fonte
confiavel, continuidade de correlacao, continuidade de tenant, escopo de
familias de evento limitado, politica de gaps, politica de clock skew, politica
de sequencia, minimizacao de metadados, avaliacoes cross-tenant, clinica e
LGPD, e exportacao desabilitada.

O contrato nao le banco, audit store, fila, storage, provider, WhatsApp,
billing, trial, IA ou RAG. Tambem nao cria exportacao, ticket, incidente,
notificacao ou remediacao. Payload bruto, dados clinicos, referencia crua de
provider, PII e credenciais bloqueiam o plano. Qualquer notificacao externa,
aprovacao legal/clinica, custo, credencial, dado real ou producao retorna
`must_ask_user`.

Justificativa: timelines de incidente sao uteis para suporte, seguranca e
LGPD, mas sao um ponto natural de vazamento porque costumam juntar eventos de
varios sistemas. No QuickVet Pro, a cronologia deve nascer como metadados
redigidos, hashes tenant-scoped e codigos seguros, sem busca real nem acesso a
payloads, para preservar tenant isolation, LGPD e seguranca clinica antes de
qualquer ferramenta operacional.

## ADR-0064 - Audit incident evidence packet contract provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `evaluateAuditIncidentEvidencePacketContract` no modulo `audit`
para preparar um pacote minimo de evidencias redigidas a partir de um
`AuditIncidentTimelineContractResult` com disposicao `redacted_timeline_ready`.
O contrato aceita apenas a timeline canônica redigida e bloqueia timelines de
gaps, sequencia, correlacao, ator, checkpoints, follow-up ou noop como fonte
de pacote. O resultado e somente um plano de handoff interno, nao um arquivo,
PDF, zip, ticket, exportacao, notificacao ou registro persistido.

O contrato exige interface e politica de evidence packet, permissao do revisor,
tenant scope, suporte com janela de tempo, justificativa codificada,
correlacoes de incidente/timeline/pacote, hash de idempotencia, recurso no
mesmo tenant, escopo limitado, papel destinatario, proposito do handoff, janela
e quantidade de itens limitadas, resumo redigido da timeline e do incidente,
manifesto de fontes minimizado, codigos de achados redigidos, indice de
evidencias redigido, hashes tenant-scoped, ausencia de arquivos brutos,
exportacao desabilitada, politica de retencao, politica de acesso, follow-up
append-only e avaliacoes de seguranca, LGPD, seguranca clinica, provider
boundary e billing/trial. Handoffs especificos exigem revisores especializados.

O contrato nao le banco, audit store, fila, storage, provider, WhatsApp,
billing, trial, IA ou RAG. Tambem nao cria arquivo, PDF, exportacao, ticket,
incidente, notificacao ou remediacao. Payload bruto, dado clinico, referencia
crua de provider, PII e credenciais bloqueiam o plano. Qualquer notificacao
externa, aprovacao legal/clinica, custo, credencial, dado real ou producao
retorna `must_ask_user`.

Justificativa: depois de montar uma timeline redigida, a operacao precisa
preparar evidencias para seguranca, LGPD, clinica, billing e provider boundary
sem vazar o material sensivel que originou o incidente. O contrato transforma
essa passagem em metadados seguros, codigos, contagens e hashes tenant-scoped,
mantendo o pacote nao exportavel e sem efeitos colaterais ate existir uma
ferramenta aprovada de suporte, DPO ou incident response.

## ADR-0065 - Billing stale provider event contract

Status: Aceita para contrato provider-free.

Decisao: `applyBillingProviderEvent` deve ignorar evento financeiro stale
quando o evento possui `occurredAt` anterior a ultima transicao conhecida da
assinatura (`lastPaymentApprovedAt`, `pastDueAt`, `blockedAt` ou
`canceledAt`). O resultado usa `outcome = stale_ignored`, idempotency
`ignored`, assinatura e trial inalterados, e recalcula acesso clinico a partir
do estado atual.

Evento sem `occurredAt` nao e considerado stale apenas por horario de entrega.
Na integracao real futura, esse caso deve passar por idempotencia persistida,
assinatura/replay de webhook e reconciliacao segura antes de qualquer mutacao.

Justificativa: webhooks de pagamento podem chegar duplicados ou fora de ordem.
Um evento antigo recusado nao pode bloquear assinatura ja aprovada, e um evento
antigo aprovado nao pode reativar assinatura cancelada ou bloqueada depois. A
regra provider-free reduz risco comercial e clinico sem chamar Mercado Pago,
sem banco, sem fila, sem rede e sem armazenar payload bruto.

## ADR-0066 - Launch go/no-go report provider-free

Status: Aceita para contrato provider-free.

Decisao: criar `LAUNCH_GO_NO_GO_REPORT_V1` no modulo `quality` para separar
decisoes de lancamento em tres alvos: beta fechado manual, venda publica
self-service e trafego clinico de producao. O alvo `closed_beta_manual_sale`
pode retornar `go_closed_beta_manual_pre_activation` quando a demo local esta
validada, ha owner de suporte, termos manuais prontos e check local do pacote
publico Netlify passou.

Esse "go" nao autoriza checkout publico, cobranca automatica, WhatsApp real,
IA/RAG clinico real, dados reais, producao, uso direto por tutor final ou
alegacao de produto finalizado. Venda publica self-service e trafego clinico
de producao seguem `no_go` enquanto existirem bloqueios externos, de contrato
ou seguranca.

Justificativa: o produto precisa de uma resposta operacional clara para venda
sem confundir beta fechado manual com go-live completo. O contrato permite
preparar e vender pre-ativacao assistida sem custo/provider, mantendo paradas
obrigatorias para credenciais, custos, Meta/WhatsApp, Mercado Pago, OpenAI,
dados reais e aprovacoes juridicas/clinicas.

## ADR-0067 - Commercial go/no-go surface provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir um resumo seguro de
`LAUNCH_GO_NO_GO_REPORT_V1`, e a pagina `/sales` deve exibir a decisao
comercial atual como "Go beta" somente para beta fechado manual em
pre-ativacao assistida. Essa superficie nao altera o estado de venda publica,
nao cria checkout, nao liga provider e nao habilita trafego clinico real.

O resumo comercial pode expor decisao, flags, contagem de bloqueios, aprovacoes
externas pendentes e limites operacionais. Ele nao deve expor evidencias brutas,
payloads de provider, segredo, dado de pagador, dado clinico real ou
identificador sensivel.

Justificativa: o usuario precisa enxergar a "cara" operacional de venda sem
confundir isso com producao. Ao mostrar go/no-go diretamente na tela comercial,
o app fica mais vendavel para beta fechado e preserva os bloqueios tecnicos,
clinicos, juridicos e financeiros ate a ativacao real.

## ADR-0068 - Commercial pilot activation contract provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir `COMMERCIAL_PILOT_ACTIVATION_V1`
para decidir se o primeiro cliente piloto pode ser ativado manualmente. O
contrato exige oito etapas completas: cliente qualificado, responsavel
identificado, perfis validados, termos aceitos, plano beta aprovado, WhatsApp
ou simulador definido, primeiro teste assistido e revisao marcada.

O contrato expõe `PENDING_MANUAL_ACTIVATION` ou `READY_MANUAL_ACTIVATION` na
tela `/sales`, junto com contagens, proxima acao e sinais de pausa. O resumo
seguro pode expor apenas flags e contagens, sem evidencia bruta, dado clinico,
payload de provider, pagamento, identificador real ou segredo.

Mesmo quando `canActivateFirstPilot` for verdadeiro, isso nao libera venda
publica self-service, checkout automatico, WhatsApp real, IA/RAG de producao,
dados reais, cobranca real ou aprovacao juridica/clinica. Esses itens seguem
nos gates externos correspondentes.

Justificativa: vender beta fechado manual nao e o mesmo que ativar um cliente
para uso acompanhado. O contrato cria um passo intermediario auditavel e
provider-free para reduzir risco comercial, LGPD e clinico antes de qualquer
cliente real.

## ADR-0069 - Commercial pilot handoff packet provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir `COMMERCIAL_PILOT_HANDOFF_PACKET_V1`
como pacote operacional para o primeiro uso assistido. Esse pacote depende de
`COMMERCIAL_PILOT_ACTIVATION_V1`: fica `blocked_until_activation_ready` quando
a checklist de ativacao esta incompleta e pode virar `ready_for_manual_handoff`
somente quando a ativacao manual estiver completa.

O pacote inclui handoff suporte, aceite manual, registro comercial, controle de
canal, parada clinica e revisao de valor. Ele tambem declara registros manuais
permitidos e dados proibidos. O resumo seguro expoe somente flags e contagens,
sem labels sensiveis, conversa clinica, dados de pagador, CRMV/RA/telefone,
payload de provider ou segredo.

Justificativa: o primeiro piloto precisa de um pacote operacional concreto,
mas ainda nao deve criar cliente real, cobrar, enviar WhatsApp real, chamar IA
real ou armazenar dados sensiveis. O pacote reduz risco de execucao manual
desalinhada e deixa claro o que pode ser preparado sem custo e sem provider.

## ADR-0070 - Commercial safe demo script provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir `COMMERCIAL_PILOT_DEMO_SCRIPT_V1`
como roteiro seguro de demonstracao. O roteiro fica
`ready_for_safe_demo` somente quando a venda beta fechada e o go/no-go manual
estiverem prontos; caso contrario fica `blocked_until_closed_beta_ready`.

O roteiro contem cenarios sinteticos para triagem de recepcao, emergencia,
limite de diagnostico, limite medicamentoso, evidencia cientifica e bloqueio
por assinatura. Ele tambem expoe fala comercial permitida e promessas
proibidas. O resumo seguro expoe apenas contagens e flags.

Justificativa: a operacao precisa demonstrar valor para vender, mas uma demo
clinica pode induzir promessa indevida. O contrato permite mostrar o produto
sem dados reais, sem provider, sem IA real, sem RAG live, sem WhatsApp real e
sem cobranca, mantendo limites clinicos, LGPD e comerciais explicitos.

## ADR-0071 - Scientific evidence sales surface provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir
`COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1`, derivado do source registry
provider-free do RAG clinico. A superficie comercial pode listar PubMed/MEDLINE,
PubMed Central, NLM Veterinary Science Search, WSAVA, AAHA, consensos
veterinarios e journals veterinarios revisados como familias planejadas.

O contrato deve manter `productionRagLive = false`, porque ainda nao ha
indexacao real, embeddings, vector DB, fonte baixada, citacao validada em
cliente real ou resposta clinica final baseada em RAG de producao. Claims
permitidos e proibidos devem aparecer explicitamente para evitar falsa
autoridade cientifica.

Justificativa: "baseado em evidencia cientifica" e central para venda, mas
tambem e um dos maiores riscos de promessa indevida. A superficie permite
explicar a arquitetura e o criterio de qualidade sem simular RAG real, sem
chamar fontes externas e sem transformar evidencia planejada em garantia
clinica.

## ADR-0072 - Commercial pilot qualification packet provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir
`COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1` para orientar a qualificacao manual
de clientes do beta fechado antes de convite, pagamento manual ou primeiro uso
assistido. O pacote fica `ready_for_manual_qualification` somente quando beta
fechado e go/no-go manual estao prontos; caso contrario fica
`blocked_until_closed_beta_ready`.

O contrato lista cliente ideal, perguntas obrigatorias, criterios de recusa,
registros manuais permitidos e dados proibidos. A UI deve deixar claro que nao
ha formulario real, lead capture, banco, CRM, provider, custo, checkout,
WhatsApp real ou IA/RAG real. O pacote bloqueia tutor final direto, diagnostico
definitivo, prescricao autonoma, dados reais sem aceite, self-service
prematuro e contorno de Meta, Mercado Pago, LGPD ou revisao clinica.

Justificativa: vender rapido exige uma conversa comercial operacional, mas a
qualificacao tambem e um ponto de risco para dados pessoais, promessas clinicas
e expectativas erradas. O pacote da ao comercial um criterio auditavel sem
armazenar dados sensiveis ou simular runtime de venda.

## ADR-0073 - Commercial beta offer packet provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir
`COMMERCIAL_BETA_OFFER_PACKET_V1` para apresentar a oferta de beta fechado
assistido sem decidir preco final, criar checkout, ligar Mercado Pago ou gerar
custo. O pacote fica `ready_for_manual_offer` somente quando beta fechado e
go/no-go manual estao prontos; caso contrario fica
`blocked_until_closed_beta_ready`.

A politica de preco deve permanecer `price_requires_user_approval`. A oferta
pode declarar trial de 7 dias ou 30 mensagens, respostas do assistente fora da
contagem por padrao, uso por equipe profissional designada, limites clinicos,
responsabilidades do comprador e claims proibidos. A UI deve bloquear preco
final, link real de pagamento, dados financeiros, segredos, dados pessoais,
dados clinicos reais, tutor direto, diagnostico definitivo, prescricao
autonoma e promessa de IA/RAG de producao.

Justificativa: o usuario precisa de uma oferta comercial clara para vender,
mas preco e cobranca sao decisoes financeiras. O pacote torna a conversa
vendavel sem autorizar custo, provider, checkout ou compromisso comercial
irreversivel.

## ADR-0074 - Commercial beta close packet provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir `COMMERCIAL_BETA_CLOSE_PACKET_V1`
para decidir se um piloto beta pode ser fechado manualmente. O pacote depende
de qualificacao e oferta prontas. Quando ambas estao prontas, o status pode ser
`ready_for_manual_close`; caso contrario deve permanecer
`blocked_until_offer_and_qualification_ready`.

O fechamento lista passos, condicoes de parada, registros manuais permitidos e
dados proibidos. Ele nao cria cliente real, nao cobra, nao cria checkout, nao
liga provider, nao aceita dados clinicos reais e nao libera uso clinico. Stop
conditions bloqueiam preco/cobranca sem aprovacao, checkout imediato, tutor
direto, diagnostico definitivo, prescricao autonoma, dados reais sem
aprovacoes, provider/conta externa bloqueados e risco juridico, clinico, LGPD
ou financeiro.

Justificativa: depois de qualificar e apresentar a oferta, o comercial precisa
de uma decisao operacional objetiva para fechar ou pausar. O contrato permite
avancar na venda manual sem transformar fechamento em pagamento, provisionamento
ou producao clinica.

## ADR-0075 - Commercial beta invite packet provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir
`COMMERCIAL_BETA_INVITE_PACKET_V1` para transformar fechamento manual do beta
em convite manual controlado. O pacote fica `ready_for_manual_invite` somente
quando o fechamento manual esta pronto; caso contrario permanece
`blocked_until_close_ready`.

O convite pode explicar escopo de beta fechado assistido, uso por equipe
profissional designada, limites clinicos, trial, pagamento manual sob
aprovacao e proximos passos de onboarding. Ele nao libera primeiro uso
automatico: ativacao e handoff continuam obrigatorios antes de qualquer
atendimento assistido.

O pacote bloqueia assinatura publica self-service, checkout, Mercado Pago
recorrente, WhatsApp oficial sem verificacao, acesso direto ao tutor,
diagnostico definitivo, prescricao autonoma, RAG cientifico live, uso clinico
real antes dos gates, dados pessoais, dados financeiros, dados clinicos reais,
segredos, payloads de provider e link real do WhatsApp da IA para tutor final.

Justificativa: convite e o ponto em que a venda manual pode parecer ativacao.
Separar convite de primeiro uso reduz risco comercial, juridico, LGPD e
clinico sem travar a conversa de venda do beta fechado.

## ADR-0076 - Commercial beta assisted activation provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir
`COMMERCIAL_BETA_ASSISTED_ACTIVATION_PACKET_V1` para compor convite, checklist
de ativacao e handoff em uma decisao de primeiro uso controlado. O pacote fica
`ready_for_controlled_first_use` somente quando convite, ativacao e handoff
estao prontos; caso contrario fica
`blocked_until_invite_activation_handoff_ready`.

Mesmo quando pronto, o pacote deve manter `firstUseMode = assisted_only` e
`clinicalProductionTrafficAllowed = false`. O primeiro uso permitido e
assistido por suporte, em simulador ou canal aprovado, com equipe profissional
designada e sem ampliacao para producao clinica.

O pacote bloqueia producao clinica ampla, atendimento direto ao tutor final,
checkout, cobranca automatica, WhatsApp amplo sem verificacao, diagnostico
definitivo, prescricao autonoma, RAG live como fonte clinica final, dados
pessoais, dados clinicos reais, dados financeiros, segredos e payloads de
provider.

Justificativa: apos convite, existe risco de confundir cliente piloto com uso
liberado. O gate composto permite avancar no beta fechado sem burlar ativacao,
suporte, seguranca clinica, LGPD ou aprovacoes externas.

## ADR-0077 - Commercial beta pilot review provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir
`COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1` para revisar manualmente valor,
seguranca, uso, suporte, billing e decisao de conversao depois do primeiro uso
controlado. O pacote fica `ready_for_manual_pilot_review` somente quando o
primeiro uso controlado esta pronto; caso contrario fica
`blocked_until_controlled_first_use_ready`.

Mesmo pronto, o pacote deve manter `automaticConversionAllowed = false` e a
assinatura publica bloqueada. A revisao nao cria cliente real, nao cobra, nao
liga Mercado Pago, nao ativa WhatsApp amplo, nao liga IA/RAG de producao, nao
captura dado real e nao autoriza trafego clinico.

A expansao apos a revisao exige aprovacao de preco e oferta pelo usuario,
Mercado Pago, Meta/WhatsApp, juridico, LGPD, revisao clinica, tenant isolation,
auditoria, retencao e RAG. Conversao automatica, checkout ativo, cliente
convertido sem aprovacao, diagnostico definitivo, prescricao autonoma, tutor
direto e claims de producao devem ser bloqueados.

Justificativa: depois do primeiro uso controlado, o produto precisa medir
valor e seguranca sem transformar entusiasmo comercial em cobranca, producao ou
risco clinico. A revisao cria a ponte correta entre piloto assistido e proxima
decisao manual.

## ADR-0078 - Commercial beta expansion approval provider-free

Status: Aceita para contrato provider-free.

Decisao: o snapshot comercial deve incluir
`COMMERCIAL_BETA_EXPANSION_APPROVAL_PACKET_V1` para controlar qualquer
expansao apos a revisao do piloto. O pacote fica
`ready_for_manual_expansion_approval` somente quando
`COMMERCIAL_BETA_PILOT_REVIEW_PACKET_V1` estiver pronto; caso contrario fica
`blocked_until_pilot_review_ready`.

Mesmo pronto, o pacote deve manter `automaticExpansionAllowed = false`,
`productionClinicalTrafficAllowed = false`, `realProviderActivationAllowed =
false` e `publicSubscriptionSaleAllowed = false`. A aprovacao pode resultar em
continuar beta assistido, pausar, encerrar, pedir aprovacao para proximo lote
manual ou pedir aprovacao para provider sandbox.

O pacote bloqueia expansao automatica, venda publica self-service, cobranca
recorrente sem aprovacao, Meta/WhatsApp amplo, Mercado Pago, OpenAI, storage,
banco, fila, RAG, dados reais sem governanca, diagnostico definitivo,
prescricao autonoma e uso direto pelo tutor.

Justificativa: expansao e o ponto em que um beta fechado pode gerar custo,
risco clinico, risco LGPD e promessa comercial irreversivel. O contrato separa
evidencia de piloto de autorizacao operacional, financeira e clinica.

## ADR-0079 - Scientific RAG journal intake provider-free

Status: Aceita para contrato provider-free.

Decisao: o RAG clinico deve expor
`SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1` para revisar revistas veterinarias e
artigos antes de qualquer ingestao real. O pacote fica
`ready_for_manual_journal_intake` quando a whitelist possui familias de fontes
e pelo menos uma familia de revistas revisadas por pares. Caso contrario fica
`blocked_until_source_whitelist_ready`.

Mesmo pronto, o pacote deve manter `productionRagLive = false`,
`externalProviderCallsAllowed = false`, `rawFullTextAllowed = false` e
`embeddingAllowed = false`. A revisao exige autoridade da revista, escopo do
artigo, metadados de citacao, licenca, forca de evidencia, aplicabilidade por
especie, gate de embeddings e revisao clinica.

O pacote bloqueia texto completo restrito sem licenca, embedding sem aprovacao
de custo/provider, artigo sem citacao minima, revista predatoria, conteudo
humano sem limitacao de especie, documento do usuario promovido como ciencia e
resumo gerado por IA sem fonte primaria.

Justificativa: o produto pode vender a arquitetura baseada em evidencia, mas
nao deve confundir fonte planejada com artigo legalmente aprovado, indexado e
pronto para resposta clinica. O intake explicita essa fronteira antes de RAG
live.

## ADR-0080 - WhatsApp official closed pilot allow-list

Status: Aceita para piloto controlado.

Decisao: a auto-resposta real do WhatsApp oficial deve passar por uma
allow-list de piloto fechada antes de chamar a Graph API. O contrato usa
`WHATSAPP_PILOT_ALLOWED_CONTACTS` em ambiente secreto e helper
`decideOfficialWhatsAppPilotContactAccess`. Lista vazia, contato ausente ou
contato fora da lista bloqueiam envio; o webhook ainda pode aceitar o evento e
retornar safe log sem telefone bruto.

O status publico pode informar apenas se a lista existe e quantos contatos
normalizados foram configurados. Ele nao deve expor telefone, nome, payload,
segredo, token, texto clinico, identificador real de cliente ou dado de tutor.

Justificativa: a verificacao do numero oficial habilita teste real, mas nao
autoriza atendimento aberto. A allow-list cria uma trava operacional ate que
tenant/channel mapping, trial, billing, perfil clinico, idempotencia persistida
e aprovacao clinica/juridica estejam prontos para escala.

## ADR-0081 - WhatsApp official number activation gate

Status: Aceita para piloto controlado.

Decisao: o go-live do WhatsApp oficial deve separar verificacao por codigo de
ativacao real do numero no WhatsApp. O estado `VERIFIED_NOT_ACTIVE` significa
que a Meta aceitou a posse do numero, mas o celular ainda nao reconhece o
numero como WhatsApp conversavel. Nesse estado, webhook, IA, RAG, billing e
trial nao devem ser tratados como causa primaria.

O estado minimo para piloto real e `ACTIVE_ON_WHATSAPP_REQUIRED`: o numero abre
conversa por `wa.me` a partir de outro WhatsApp, aparece na WABA correta em
WhatsApp Manager > Phone numbers, esta conectado/ativo/pronto para mensagens e
continua atras da allow-list `WHATSAPP_PILOT_ALLOWED_CONTACTS`.

Justificativa: repetir configuracao de callback, token ou webhook enquanto o
numero nem aparece como WhatsApp gera retrabalho e risco operacional. O gate
torna o diagnostico mais curto, protege segredos e impede promessa comercial de
canal oficial antes da ativacao real.

## ADR-0082 - Exposed credential rotation gate

Status: Aceita para piloto controlado.

Decisao: qualquer credencial que apareca fora de secret manager deve entrar em
`EXPOSED_SECRET_ROTATION_REQUIRED`. Isso inclui chat, print, suporte, gravacao,
documento compartilhado, arquivo local fora de `.env` ignorado ou log. O gate
de producao fica `ROTATE_BEFORE_PRODUCTION` ate a credencial ser revogada ou
regenerada, salva em ambiente seguro e validada por smoke test sem imprimir
valor sensivel.

O repositorio deve preservar apenas categorias, owners e estados como
`NO_SECRET_VALUES_IN_REPO` ou `ROTATED_SAFE_TO_TEST`. Valores reais, headers,
payloads, prints com segredo, telefone bruto, texto clinico, dados de pagamento
ou documentos reais nao podem ser registrados.

Justificativa: durante ativacao comercial rapida, e comum credenciais passarem
por telas e conversas de setup. O produto pode continuar como beta manual e demo
segura, mas trafego real, WhatsApp amplo, checkout, storage clinico e RAG live
exigem rotacao antes de producao.

## ADR-0083 - Pilot support incident pause gate

Status: Aceita para piloto controlado.

Decisao: o primeiro piloto deve ter suporte manual com estado
`PILOT_SUPPORT_READY` antes do uso acompanhado. Qualquer sinal de risco
clinico, LGPD, WhatsApp, billing, trial, segredo exposto ou uso direto pelo
tutor aplica `PAUSE_PILOT_FIRST`. O caso entra em
`INCIDENT_REVIEW_REQUIRED`, e a retomada so pode ocorrer como
`RESUME_ONLY_AFTER_REVIEW`.

O registro de suporte deve conter apenas data/hora, codigo interno do cliente,
categoria, severidade, owner, status e decisao. Texto clinico bruto, telefone,
arquivo, midia, payload de provider, segredo, dado de pagamento e identificador
completo de documento profissional permanecem proibidos.

Justificativa: beta rapido sem suporte definido vira risco clinico e
operacional. Pausar primeiro reduz dano, preserva LGPD e evita que uma falha de
canal, billing ou resposta clinica vire atendimento aberto sem revisao.

## ADR-0084 - Commercial pilot daily operations packet

Status: Aceita para piloto controlado.

Decisao: o snapshot comercial deve incluir
`COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1` para decidir se um cliente beta pode
usar o QuickVet Pro naquele dia. O pacote fica `ready_for_daily_pilot` somente
quando primeiro uso assistido, suporte, canal, numero ativo, rotacao de
credenciais e incidentes estiverem resolvidos. Caso contrario fica
`blocked_until_daily_checks_ready` ou `paused_until_incident_review`.

O pacote permite apenas demo sintetica, primeiro uso assistido, registro
operacional minimizado e revisao diaria. Ele bloqueia telefones brutos, texto
clinico bruto, arquivos reais, payloads de provider, segredos, dados de
pagamento e identificadores profissionais completos.

Justificativa: vender beta nao basta; o piloto precisa de uma rotina diaria de
go/no-go. O pacote reduz improviso operacional e cria um criterio simples para
"pode usar hoje" sem conectar CRM, suporte externo, observability ou dados
reais.

## ADR-0085 - Hostinger VPS, EasyPanel and n8n automation layer

Status: Aceita para implantacao operacional.

Decisao: usar VPS Hostinger com EasyPanel para hospedar n8n como camada de
automacoes operacionais. O n8n pode coordenar notificacoes, conciliacao de
pagamentos, checklist de onboarding, monitoramento do WhatsApp e rotinas de
RAG. O app QuickVet Pro continua responsavel por regras de trial, billing,
acesso, seguranca clinica, webhooks criticos e respostas ao WhatsApp.

O n8n nao deve ser fonte final de liberacao clinica nem guardar payload clinico
bruto, dados completos de pagamento, segredos, documentos, imagens ou audio.
Workflows devem transportar ids, status e referencias seguras, chamando
endpoints do app para decisoes server-side.

Justificativa: Hostinger VPS + EasyPanel acelera automacoes sem prender o MVP a
rotinas manuais, enquanto mantem o nucleo clinico/comercial protegido dentro do
app. Essa divisao permite vender e operar mais rapido sem transformar n8n em
backend clinico inseguro.
