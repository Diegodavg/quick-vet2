# Post-Fase 8 Files/Upload Security Review

Status: documentacao, revisao, contratos e testes provider-free.
Escopo: PDFs, imagens, audios e documentos clinicos no marco files/upload.

## Resultado

Pronto para o primeiro contrato provider-free de intake de arquivos. Nao esta
pronto para storage real, OCR, transcricao, analise clinica automatica,
embeddings, RAG de arquivo, dados reais ou provider externo.

## Achados

### P1 - Storage real ainda deve permanecer bloqueado

Nao ha ADR de provider, subprocessadores, malware scan, configuracao de bucket,
politica de URL assinada, teste de exclusao ponta a ponta ou validacao de
tenant scope em storage. Qualquer implementacao real antes desses itens aumenta
risco de vazamento de dados clinicos.

### P1 - OCR, transcricao e analise clinica automatica devem ficar bloqueados

PDFs, imagens e audios podem conter dados sensiveis, prompt injection e contexto
clinico incompleto. Nesta etapa eles devem permanecer em quarentena e nao podem
alimentar resposta clinica, RAG, diagnostico, prescricao ou resumo automatico.

### P1 - Logs de arquivo precisam ser minimizados desde o contrato

Nome livre de arquivo, caption, URL, path interno, payload bruto, texto extraido,
transcricao e conteudo clinico devem ser proibidos em logs, traces, analytics e
mensagens de erro. Apenas metadados seguros devem ser auditados.

### P2 - Retencao e exclusao precisam cobrir derivados futuros

A exclusao futura deve remover arquivo bruto, caches, thumbnails, jobs
pendentes, OCR, transcricoes, chunks, embeddings e referencias de RAG. Sem isso,
o usuario pode apagar o arquivo fonte e ainda deixar residuos clinicos ativos.

### P2 - Documentos de usuario nao sao evidencia cientifica

Laudos, historicos, fotos e documentos enviados por clientes podem servir como
contexto autorizado, mas nao podem ser promovidos a consenso cientifico. Qualquer
uso futuro em RAG deve informar origem e nivel de confianca.

## Controles Confirmados Nesta Revisao

- Consentimento e finalidade sao criterios obrigatorios antes de tratamento
  sensivel.
- Segregacao por organizacao e tenant scope sao criterios de aceite.
- Quarentena e estado `processing_blocked` foram definidos como padrao seguro.
- Safe logs de arquivo foram detalhados.
- Retencao e exclusao foram vinculadas a politica de dados.
- Sem storage real, OCR, transcricao ou analise clinica automatica nesta etapa.
- Contratos unitarios cobrem aceite para intake seguro, quarentena/rejeicao,
  bloqueio de processamento clinico, tipos permitidos e safe log minimizado.

## Riscos Residuais

- Ainda falta contrato provider-free de download, exclusao e acesso
  cross-tenant com recurso persistido.
- Ainda nao ha ADR de provider de storage.
- Ainda nao ha malware scan, antivirus, DLP, EXIF stripping ou redacao de
  metadados implementados.
- Ainda nao ha validacao juridica/DPO de consentimento, retencao e
  subprocessadores.

## Criterios Antes de Implementar Storage Real

- ADR de storage e subprocessadores aprovada.
- Contratos provider-free de arquivo revisados.
- Testes de tenant isolation, consentimento, quarentena, safe logs, retencao e
  exclusao criados e passando.
- Runbook de exclusao e incidente aprovado.
- Politica de malware scan e quarentena tecnica definida.
- Revisao clinica confirmando que arquivo anexado nao gera diagnostico,
  prescricao ou conduta automatica.
