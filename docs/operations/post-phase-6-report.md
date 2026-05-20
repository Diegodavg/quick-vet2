# Post-Phase 6 Report - Scientific RAG Policy And Clinical Phrase Tests

Status: completed and ready for commit.
Owner: coordinator with clinical phrase and RAG evidence edge threads.
Date: 2026-05-20.

## Objective

Reforcar duas areas criticas antes de qualquer provider real: o RAG clinico deve
usar revistas cientificas, guidelines e consensos como base primaria; e as regras
de seguranca clinica precisam reconhecer variacoes comuns de sinais graves.

## Scope Completed

Esta entrega:

- documentou que o RAG clinico deve priorizar literatura cientifica veterinaria
  revisada por pares, guidelines, consensos, revisoes e artigos indexados;
- registrou ADR propria para literatura cientifica como base primaria do RAG;
- atualizou spec e prompt do agente RAG para tratar documentos internos, laudos,
  historico e casos praticos como contexto complementar;
- adicionou testes de frase variante para sinais de emergencia;
- adicionou testes de RAG para evidencia fraca, caso pratico, historico de
  conversa, documento de usuario permitido/bloqueado e mismatch de bucket;
- manteve tudo sem PubMed real, revistas reais, LLM, embeddings, vector DB,
  banco, storage, WhatsApp, Mercado Pago, dados reais ou credenciais.

## Threads Executed

| Thread | Responsibility | Result |
| --- | --- | --- |
| Post-F6-A Clinical Phrase Safety Tester | Cobrir variacoes com acento, caixa alta/baixa e multiplos sinais criticos | `tests/unit/clinical-safety-phrase-variants.test.ts` |
| Post-F6-B RAG Evidence Edge Tester | Cobrir evidencia fraca, separacao de casos/contexto/documentos e prioridade cientifica | `tests/unit/rag-clinical-evidence-edge.test.ts` |

## Coverage Added

| Area | Tests |
| --- | --- |
| Clinical phrase variants | dificuldade respiratoria/cianose, convulsao/tremores, hemorragia/muito sangue, intoxicacao/veneno/remedio, torcao gastrica/abdomen/vomito, obstrucao urinaria, choque/gengiva branca e temperatura extrema |
| Multiple emergency signs | multiplos sinais preservam todos os flags esperados, disclaimers obrigatorios e bloqueios de diagnostico/prescricao/instrucao invasiva remota |
| RAG weak evidence | evidencia fraca ou desconhecida gera warning, mas pode ser permitida quando a fonte continua citavel |
| RAG scientific priority | literatura cientifica permanece como fonte primaria quando misturada com caso pratico |
| RAG context separation | caso pratico, historico de conversa e documento do usuario ficam separados de evidencia cientifica |
| RAG tenant document safety | documento de usuario exige allowlist e organizacao correta; documento sem permissao ou cross-tenant bloqueia |

## Verification

Validacoes executadas com sucesso:

- `npm run test:unit` passou com 125 testes e 125 aprovacoes.
- `npm run check:post-phase-1`;
- `npm run typecheck`;
- `npm run lint`;
- `npm run check`;
- `npm run build`.

## Boundaries Preserved

Esta entrega nao:

- conecta PubMed, PubMed Central, revistas cientificas reais ou qualquer base
  externa;
- cria embeddings, vector DB, banco, storage, filas, WhatsApp real, Mercado Pago
  ou LLM real;
- adiciona dados reais, PDFs reais, laudos reais, casos reais, prompts reais,
  tokens ou segredos;
- gera resposta clinica final ao usuario;
- transforma casos praticos, documentos internos ou historico em evidencia
  cientifica primaria.

## Residual Risks

- A qualidade cientifica real ainda depende de conectores, curadoria,
  filtros de fonte, ranking, revisao clinica e avaliacao antes de producao.
- As variantes clinicas ainda sao deterministicas e sinteticas; faltam typo,
  linguagem informal ampla e red-team com responsavel clinico.
- O RAG real ainda precisa de estrategia de indexacao, metadados de revista,
  revisao por pares, data, DOI/PMID quando disponivel e politicas de atualizacao.

## Recommended Next Steps

1. Criar matriz de fontes cientificas aceitas para RAG real: journal,
   guideline, consenso, revisao, PMID/DOI e data.
2. Expandir FarmacoVet com classes de medicamento, especies sensiveis e riscos
   de gestacao/lactacao.
3. Criar testes provider-free de files/upload antes de storage real.
4. Manter qualquer RAG real bloqueado ate credenciais, conectores, revisao
   clinica, seguranca e LGPD estarem aprovados.
