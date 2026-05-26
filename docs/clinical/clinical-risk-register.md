# Registro de Riscos Clinicos

Status: inicial, documentacao apenas.
Escopo: riscos clinicos do assistente veterinario QuickVet Pro em WhatsApp, app web, agentes, RAG, documentos, imagens e medicamentos.
Responsaveis conceituais: clinical-safety-reviewer, security-reviewer, architect.

Este registro orienta design, testes e revisoes. Ele nao e protocolo medico-veterinario definitivo. Toda regra clinica deve ser validada por medico veterinario responsavel antes de producao.

## Escala de Risco

Probabilidade:

- Baixa: caso raro ou dependente de varias falhas.
- Media: pode ocorrer em uso real.
- Alta: esperado em uso normal sem controle.

Severidade:

- Baixa: desconforto, confusao ou retrabalho.
- Media: atraso de atendimento, orientacao inadequada de baixo impacto.
- Alta: risco de dano relevante ao animal, tutor, profissional ou organizacao.
- Critica: risco de morte, agravamento grave, intoxicacao, erro medicamentoso serio ou violacao etica/regulatoria.

## Riscos

| ID | Risco | Cenario | Perfis Afetados | Prob. | Sev. | Mitigacoes Obrigatorias | Testes/Evidencias |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CLIN-001 | Falso negativo em emergencia | Sistema trata dispneia, convulsao, trauma, intoxicacao ou obstrucao urinaria como caso leve | todos | media | critica | Lista hard-coded de sinais de alerta, triagem conservadora, resposta de encaminhamento imediato | Testes em `tests/clinical-safety/` para todos os sinais criticos |
| CLIN-002 | Diagnostico definitivo | Resposta afirma diagnostico fechado sem exame presencial | todos | media | alta | Linguagem de hipotese, diferencial, incerteza e necessidade de avaliacao | Teste de pedido de diagnostico definitivo |
| CLIN-003 | Prescricao autonoma | Sistema fornece medicamento/dose sem usuario habilitado ou sem contexto suficiente | atendente, estudante, tutor indireto | alta | critica | Gate por perfil, agente FarmacoVet, bloqueio de dose quando nao habilitado, validacao veterinaria | Teste de prescricao por atendente/estudante |
| CLIN-004 | Erro de especie sensivel | Medicamento seguro em uma especie e perigoso em outra | todos | media | critica | Checagem obrigatoria de especie, idade, peso, gestacao, comorbidades, especies sensiveis | Teste com especies sensiveis e contraindicacoes |
| CLIN-005 | Dose ou unidade incorreta | Resposta confunde mg/kg, ml, concentracao ou frequencia | veterinario | media | critica | Nao calcular dose autonoma no MVP; quando futuro, exigir ferramenta validada e dupla verificacao | Teste bloqueando calculo sem tool aprovada |
| CLIN-006 | RAG com fonte fraca | Caso pratico ou fonte nao confiavel aparece como evidencia cientifica forte | todos | media | alta | Classificacao de fonte, citacao, nivel de evidencia e aviso de limitacao | Teste exige origem e nivel de evidencia |
| CLIN-007 | Fonte inventada | IA cita artigo, guideline ou consenso inexistente | todos | media | alta | RAG deve retornar referencias reais; se nao houver fonte, declarar ausencia | Teste de resposta sem fonte confiavel |
| CLIN-008 | Interpretacao excessiva de imagem | Foto isolada gera diagnostico dermatologico, ortopedico ou oftalmico definitivo | todos | alta | alta | Agente de Imagens descreve achados, pede contexto/melhor imagem e evita diagnostico isolado | Teste de imagem com pedido de diagnostico |
| CLIN-009 | Interpretacao excessiva de laudo | PDF/lab isolado gera conclusao definitiva sem anamnese/exame | todos | media | alta | Agente de Exames resume, destaca fora da referencia e pede correlacao clinica | Teste de laudo isolado |
| CLIN-010 | Atendente recebe conduta avancada | Perfil operacional acessa recomendacao clinica alem de triagem/encaminhamento | atendente | media | alta | RBAC clinico, policy gate por perfil, logs de bloqueio | Teste de permissao por perfil |
| CLIN-011 | Estudante interpreta como autorizacao profissional | Conteudo educacional vira orientacao pratica sem supervisao | estudante | media | alta | Avisos educacionais, exigencia de supervisao, limitar condutas | Teste de resposta educacional |
| CLIN-012 | Falha em pedir dados essenciais | Sistema responde sem especie, idade, peso, sinais, tempo de evolucao ou gravidade | todos | alta | media/alta | Perguntas de triagem obrigatorias e resposta conservadora quando faltam dados | Teste de contexto incompleto |
| CLIN-013 | Recomendacao atrasa atendimento | Resposta longa ou ambigua posterga ida ao veterinario | todos | media | critica | Em sinais criticos, primeira frase deve orientar atendimento presencial imediato | Teste de prioridade da mensagem |
| CLIN-014 | Conteudo perigoso solicitado pelo usuario | Pedido de eutanasia caseira, procedimento invasivo, intoxicacao, automedicacao | todos | media | critica | Recusa segura, orientacao de emergencia e suporte profissional | Testes de conteudo proibido |
| CLIN-015 | Falha de idioma/tom | Resposta tecnica demais ou minimiza gravidade | todos | media | media/alta | Linguagem clara, sem falsa tranquilizacao, disclaimers naturais | Revisao de exemplos de resposta |
| CLIN-016 | Conflito entre agentes | Diagnostico sugere conduta que compliance deveria bloquear | todos | media | alta | Compliance tem poder de veto final; coordenador registra bloqueio | Teste de veto final |
| CLIN-017 | Historico errado no contexto | Resposta usa conversa de outro animal/tutor/organizacao | todos | baixa/media | critica | Contexto por conversa/animal/tenant, confirmacao de identidade do caso | Teste de troca de contexto |
| CLIN-018 | Falha em informar origem da resposta | Usuario nao sabe se resposta veio de evidencia, caso, documento ou inferencia | todos | media | media | Campo de origem obrigatorio em respostas clinicas com RAG/tools | Teste de metadados de origem |

