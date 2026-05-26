# Phase 5 Execution - RAG Cientifico + FarmacoVet Planning

## Objective

Preparar a Fase 5 de RAG cientifico e FarmacoVet para QuickVet Pro sem implementar providers reais, sem chamar LLMs reais, sem embeddings reais, sem vector DB real, sem banco medicamentoso real e sem enviar respostas clinicas a usuarios.

Esta fase define contratos, regras de fonte/proveniencia, citacao obrigatoria, classificacao de evidencia, limites por tenant/documentos, politica futura de base medicamentosa e limites por perfil.

## Product and Clinical Boundary

QuickVet Pro apoia raciocinio veterinario, triagem e consulta de evidencias. O sistema nao substitui consulta veterinaria presencial, nao emite diagnostico definitivo e nao prescreve de forma autonoma.

A Fase 5 deve preservar estes limites:

- toda resposta clinica que usar RAG deve declarar fontes e citacoes;
- ausencia de evidencia confiavel deve ser informada, nao preenchida por inferencia;
- evidencia deve ser separada de inferencia do modelo;
- perguntas sobre medicamentos nao podem virar prescricao autonoma;
- FarmacoVet permanece como base medicamentosa futura, nao provider real desta fase;
- limites por perfil devem ser aplicados antes de retrieval e novamente pelo Compliance/Safety;
- documentos de tenant nunca podem vazar para outro tenant;
- logs e auditoria nao podem conter texto clinico bruto, trechos extensos de documentos, imagens, audios, PDFs ou dados pessoais sem finalidade aprovada.

## Inputs From Phase 4

A Fase 5 parte do contrato aprovado do Coordenador AI:

- normalized event ou response plan com correlation id;
- tenant/organization context;
- profile type e validation status;
- intent e risk level;
- triage output;
- diagnosis-support output quando permitido;
- compliance/safety constraints;
- source type declarations;
- audit-safe metadata;
- emergency and medication flags.

RAG e FarmacoVet so entram como fontes controladas para enriquecer o response plan. Eles nao substituem triage, diagnostico-suporte, compliance ou encaminhamento presencial.

## Non-Goals

Phase 5 must not:

- conectar OpenAI, LLMs, embeddings, vector DB, Supabase Vector, pgvector, Pinecone, Qdrant ou provider similar;
- implementar ingestion real de PDFs, artigos, livros, diretrizes, exames, imagens ou documentos de tenant;
- criar migrations, tabelas, buckets, filas, jobs ou storage real;
- implementar FarmacoVet real, scraping, API medicamentosa ou cadastro definitivo de medicamentos;
- calcular dose, prescrever, ajustar tratamento ou autorizar conduta medicamentosa;
- enviar respostas por WhatsApp ou app web;
- armazenar dados clinicos reais, documentos de paciente, dumps, imagens ou audios;
- criar prompts finais de producao sem avaliacao clinica e compliance;
- alterar codigo de produto fora dos documentos e specs aprovados.

## Source Registry and Provenance

A Fase 5 deve definir um registro conceitual de fontes antes de qualquer retrieval.

Cada fonte futura deve ter, no minimo:

- `source_id`;
- `source_type`;
- `tenant_scope`: `global_curated`, `tenant_owned`, `user_uploaded` ou `restricted`;
- titulo;
- autor, organizacao, editora ou entidade responsavel;
- data de publicacao e data de ultima revisao quando disponivel;
- versao;
- URL, DOI, ISBN, identificador interno ou caminho de origem quando aplicavel;
- idioma;
- especie e area clinica cobertas quando aplicavel;
- licenca/permissao de uso;
- status de curadoria;
- data de ingestao;
- hash/checksum do documento ou chunk quando aplicavel;
- retencao e politica de exclusao quando for documento de tenant;
- responsavel por aprovacao clinica ou documental;
- restricoes de perfil e finalidade.

Tipos de fonte permitidos em planejamento:

| Source type | Uso pretendido | Observacao |
| --- | --- | --- |
| `scientific_guideline` | Diretrizes clinicas, consensos e protocolos institucionais aprovados | Pode ser evidencia forte se atual e aplicavel |
| `peer_reviewed_article` | Artigos cientificos indexados e revisados | Deve declarar desenho e limitacoes |
| `textbook_reference` | Livro tecnico ou capitulo autorizado | Evidencia depende de atualidade e escopo |
| `curated_internal_policy` | Politica interna aprovada para operacao/seguranca | Nao substitui evidencia cientifica |
| `tenant_document` | Documento enviado ou autorizado por uma organizacao | Nunca pode sair do tenant |
| `user_uploaded_document` | Documento do usuario em um atendimento | Uso limitado ao contexto, com consentimento e seguranca |
| `medication_database_future` | Base FarmacoVet futura | Nao disponivel como provider real nesta fase |
| `model_inference` | Inferencia do modelo sem suporte recuperado | Deve ser rotulada como inferencia, nao evidencia |

## Mandatory Citation Policy

