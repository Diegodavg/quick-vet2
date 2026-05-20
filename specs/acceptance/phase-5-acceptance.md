# Acceptance - Phase 5 RAG Cientifico + FarmacoVet

## General

- Phase 5 permanece documentacao/specification ate uma tarefa futura desbloquear implementacao.
- Nenhum provider real de LLM, embeddings, vector DB, FarmacoVet, storage, banco, fila, WhatsApp ou billing e conectado.
- Nenhuma credencial, token, segredo, documento clinico real, dump, imagem, audio, PDF ou dado de paciente e adicionado.
- O escopo preserva apoio clinico/triagem apenas, sem diagnostico definitivo e sem prescricao autonoma.

## Source and Provenance

- Toda fonte futura tem contrato de provenance documentado.
- O contrato inclui source id, source type, tenant scope, titulo, responsavel, publicacao, revisao, versao, identificador, idioma, licenca, curadoria, checksum quando aplicavel e perfis autorizados.
- `global_curated`, `tenant_owned`, `user_uploaded` e `restricted` estao definidos.
- Fontes cientificas, documentos de tenant, documentos de usuario, politicas internas, FarmacoVet futuro e inferencia do modelo sao diferenciados.
- Fonte sem provenance suficiente nao pode sustentar claim clinico.

## Mandatory Citation

- Todo uso futuro de RAG exige citacao.
- O contrato de citacao inclui citation id, source id, source type, titulo, versao/data, chunk ou pagina, retrieval timestamp, evidence strength e tenant authorization status.
- A spec bloqueia citacoes inventadas.
- A spec bloqueia claims cientificos sem fonte recuperada.
- A spec exige separacao entre evidencia recuperada e inferencia do modelo.
- Ausencia de fonte confiavel deve produzir declaracao de ausencia de evidencia, pedido de contexto ou encaminhamento seguro.

## Evidence Strength

- A spec define `strong`, `moderate`, `weak` e `insufficient`.
- Evidencia forte e moderada exigem citacao e aplicabilidade clara.
- Evidencia fraca nao pode sustentar recomendacao clinica forte.
- Evidencia insuficiente nao pode ser transformada em certeza por inferencia do modelo.
- Contradicoes entre fontes devem aparecer no response plan e passar por Compliance/Safety.

## Tenant and Document Limits

- Retrieval futuro opera em um unico tenant por request.
- Documentos `tenant_owned` e `user_uploaded` exigem `tenant_id` valido e permissao.
- Documentos de tenant nao podem aparecer em outro tenant.
- Logs e auditoria nao registram texto clinico bruto, chunks completos, documento sensivel ou dados pessoais.
- Limites iniciais estao documentados: maximo de 10 documentos candidatos, 8 chunks citaveis e 3 documentos de tenant por response plan.
- Falhas de tenant scope geram disposition segura como `retrieval_blocked_by_tenant_scope`.

## FarmacoVet Future Base

- FarmacoVet e definido como base medicamentosa futura, nao provider real desta fase.
- O contrato futuro inclui medicamento, principio ativo, especies, indicacoes, contraindicacoes, interacoes, efeitos adversos, intoxicacao, referencias, revisao, versao, responsavel tecnico e safety flags.
- FarmacoVet nao prescreve autonomamente.
- FarmacoVet nao substitui validacao profissional.
- Perguntas de dose, intoxicacao, reacao adversa, erro de administracao ou especie sensivel exigem triagem de risco e Compliance/Safety.
- A spec bloqueia conteudo medicamentoso para atendente, usuario desconhecido e perfil nao autorizado.
- Gestacao, lactacao, comorbidades, uso concomitante, medicamento humano e
  toxicidade critica exigem flags de seguranca e revisao veterinaria.
- Base medicamentosa real continua bloqueada ate fonte, licenca, curadoria,
  versao, data de revisao, responsavel tecnico e testes serem aprovados.
- FarmacoVet nao entrega resposta final direta ao usuario; ele entrega pacote ao
  Coordenador AI e Compliance/Safety.

## Profile Limits

- Veterinario validado pode receber evidencia citada e futura referencia medicamentosa dentro de limites profissionais.
- Veterinario nao validado fica limitado a triagem segura e validacao/onboarding.
- Estudante recebe educacao e conceitos com citacao, sem conduta individualizada.
- Atendente recebe intake, triagem e escalonamento, sem diagnostico ou medicamento.
- Unknown sender recebe onboarding/bloqueio seguro ou emergencia, sem RAG clinico ou medicamentos.
- Emergency referral permanece disponivel para todos os perfis.

## Response Plan Integration

- Campos conceituais de retrieval, fonte, citacao, evidencia, conflitos, FarmacoVet e medication safety estao definidos.
- RAG e FarmacoVet entram como fontes controladas do response plan, nao como bypass do Coordenador AI.
- Compliance/Safety continua obrigatorio antes de qualquer resposta clinica futura.
- Claims bloqueados devem ser explicitados em `blocked_source_claims` ou disposition equivalente.

## Audit and LGPD

- Auditoria futura registra ids, disposicoes, contadores, source types, tenant scope e compliance decision.
- Auditoria futura nao registra texto clinico bruto, trechos extensos de fontes, documentos sensiveis, imagens, audios, PDFs, dados pessoais, phone numbers completos ou deliberacao interna.
- Documentos de tenant e documentos de usuario recebem referencias internas e politicas de retencao/exclusao.
- Segregacao por organizacao/tenant e obrigatoria.

## Non-Goals Enforcement

- Acceptance nao exige codigo executavel.
- Acceptance nao exige testes automatizados nesta entrega documental.
- Acceptance nao exige database, vector DB, embeddings, LLM, filas, storage ou WhatsApp.
- Acceptance nao exige FarmacoVet real.
- Acceptance nao exige prompt final de producao.
- Acceptance nao exige resposta final enviada a usuario.

## Documentation Readiness

- `docs/operations/phase-5-execution.md` documenta plano, limites, riscos, tarefas e criterio de pronto.
- `docs/operations/phase-5-report.md` documenta entrega, decisoes, fronteiras e proximos passos.
- `specs/features/phase-5-rag-pharmacovet.md` documenta feature spec de RAG/FarmacoVet.
- `specs/acceptance/phase-5-acceptance.md` documenta criterios de aceite.
- `docs/architecture/decisions.md` registra ADR curta para RAG/FarmacoVet provider-free.

## Done Criteria

- Escopo respeitado e limitado aos arquivos aprovados.
- Fonte/proveniencia documentadas.
- Citacao obrigatoria documentada.
- Evidencia forte/fraca/insuficiente documentada.
- Tenant/document limits documentados.
- FarmacoVet documentado como futuro, sem provider real.
- Prescricao autonoma bloqueada.
- Limites por perfil documentados.
- Tarefas futuras e riscos documentados.
