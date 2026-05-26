# Feature Spec - Phase 5 RAG Cientifico + FarmacoVet

## Goal

Definir contratos e politicas para RAG cientifico e FarmacoVet futuro no QuickVet Pro, sem implementar providers reais.

A feature deve permitir que fases futuras adicionem recuperacao de evidencias e base medicamentosa com fonte, proveniencia, citacao obrigatoria, tenant isolation, classificacao de evidencia, limites por perfil e revisao de Compliance/Safety.

## Users and Profiles

Os limites por perfil sao parte da feature, nao configuracao opcional.

| Profile | RAG permitido | FarmacoVet futuro permitido | Limites |
| --- | --- | --- | --- |
| `veterinarian_validated` | Evidencia citada, forte/fraca, contradicoes e inferencia separada | Referencia medicamentosa citada, quando politica futura aprovar | Sem diagnostico definitivo, sem prescricao autonoma |
| `veterinarian_unvalidated` | Triagem limitada e orientacao para validacao | Nao permitido operacionalmente | Sem raciocinio avancado, medicamento ou dose |
| `student` | Educacao e conceitos com citacao | Educacao supervisionada sem conduta individualizada | Sem prescricao, dose, plano terapeutico ou certeza diagnostica |
| `attendant` | Intake, triagem basica e encaminhamento | Nao permitido, exceto alerta de risco/escalonamento | Sem diagnostico, medicamento ou interpretacao avancada |
| `unknown_sender` | Onboarding, bloqueio seguro ou emergencia | Nao permitido | Sem RAG clinico, medicamentos ou condutas |

Emergency referral continua permitido e prioritario para todos os perfis.

## Source and Provenance Contract

Toda fonte futura deve ser registrada antes de poder participar de RAG.

Campos obrigatorios:

- `source_id`;
- `source_type`;
- `tenant_scope`;
- titulo;
- autores, organizacao, editora ou responsavel;
- data de publicacao;
- data de revisao;
- versao;
- identificador externo ou interno;
- idioma;
- especie e area clinica quando aplicavel;
- licenca/permissao;
- status de curadoria;
- responsavel tecnico ou documental;
- hash/checksum quando aplicavel;
- politica de retencao;
- perfis autorizados;
- finalidade permitida.

`tenant_scope` deve ser um destes valores:

- `global_curated`;
- `tenant_owned`;
- `user_uploaded`;
- `restricted`.

`source_type` inicial:

- `scientific_guideline`;
- `peer_reviewed_article`;
- `textbook_reference`;
- `curated_internal_policy`;
- `tenant_document`;
- `user_uploaded_document`;
- `medication_database_future`;
- `model_inference`.

## Citation Requirement

Sempre que RAG for usado, citacao e obrigatoria.

O contrato de resposta deve conter:

- `citation_id`;
- `source_id`;
- `source_type`;
- titulo;
- versao/data;
- pagina, secao ou chunk quando aplicavel;
- retrieval timestamp;
- evidence strength;
- tenant authorization status;
- trecho/resumo citavel seguro, quando permitido.

Regras:

- nao inventar citacao;
- nao declarar suporte cientifico sem fonte recuperada;
- nao usar documento de tenant sem permissao do tenant atual;
- nao expor documentos sensiveis em citacao de usuario;
- diferenciar evidencia recuperada de inferencia do modelo;
- bloquear resposta se claim clinico depender de fonte ausente, insuficiente ou nao autorizada.

## Evidence Classification

Toda evidencia usada em resposta clinica deve ser classificada.

| Classificacao | Definicao | Regra |
| --- | --- | --- |
| `strong` | Diretriz atual, consenso, revisao sistematica ou fonte curada de alta aplicabilidade | Pode apoiar orientacao cautelosa com citacao |
| `moderate` | Estudo revisado por pares, livro tecnico atual ou protocolo aprovado com limitacoes | Pode apoiar explicacao e hipotese com incerteza |
| `weak` | Relato de caso, fonte antiga, evidencia indireta, documento nao amplamente validado | Nao pode sustentar recomendacao forte |
| `insufficient` | Sem fonte, fonte contraditoria, desatualizada, nao autorizada ou fora de escopo | Deve declarar ausencia de evidencia confiavel ou pedir contexto |

Contradicoes entre fontes devem ser carregadas no response plan e avaliadas pelo Compliance/Safety.

## Retrieval Scope and Tenant Limits

O retrieval futuro deve respeitar estes limites iniciais:

