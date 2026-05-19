# Triades Operacionais

## Triade 1 - Produto, Arquitetura e Execucao

1. Produto define problema, persona, regra de negocio e criterio de sucesso.
2. Arquitetura transforma isso em limites, contratos, dados e riscos.
3. Execucao divide em specs, tarefas, testes e criterio de pronto.

Saida esperada: spec em `specs/features/`, criterio em `specs/acceptance/` e decisao em `docs/architecture/decisions.md` quando necessario.

## Triade 2 - Builder, Reviewer e Tester

1. Builder implementa escopo aprovado.
2. Reviewer busca bugs, regressao, contrato quebrado e riscos.
3. Tester cobre unitarios, integracao, e2e e seguranca clinica.

Nenhuma feature clinica deve passar sem revisao de seguranca clinica.

## Triade 3 - Explorer, Planner e Implementer

1. Explorer mapeia o estado atual sem alterar arquivos.
2. Planner define marcos, riscos e contratos.
3. Implementer executa em etapas pequenas.

Usar para tarefas complexas, integracoes externas e areas de alto risco.
