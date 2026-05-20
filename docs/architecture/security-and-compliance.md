# Seguranca, LGPD e Compliance

## Requisitos

- Consentimento explicito.
- Termos de uso e politica de privacidade.
- Controle de acesso por organizacao.
- Segregacao multi-tenant.
- Criptografia em transito.
- Criptografia em repouso para dados sensiveis quando aplicavel.
- Retencao e exclusao de arquivos.
- Logs de auditoria minimizados.
- Protecao contra vazamento em prompts, logs e RAG.
- Quarentena de arquivos clinicos antes de qualquer processamento.
- Acesso, download e exclusao de arquivos como contrato provider-free ate
  aprovacao de storage real.
- Bloqueio de OCR, transcricao e analise clinica automatica ate aprovacao
  especifica.

## Dados sensiveis

Incluem informacoes de tutores, profissionais, animais, exames, laudos, imagens, audios, historico e documentos institucionais.

## Politicas operacionais

- Minimizar coleta.
- Explicar finalidade.
- Separar dados por organizacao.
- Permitir exclusao conforme politica definida.
- Nao usar dados privados de uma organizacao para responder outra.
- Evitar conteudo clinico bruto em observabilidade.

## Marco Files/Upload Provider-Free

Este marco documenta regras e criterios de pronto para upload de arquivos sem
conectar storage real. O objetivo e reduzir risco antes de escolher S3,
Supabase Storage ou provider equivalente.

### Fora de escopo nesta etapa

- Storage real, bucket, URL assinada real, CDN, antivirus real ou malware scan
  real.
- Download real de bytes, preview real, streaming, path interno de storage ou
  exclusao em provider real.
- OCR de PDF ou imagem.
- Transcricao de audio.
- Analise clinica automatica de imagem, PDF, audio ou documento.
- Embeddings, chunks, RAG, prompt ou resposta clinica baseada no conteudo do
  arquivo.
- Dados reais de pacientes, tutores, exames, audios, imagens ou documentos.

### Controles obrigatorios

- Consentimento: o upload exige aceite de finalidade antes do tratamento
  sensivel. Sem consentimento confirmado, a decisao deve ser `blocked`.
- Segregacao: todo metadado de arquivo deve carregar `organization_id` e jamais
  ser consultado sem tenant scope.
- Quarentena: todo PDF, imagem, audio e documento clinico nasce em quarentena.
  A quarentena impede OCR, transcricao, download, preview publico, RAG e uso
  clinico automatico.
- Safe logs: logs podem conter somente ids, tipo normalizado, tamanho, status,
  reason_code e correlation_id. Conteudo clinico, nome livre de arquivo, caption,
  URL, payload bruto, prompt e resposta devem ser bloqueados.
- Minimizacao: metadados livres devem ser normalizados ou descartados. Quando
  necessario, registrar hash/fingerprint nao reversivel, nunca conteudo.
- Exclusao: apagar arquivo deve bloquear jobs pendentes, invalidar caches,
  remover referencias futuras de RAG e preservar apenas auditoria minima.
- Acesso/download: nesta etapa, uma solicitacao so retorna decisao
  provider-free. URL temporaria, path de storage, preview e byte stream sao
  contratos futuros e nunca devem aparecer em log, fixture, exemplo ou resposta.
- Cross-tenant: qualquer acesso, download ou exclusao com `organization_id`
  divergente deve falhar fechado antes de provider, fila, storage, RAG ou
  auditoria detalhada.
- Retencao: os prazos seguem `docs/architecture/data-retention-policy.md` e
  precisam ser configuraveis por organizacao antes de producao.
- Recuperacao: falha de provider futuro deve gerar estado recuperavel, sem
  expor arquivo e sem permitir resposta clinica insegura.

### Regras por tipo de arquivo

| Tipo | Aceite provider-free | Bloqueios |
| --- | --- | --- |
| PDF/documento clinico | tipo e tamanho declarados, tenant scope, consentimento, quarentena | OCR, parsing, resumo, RAG e citacao automatica |
| Imagem | tipo/tamanho declarados, tenant scope, consentimento, quarentena | diagnostico por imagem, preview publico, EXIF sensivel em logs |
| Audio | tipo/tamanho declarados, tenant scope, consentimento, quarentena | transcricao, biometria de voz, resumo clinico automatico |
| Documento institucional | finalidade de validacao, tenant scope, consentimento, quarentena | reuso como evidencia clinica sem classificacao e aprovacao |

### Bloqueadores antes de storage real

- ADR de provider de storage e subprocessadores.
- Politica de malware scan e quarentena tecnica.
- Contratos de exclusao e retencao testados.
- Contratos de acesso/download/exclusao provider-free testados antes de URL
  temporaria, storage real, preview ou delecao em provider.
- Testes de tenant isolation para metadados, storage, filas e auditoria.
- Revisao de LGPD, termos, privacidade e consentimento.
- Revisao clinica confirmando que arquivo anexado nao vira diagnostico,
  prescricao ou conduta automatica.
