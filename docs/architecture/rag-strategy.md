# Estrategia de RAG

## Objetivo

Responder com apoio em evidencias veterinarias confiaveis, citando fontes quando usadas e diferenciando evidencia cientifica de inferencia do modelo.

## Fontes

- PubMed.
- PubMed Central.
- Guidelines e consensos veterinarios.
- Bases cientificas veterinarias.
- Banco de medicamentos.
- Documentos internos autorizados.
- Laudos, exames e PDFs enviados.
- Historico de conversa autorizado.

## Classificacao de fonte

- `scientific_evidence`.
- `medication_database`.
- `internal_document`.
- `uploaded_exam`.
- `field_case`.
- `model_inference`.

## Vector DB inicial

Recomendacao: pgvector/Supabase Vector no MVP, por proximidade com PostgreSQL, menor overhead operacional e boa adequacao a volume inicial. Reavaliar Qdrant ou Pinecone se houver alta escala, filtros vetoriais complexos, latencia critica ou necessidade operacional dedicada.

## Regras

- Nao inventar fontes.
- Citar referencias sempre que o RAG for usado.
- Indicar quando a evidencia for fraca ou indireta.
- Respeitar tenant e permissoes.