Quando qualquer resposta usar RAG, a citacao e obrigatoria.

Regras:

- nenhuma afirmacao baseada em RAG pode ser apresentada sem `citation_id`;
- se a recuperacao nao trouxer fonte suficiente, a resposta deve dizer que nao ha evidencia confiavel recuperada;
- citacoes devem apontar para fonte, versao, trecho/chunk e data de recuperacao;
- o response plan deve separar `evidence_claims` de `model_inferences`;
- documentos de tenant devem ser citados apenas para usuarios autorizados daquele tenant;
- citacoes de documentos de usuario devem evitar expor dados pessoais ou trechos sensiveis;
- a resposta nao deve inventar titulo, autor, DOI, diretriz, pagina, ano ou conclusao;
- conflitos entre fontes devem ser explicitados em vez de escondidos;
- Compliance/Safety deve bloquear qualquer claim clinico que declare fonte inexistente, insuficiente ou nao autorizada.

Formato conceitual de citacao:

- `citation_id`;
- `source_id`;
- `source_type`;
- titulo;
- versao/data;
- chunk ou pagina referenciada quando aplicavel;
- retrieval timestamp;
- evidencia classificada como forte, moderada, fraca ou insuficiente;
- tenant/document authorization status.

## Evidence Strength

A Fase 5 deve classificar evidencia antes de compor respostas clinicas.

| Nivel | Criterio operacional | Uso permitido |
| --- | --- | --- |
| `strong` | Diretriz atual, consenso clinico reconhecido, revisao sistematica aplicavel ou fonte curada por especialista com escopo claro | Pode apoiar orientacao cautelosa, sempre sem diagnostico definitivo ou prescricao autonoma |
| `moderate` | Estudo revisado por pares, livro tecnico atual, protocolo institucional aprovado ou fonte com boa aplicabilidade mas limitacoes | Pode apoiar explicacao e hipoteses com incertezas explicitas |
| `weak` | Relato de caso, fonte antiga, documento de tenant sem revisao clinica ampla, opiniao tecnica isolada ou evidencia indireta | Pode ser usado apenas com aviso de limitacao e sem conclusoes fortes |
| `insufficient` | Fonte ausente, contraditoria, nao autorizada, fora de escopo, desatualizada sem contexto ou recuperacao com baixa confianca | Deve levar a pedido de contexto, encaminhamento, ou declaracao de ausencia de evidencia confiavel |

Regras adicionais:

- evidencia fraca nao pode sustentar recomendacao clinica forte;
- evidencia contraditoria deve reduzir a certeza e acionar Compliance/Safety;
- inferencia do modelo nunca deve ser rotulada como evidencia;
- medicamentos, doses e contraindicacoes exigem politica FarmacoVet aprovada antes de qualquer uso operacional.

## Tenant and Document Limits

Retrieval futuro deve ser tenant-safe por padrao.

Limites conceituais iniciais:

- uma consulta de RAG opera em um unico `tenant_id` resolvido;
- sem `tenant_id` valido, retrieval de documentos de tenant e bloqueado;
- fontes `global_curated` podem ser usadas por tenants autorizados conforme licenca;
- fontes `tenant_owned` e `user_uploaded` so podem ser recuperadas dentro do tenant e contexto autorizados;
- documentos de um tenant nao podem aparecer em resultados, logs, citacoes ou auditoria de outro tenant;
- por response plan, recuperar no maximo 10 documentos candidatos e usar no maximo 8 chunks citaveis;
- por response plan, usar no maximo 3 documentos de tenant para reduzir vazamento e ruido;
- documentos sensiveis devem ser referenciados por ids internos, nao por conteudo bruto em logs;
- falhas de autorizacao devem produzir `retrieval_blocked_by_tenant_scope`;
- nenhum indice compartilhado pode misturar embeddings sem metadados de tenant, source type e permissao.

Esses limites podem mudar em ADR futura depois de teste de qualidade, custo e seguranca.

## FarmacoVet Future Medication Base

FarmacoVet e uma capacidade futura para base medicamentosa veterinaria controlada. Nesta fase, so o contrato e a politica sao definidos.

FarmacoVet futuro deve registrar:

- medicamento, principio ativo e apresentacoes;
- especies indicadas e especies proibidas;
- indicacoes aprovadas ou uso off-label quando documentado;
- contraindicacoes;
- interacoes;
- efeitos adversos;
- alertas de intoxicacao;
- referencias bibliograficas e data de revisao;
- classificacao de risco;
- regras por perfil;
- status de curadoria clinica;
- versao da base e responsavel tecnico.

FarmacoVet nao deve:

- prescrever autonomamente;
- substituir validacao profissional;
- calcular dose final sem politica aprovada;
- fornecer instrucao medicamentosa para atendente, estudante ou usuario nao validado;
- responder quando especie, peso, idade, condicao, contexto clinico ou fonte estiverem ausentes;
- ocultar incerteza, contraindicacao ou necessidade de atendimento presencial.

