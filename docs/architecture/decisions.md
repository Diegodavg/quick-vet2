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
