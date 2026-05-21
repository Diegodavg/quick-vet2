# System Overview

## Componentes

- Landing page: aquisicao, planos, FAQ, termos e CTA de trial.
- App web: cadastro, organizacoes, validacao, dashboard, billing, historico, uploads e admin.
- API backend: regras de negocio, integracoes, webhooks, filas e persistencia.
- WhatsApp provider: API oficial ou provider intermediario.
- AI Coordinator: orquestra agentes e aplica politicas.
- Agents: triagem, diagnostico, RAG, FarmacoVet, exames, imagens, casos, compliance e comercial.
- RAG service: ingestion, embeddings, vector search, citacoes e classificacao de fonte.
- Billing: trial, Mercado Pago, assinatura e bloqueios.
- Audit: eventos minimizados, seguranca e rastreabilidade.

## Arquitetura inicial

```mermaid
flowchart LR
  TUTOR["Tutor chega, liga ou manda mensagem"] --> TEAM["Equipe da clinica"]
  TEAM --> W["WhatsApp da IA contratado"]
  W --> API["Backend API"]
  APP["App Web"] --> API
  API --> DB["PostgreSQL"]
  API --> Q["Redis/BullMQ"]
  API --> S["Storage S3/Supabase"]
  Q --> C["AI Coordinator"]
  C --> T["Triage"]
  C --> D["Diagnosis"]
  C --> R["RAG Clinical"]
  C --> P["FarmacoVet"]
  C --> X["Exams/Images/Cases"]
  C --> G["Compliance"]
  R --> V["Vector DB"]
  API --> B["Billing/Mercado Pago"]
  API --> A["Audit"]
```

## Boundaries

- O WhatsApp nunca chama agentes diretamente.
- O Coordenador responde ao usuario interno/equipe da clinica, nunca ao tutor final diretamente, e sempre passa por compliance.
- Billing e trial bloqueiam interacao clinica antes do processamento caro.
- RAG deve respeitar tenant, fonte e permissao.