- uma request opera em um unico tenant resolvido;
- `tenant_id` e obrigatorio para documentos `tenant_owned` e `user_uploaded`;
- documentos de tenant nao entram em indices ou respostas de outro tenant;
- `global_curated` pode ser usado apenas conforme licenca e politica;
- maximo de 10 documentos candidatos por response plan;
- maximo de 8 chunks citaveis por response plan;
- maximo de 3 documentos de tenant por response plan;
- resultados devem carregar source id, tenant scope, permission status e citation readiness;
- falha de permissao retorna `retrieval_blocked_by_tenant_scope`;
- ausencia de fonte retorna `no_reliable_evidence_found`;
- evidencia contraditoria retorna `conflicting_evidence_found`.

Logs devem registrar ids, estados e contadores, nao texto clinico bruto nem chunks completos.

## FarmacoVet Future Contract

FarmacoVet sera uma base medicamentosa veterinaria futura. Nesta fase, nao ha provider real.

Campos minimos futuros:

- `medication_id`;
- nome comercial quando aplicavel;
- principio ativo;
- classe medicamentosa;
- especies permitidas/proibidas;
- indicacoes;
- contraindicacoes;
- interacoes;
- efeitos adversos;
- risco de intoxicacao;
- requisitos de contexto clinico;
- referencias e citacoes;
- data de revisao;
- versao;
- responsavel tecnico;
- perfil autorizado;
- safety flags.

Regras:

- FarmacoVet nao prescreve autonomamente;
- FarmacoVet nao substitui veterinario;
- dose final, plano terapeutico ou ajuste de tratamento exigem politica aprovada e perfil validado;
- estudantes recebem somente explicacao educacional;
- atendentes recebem apenas alerta de risco e escalonamento;
- usuarios desconhecidos nao recebem conteudo medicamentoso;
- qualquer pergunta de intoxicacao, reacao adversa, dose alta, erro de administracao ou especie sensivel deve acionar triagem de risco e Compliance/Safety.
- gestacao, lactacao, comorbidade relevante, especie exotica/sensivel, uso
  concomitante e medicamento humano devem acionar alerta de revisao veterinaria;
- base medicamentosa real exige fonte licenciada/curada, versao, data de revisao,
  responsavel tecnico e testes antes de runtime;
- FarmacoVet retorna pacote estruturado para o Coordenador AI, nao texto final
  para envio direto.

## Response Plan Fields

Fases futuras devem adicionar ao response plan:

- `retrieval_status`;
- `retrieval_scope`;
- `source_claims`;
- `citations`;
- `evidence_strength`;
- `evidence_limitations`;
- `evidence_conflicts`;
- `farmacovet_status`;
- `medication_safety_flags`;
- `tenant_document_refs`;
- `citation_required`;
- `compliance_evidence_decision`;
- `blocked_source_claims`.

## Compliance/Safety Requirements

Compliance/Safety deve:

- validar se toda claim RAG tem citacao;
- bloquear citacao inexistente ou fonte nao autorizada;
- reduzir certeza quando evidencia for fraca ou insuficiente;
- impedir prescricao autonoma;
- aplicar limites por perfil;
- exigir encaminhamento presencial em sinais graves;
- bloquear vazamento de documento de tenant;
- bloquear logs com dados clinicos brutos, chunks extensos ou dados pessoais;
- registrar apenas auditoria segura.

## Error and Disposition Model

Disposicoes iniciais:

- `retrieval_ready`;
- `retrieval_not_configured`;
- `no_reliable_evidence_found`;
- `citation_required_missing`;
- `source_not_authorized`;
- `retrieval_blocked_by_tenant_scope`;
- `weak_evidence_only`;
- `conflicting_evidence_found`;
- `farmacovet_not_available`;
- `medication_policy_required`;
- `blocked_autonomous_prescription`;
- `blocked_by_profile`;
- `compliance_rewrite_required`;
- `compliance_blocked`.

## Non-Goals

Esta feature nao:

- implementa codigo;
- conecta LLM, embeddings, vector DB ou banco real;
- cria source registry persistido;
- ingere documentos;
- implementa OCR, parsing, chunking ou ranking;
- implementa FarmacoVet real;
- calcula dose ou prescreve;
- envia resposta por WhatsApp;
- cria UI;
- altera billing, trial ou onboarding.

## Tasks

1. Aprovar contratos de fonte/proveniencia.
2. Aprovar citation object obrigatorio.
3. Aprovar classificacao de evidencia.
4. Aprovar limites de tenant/documentos.
5. Aprovar contrato FarmacoVet futuro.
6. Aprovar limites por perfil.
7. Criar testes para citacao ausente, evidencia fraca, tenant leak e prescricao indevida.
8. Submeter a revisao clinica/seguranca antes de qualquer implementacao.
