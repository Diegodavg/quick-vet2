# Scientific Evidence Sales Thread

SCIENTIFIC_EVIDENCE_SALES_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Promessa comercial de evidencia cientifica
Worker: Scientific Sales Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Transformar o source registry do RAG cientifico em uma promessa comercial
segura. A venda pode explicar que o produto foi desenhado para priorizar
literatura veterinaria revisada por pares, guidelines e consensos, mas nao
pode afirmar que o RAG cientifico esta em producao ou que artigos ja foram
indexados para clientes reais.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Scientific Sales Builder | Criar `COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1`. |
| RAG Clinical Reviewer | Reutilizar familias do source registry provider-free. |
| Commercial Agent | Separar claim permitido de promessa proibida. |
| Clinical Safety Reviewer | Impedir falsa autoridade clinica e evidencia fraca como consenso. |
| Security Reviewer | Bloquear provider, download, embeddings, dados reais e payloads. |
| Tester | Cobrir contagens, source families, RAG production false e safe summary. |

## Contrato

Marcador: `COMMERCIAL_SCIENTIFIC_EVIDENCE_SALES_V1`.

O contrato permite explicar a base cientifica planejada com status
`ready_to_explain_provider_free_basis`, desde que `productionRagLive` permaneça
`false`.

Familias exibidas:

- PubMed/MEDLINE;
- PubMed Central;
- NLM Veterinary Science Search;
- WSAVA Global Guidelines;
- AAHA Guidelines;
- Veterinary Guidelines And Consensus;
- Peer-Reviewed Veterinary Journals.

## Claims permitidos

- O produto foi desenhado para priorizar literatura veterinaria revisada por
  pares, guidelines e consensos.
- PubMed/MEDLINE, PubMed Central, WSAVA, AAHA e revistas veterinarias
  revisadas entram como familias planejadas.
- Toda resposta futura com RAG deve declarar origem, citacao e tipo de
  evidencia.
- Casos praticos, documentos do usuario e inferencia do modelo nao substituem
  evidencia cientifica.
- RAG em producao depende de indexacao aprovada, revisao clinica, tenant
  isolation e gates de custo/provider.

## Claims proibidos

- RAG cientifico em producao;
- base cientifica completa ja indexada;
- citacoes automaticas ja validadas em cliente real;
- revistas pagas liberadas sem licenca;
- evidencia fraca como consenso;
- documento do usuario como literatura cientifica;
- resposta clinica final sem Coordenador AI e Compliance.

## Fora de escopo

- chamar PubMed, PMC, NLM, publisher ou OpenAI;
- baixar artigo ou texto completo;
- gerar embeddings;
- gravar vector DB;
- ativar RAG de producao;
- criar resposta clinica final;
- usar dados reais.

## Criterio de pronto

- Contrato comercial exportado.
- UI `/sales` mostra familias cientificas e `RAG production false`.
- Unit tests cobrem source families, contagens e safe summary.
- Checks de UI e sales runtime exigem marcadores.
- Build, export, navegador local e secret scan passam.