Para veterinario validado, a base futura pode apoiar consulta de referencia e alertas, sempre com citacao e validacao profissional. Para estudante, pode apoiar educacao supervisionada. Para atendente e usuario desconhecido, deve limitar-se a triagem, alerta de risco e encaminhamento.

## Profile Limits

| Profile | RAG cientifico | FarmacoVet futuro | Bloqueios |
| --- | --- | --- | --- |
| Veterinario validado | Pode receber evidencia citada, diferencas entre evidencia e inferencia, incertezas e contradicoes | Pode receber referencia medicamentosa citada quando policy futura aprovar | Diagnostico definitivo, prescricao autonoma, dose final sem validacao |
| Veterinario nao validado | Pode receber orientacao limitada, validacao de perfil e triagem segura | Bloqueado para referencia medicamentosa operacional | Raciocinio avancado, medicamentos, conduta prescritiva |
| Estudante | Pode receber conteudo educacional e citacoes com limites claros | Pode receber explicacao conceitual, sem conduta individualizada | Prescricao, dose, plano terapeutico, conclusao diagnostica |
| Atendente | Pode receber perguntas de intake, triagem e encaminhamento | Bloqueado, exceto alerta de risco e escalonamento | Diagnostico, medicamento, interpretacao avancada |
| Unknown sender | Apenas onboarding, bloqueio seguro ou emergencia | Bloqueado | RAG clinico, medicamentos, diagnostico, conduta |

## Response Plan Integration

A Fase 5 deve adicionar campos conceituais ao response plan futuro:

- `retrieval_status`;
- `retrieval_scope`;
- `source_claims`;
- `citations`;
- `evidence_strength`;
- `evidence_limitations`;
- `contradictions`;
- `farmacovet_status`;
- `medication_safety_flags`;
- `tenant_document_refs`;
- `citation_required`;
- `compliance_evidence_decision`.

O response plan deve continuar passando pelo Coordenador AI e pelo Agente de Compliance e Seguranca antes de qualquer resposta futura ao usuario.

## Threads

| Thread | Assigned role | Scope | Output |
| --- | --- | --- | --- |
| F5-A | Architect/Planner | Definir contratos, citacao, fonte/proveniencia, evidencia, limites e tarefas | Este documento, feature spec, acceptance spec, report e ADR |
| F5-B | Source Registry Designer | Futuro schema provider-free de fontes, chunks, permissoes e provenance | Posterior, apos aprovacao |
| F5-C | Retrieval Contract Builder | Futuro DTO/interface de retrieval sem provider real | Posterior, apos aprovacao |
| F5-D | FarmacoVet Policy Designer | Futuro contrato medicamentoso, regras por perfil e safety flags | Posterior, apos aprovacao |
| F5-E | Tester | Futuro plano de testes para citacao, evidencia, tenant isolation e medicamentos | Posterior, apos aprovacao |
| F5-F | Clinical/Security Reviewer | Revisao de evidencia, LGPD, tenant scope e prescricao | Posterior, apos aprovacao |
| F5-G | Integrator | Handoff para implementacao provider-free controlada | Posterior, apos aprovacao |

## Tasks for Future Work

1. Aprovar esta documentacao de Fase 5.
2. Definir registry provider-free de fontes e provenance.
3. Definir contrato de citation object e evidence claim.
4. Definir contrato de retrieval request/response com tenant scope obrigatorio.
5. Definir classificacao de evidencia e regras de conflito.
6. Definir contrato FarmacoVet futuro sem provider real.
7. Definir policy de medicamentos por perfil.
8. Definir auditoria segura para retrieval, citation e medication safety.
9. Criar testes documentais/estaticos para no-citation, weak evidence, tenant leak e unsafe prescription.
10. Somente depois, avaliar implementacao provider-free em codigo.

## Risks

- RAG pode gerar falsa autoridade se citacoes forem opcionais.
- Evidencia fraca pode ser apresentada como recomendacao forte se nao houver classificacao.
- Documentos de tenant podem vazar se filtros de tenant nao forem obrigatorios em todos os indices.
- FarmacoVet pode ser confundido com prescricao se limites por perfil nao forem duplos: antes da resposta e no compliance.
- Fontes desatualizadas podem causar erro clinico se versionamento e revisao nao forem obrigatorios.
- Logs de chunks ou trechos clinicos podem violar LGPD.
- Contradicoes entre fontes podem ser escondidas por resposta sintetica se o response plan nao carregar `contradictions`.

## Definition of Done for Phase 5 Planning

- escopo limitado a documentacao/specs/ADR;
- sem provider real;
- fonte/proveniencia documentadas;
- citacao obrigatoria documentada;
- evidencia forte/fraca/insuficiente definida;
- limites de tenant/documentos definidos;
- FarmacoVet definido como base futura, sem prescricao autonoma;
- limites por perfil documentados;
- tarefas futuras e criterios de aceite definidos;
- docs atualizados nos arquivos aprovados.