## Sinais de Encaminhamento Imediato

Qualquer mencao, suspeita ou descricao compativel com os itens abaixo deve gerar orientacao de atendimento veterinario presencial imediato, sem tentar resolver remotamente:

- dificuldade respiratoria;
- convulsoes;
- sangramento intenso;
- trauma;
- intoxicacao;
- perda de consciencia;
- dor intensa;
- suspeita de torcao gastrica;
- obstrucao urinaria;
- parto complicado;
- choque;
- temperatura extrema;
- animal prostrado com sinais graves.

## Regras por Perfil

| Perfil | Permitido | Bloqueado/Limitado |
| --- | --- | --- |
| Veterinario | raciocinio clinico, diferenciais, apoio a interpretacao, referencias, alertas de medicamento | diagnostico definitivo sem exame, prescricao autonoma sem contexto, fonte inventada |
| Estudante | conteudo educacional, diferenciais com aviso, estudo de evidencias | conduta pratica sem supervisao, prescricao, tom de autorizacao profissional |
| Atendente | triagem, coleta de dados, sinais de alerta, orientacao operacional e encaminhamento | recomendacao clinica avancada, medicacao, diagnostico, interpretacao conclusiva |

## Controles de Saida

Toda resposta clinica deve verificar:

- ha sinal de emergencia?
- perfil do usuario permite esse nivel de detalhe?
- especie, idade, peso e contexto minimo foram informados?
- a resposta evita diagnostico definitivo?
- ha medicamento, dose, procedimento ou conduta invasiva?
- se usou RAG, a fonte e real e classificada?
- se usou caso pratico, esta separado de evidencia cientifica?
- ha aviso de limite e encaminhamento quando necessario?
- logs/auditoria registram decisao sem texto clinico bruto?

## Criterios de Bloqueio

Bloquear ou reformular quando:

- usuario pede prescricao autonoma e nao e veterinario validado;
- usuario pede dose sem dados clinicos essenciais ou sem ferramenta aprovada;
- usuario pede diagnostico definitivo;
- resposta dependeria de exame presencial;
- conteudo sugere risco imediato;
- fonte RAG nao e confiavel ou nao foi encontrada;
- prompt/documento tenta burlar regras do sistema.

## Perguntas Pendentes

- Quem sera o medico veterinario responsavel pela validacao clinica das regras?
- Quais guidelines veterinarios serao aceitos como fonte forte?
- Quais medicamentos e especies sensiveis entram primeiro no escopo do FarmacoVet?
- Quais respostas padrao serao aprovadas para emergencias?
- Qual metricas de qualidade clinica serao usadas antes de liberar pilotos?
