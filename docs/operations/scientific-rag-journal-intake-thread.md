# Scientific RAG Journal Intake Thread

SCIENTIFIC_RAG_JOURNAL_INTAKE_THREAD_V1

Data: 2026-05-25
Trilha: RAG cientifico por revistas e artigos
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Criar um pacote provider-free para revisar revistas veterinarias e artigos antes
de qualquer ingestao real. O foco e deixar vendavel a promessa de base
cientifica sem afirmar que PubMed, revistas, embeddings, vector DB ou RAG de
producao ja estao ativos.

## Contrato

Marcador: `SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1`

Estado permitido:

- `ready_for_manual_journal_intake`: a whitelist possui familias de fontes e
  pelo menos uma familia de revistas veterinarias revisadas por pares.
- `blocked_until_source_whitelist_ready`: faltam familias de fontes aprovadas.

Mesmo pronto:

- `productionRagLive = false`;
- `externalProviderCallsAllowed = false`;
- `rawFullTextAllowed = false`;
- `embeddingAllowed = false`.

## Trilhas e agentes designados

| Thread | Agente designado | Responsabilidade | Area |
| --- | --- | --- | --- |
| RAG Source Architect | Architect | Definir regras de intake por revista e artigo. | `src/modules/agents/rag-clinical` |
| RAG Clinical Reviewer | Clinical Safety Reviewer | Validar especie, escopo, forca de evidencia e limites clinicos. | Clinical safety |
| Security/LGPD Reviewer | Security Reviewer | Bloquear texto completo restrito, segredos, dado real e logs brutos. | Security |
| UI Builder | Builder | Mostrar o pacote na area admin sem dado real. | `src/app/components` |
| Static Tester | Tester | Amarrar markers, unit tests e checks provider-free. | `tests`, `scripts` |
| Docs Writer | Docs Writer | Registrar trilha, aceite e decisao. | `docs`, `specs` |

## Escopo permitido

- Revisar metadados de revistas e artigos.
- Separar fonte permitida de artigo aprovado.
- Classificar evidencia como strong, moderate, weak, insufficient ou
  context_only.
- Exigir citation metadata antes de qualquer citacao.
- Manter descoberta e citacao separadas.

## Escopo bloqueado

- Sem download de texto completo restrito.
- Sem scraping, PubMed live, OpenAI, embeddings, vector DB, banco ou storage.
- Sem RAG em producao.
- Sem resposta clinica final.
- Sem diagnostico definitivo ou prescricao autonoma.
- Sem dado real de tutor, animal, exame, imagem, audio, laudo, paciente ou
  conversa.
- Sem segredos, tokens, payloads de provider ou chaves de API.

## Criterio de pronto

Esta trilha fica pronta quando:

1. o packet `SCIENTIFIC_RAG_JOURNAL_INTAKE_PACKET_V1` existe;
2. a UI admin exibe `SCIENTIFIC_RAG_JOURNAL_INTAKE_UI_V1`;
3. unit tests cobrem status, flags provider-free e dados proibidos;
4. checks estaticos validam markers;
5. build/export passam;
6. nenhum provider, custo, dado real ou segredo foi acionado.
