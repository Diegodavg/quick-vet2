# Decisions

## ADR-0001 - Estrutura inicial de repositorio

Status: Aceita.

Decisao: criar fundacao documental e modular antes de implementar produto.

Justificativa: o dominio envolve dados sensiveis, seguranca clinica, billing e integracoes externas. A base precisa orientar Codex, agentes e futuras implementacoes.

## ADR-0002 - WhatsApp oficial como recomendacao inicial de producao

Status: Proposta.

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
