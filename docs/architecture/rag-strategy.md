# Estrategia de RAG

## Objetivo

Responder com apoio em evidencias veterinarias confiaveis, citando fontes quando usadas e diferenciando evidencia cientifica de inferencia do modelo.

O RAG clinico deve usar literatura cientifica veterinaria como base primaria:
revistas cientificas revisadas por pares, guidelines, consensos, revisoes e
artigos indexados. Documentos internos, laudos enviados, historico autorizado e
casos praticos podem ajudar o contexto, mas nao substituem a base cientifica.

## Fontes

### Fontes primarias

- Revistas cientificas veterinarias revisadas por pares.
- Guidelines e consensos veterinarios.
- Revisoes sistematicas, revisoes narrativas confiaveis e artigos indexados.
- PubMed.
- PubMed Central.
- Bases cientificas veterinarias.

### Fontes complementares

- Banco de medicamentos.
- Bases diagnosticas.
- Documentos internos autorizados.
- Laudos, exames e PDFs enviados.
- Historico de conversa autorizado.
- Casos e relatos de campo.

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

- Priorizar fonte cientifica revisada por pares e guideline quando houver
  conflito com caso pratico, documento interno ou inferencia do modelo.
- Nao inventar fontes.
- Citar referencias sempre que o RAG for usado.
- Indicar quando a evidencia for fraca, indireta, nao revisada por pares ou
  insuficiente.
- Respeitar tenant e permissoes.
- Nao apresentar documento de usuario, historico de conversa ou relato de campo
  como evidencia cientifica.
