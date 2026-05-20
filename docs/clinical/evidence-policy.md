# Politica de Evidencias

## Prioridade

1. Guidelines e consensos veterinarios.
2. Revistas cientificas veterinarias revisadas por pares.
3. Revisoes sistematicas e revisoes narrativas confiaveis.
4. Estudos clinicos e experimentais relevantes.
5. Livros e referencias veterinarias reconhecidas.
6. Casos e relatos de campo, sempre marcados como baixa evidencia.
7. Documentos internos e historico autorizado, sempre como contexto do caso.
8. Inferencia do modelo, sempre marcada como tal.

## Base primaria do RAG

O RAG clinico deve usar literatura cientifica como base primaria. Na pratica,
isso significa privilegiar artigos e revisoes de revistas cientificas,
guidelines, consensos e bases indexadas como PubMed/PubMed Central quando a
pergunta envolver sintomas, diagnosticos diferenciais, condutas iniciais,
prognostico, medicamentos ou seguranca clinica.

Quando nao houver literatura confiavel suficiente, o sistema deve declarar essa
limitacao em vez de preencher a resposta com inferencia, relato pratico ou
documento interno.

## Citacoes

Quando RAG for usado, citar fonte, ano quando disponivel e tipo de documento. Se nao houver fonte confiavel, declarar limitacao.

## Separacao obrigatoria

O sistema deve separar:

- evidencia cientifica;
- informacao medicamentosa;
- documento enviado pelo usuario;
- caso pratico;
- inferencia do modelo.

Casos praticos, documentos enviados e historico de conversa podem orientar o
contexto, mas nao podem ser promovidos a consenso cientifico.
