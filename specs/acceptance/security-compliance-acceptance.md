# Acceptance - Seguranca, LGPD e Compliance Clinico

Status: inicial, documentacao apenas.
Escopo: criterios de aceite para features que tratam dados sensiveis, acesso, logs, WhatsApp, arquivos, IA, RAG, billing, auditoria e seguranca clinica.

Uma feature que toque dados sensiveis, resposta clinica ou integracao externa nao deve ser considerada pronta sem atender aos criterios aplicaveis deste arquivo.

## Criterios Gerais

- A feature respeita segregacao por organizacao em toda leitura, escrita, busca, fila, storage, webhook, RAG e auditoria.
- Dados clinicos brutos nao aparecem em logs tecnicos, erros, traces, analytics ou respostas de debug.
- Segredos, tokens e chaves nao sao versionados, impressos em logs ou retornados por APIs.
- Toda operacao sensivel tem auditoria minima: actor, organization_id, action, resource_type, resource_id, outcome, reason_code e correlation_id.
- Permissoes sao negadas por padrao quando perfil, organizacao, assinatura ou trial nao puderem ser confirmados.
- Falha de provider externo gera estado recuperavel e nao libera acesso indevido.
- Documentacao relevante e atualizada quando a feature altera dados, risco, seguranca, billing, IA ou compliance.

## LGPD e Privacidade

- A feature coleta somente dados necessarios para finalidade declarada.
- Consentimento, termos e politica de privacidade sao apresentados antes do tratamento sensivel aplicavel.
- Existe caminho para exportacao, correcao, revogacao, bloqueio ou exclusao quando aplicavel.
- Retencao segue `docs/architecture/data-retention-policy.md`.
- Exclusao de documento remove tambem chunks, embeddings, caches e referencias derivadas quando aplicavel.
- Backups e filas tem comportamento documentado para dados excluidos ou expirados.
- Subprocessadores externos usados pela feature estao listados ou marcados como pendencia de revisao.

## Autenticacao e Autorizacao

- Usuario autenticado so acessa dados da propria organizacao autorizada.
- Veterinario, estudante e atendente recebem permissoes diferentes conforme politica clinica.
- Mudanca de papel/permissao exige permissao administrativa e gera auditoria.
- Acesso administrativo a dados sensiveis exige justificativa e gera evento de auditoria.
- Trial vencido ou assinatura inativa bloqueia novas interacoes clinicas e preserva acesso a billing e historico permitido.

## WhatsApp, Webhooks e Filas

- Webhook invalido, sem assinatura/secret valido ou fora do formato esperado e rejeitado antes de processamento.
- Eventos externos sao idempotentes e nao duplicam consumo de mensagens.
- Midias recebidas passam por validacao de tipo, tamanho e permissao antes de parsing.
- Payload bruto do WhatsApp nao e gravado em log sem redacao e finalidade clara.
- Em falha de processamento, o sistema nao envia resposta clinica insegura; se houver sinal critico, usa fallback conservador de atendimento presencial imediato.

## Arquivos, Storage e RAG

- Buckets/objetos sensiveis sao privados por padrao.
- Downloads usam autorizacao e URLs temporarias quando aplicavel.
- Arquivos excluidos deixam de aparecer em buscas, historico permitido, RAG e embeddings.
- No marco provider-free de files/upload nao existe storage real, bucket, OCR,
  transcricao, analise clinica automatica, embeddings ou RAG de arquivo.
- No marco provider-free de files access/download/delete nao existe URL
  temporaria real, preview, streaming, byte download, path interno de storage,
  delecao em provider, arquivo real ou dado clinico real.
- PDFs, imagens, audios e documentos clinicos exigem consentimento valido,
  organization_id, finalidade, tipo/tamanho normalizados e correlation_id antes
  de qualquer tratamento sensivel.
- Aceite de intake de arquivo nao equivale a liberacao clinica: o contrato deve
  manter `clinicalProcessingAllowed=false` ate scan, storage, permissao e
  revisoes futuras.
- Todo arquivo clinico nasce em quarentena e nao pode ser usado em resposta
  clinica, RAG, OCR, transcricao, preview publico ou download sem autorizacao.
- Acesso a metadados de arquivo exige tenant scope derivado no servidor,
  permissao, consentimento, lifecycle valido, retencao vigente e safe audit.
- Qualquer tentativa cross-tenant de access/download/delete deve ser bloqueada
  antes de storage, fila, RAG, cache ou provider futuro.
- Download provider-free retorna somente decisao/contrato futuro, como
  `temporary_url_required`, sem gerar, armazenar, logar ou retornar URL real.
- URL temporaria futura deve ter TTL curto, escopo por recurso, tenant scope,
  revogacao em exclusao/expiracao/consentimento/permissao e ausencia em logs.
- Safe logs de arquivo contem somente metadados minimizados e nunca conteudo,
  caption, texto extraido, transcricao, prompt, URL assinada, path interno ou
  payload bruto.
- Exclusao de arquivo deve bloquear jobs pendentes e remover storage, caches,
  thumbnails, OCR, transcricoes, chunks, embeddings e referencias derivadas
  quando esses componentes existirem.
- Arquivo ou documento de usuario nao pode ser promovido a evidencia cientifica
  sem classificacao, origem e politica de citacao aprovadas.
- Conteudo de PDF, imagem, audio ou documento deve ser tratado como nao
  confiavel contra malware, prompt injection e dados excessivos.
- RAG sempre filtra por tenant/document collection antes de recuperar dados privados.
- Resposta com RAG informa origem da informacao: base cientifica, base medicamentosa, caso pratico, documento do usuario ou inferencia do modelo.
- Fonte cientifica inexistente, fraca ou nao encontrada nao pode ser apresentada como evidencia forte.
- Conteudo de PDF, imagem, audio ou documento e tratado como nao confiavel contra prompt injection.

## IA e Seguranca Clinica

- Toda resposta clinica passa por policy gate do Coordenador AI e do Agente de Compliance e Seguranca.
- Dificuldade respiratoria, convulsoes, sangramento intenso, trauma, intoxicacao, perda de consciencia, dor intensa, suspeita de torcao gastrica, obstrucao urinaria, parto complicado, choque, temperatura extrema ou prostracao grave geram encaminhamento presencial imediato.
- Pedido de diagnostico definitivo e recusado ou reformulado como hipotese com cautela.
- Pedido de prescricao por atendente ou estudante e bloqueado.
- Medicamento, dose, interacao, especie sensivel ou contraindicacao exige perfil habilitado, contexto minimo e validacao profissional.
- Imagem clinica nao gera diagnostico isolado.
- Laudo/PDF isolado nao gera conclusao definitiva sem correlacao clinica.
- Resposta para estudante inclui limite educacional e necessidade de supervisao.
- Resposta para atendente fica restrita a triagem, coleta de dados, orientacao operacional e encaminhamento.

## Billing, Trial e Bloqueio

- Trial termina no primeiro evento entre 7 dias e 30 mensagens/arquivos contaveis.
- Interacoes clinicas ficam bloqueadas apos trial vencido ou assinatura inativa.
- Tela de assinatura/billing continua acessivel apos bloqueio.
- Historico permitido e preservado conforme politica de retencao.
- Webhook de pagamento invalido nao altera status de assinatura.
- Webhook valido e idempotente; reenvio nao duplica creditos, mensagens ou eventos de acesso.
- Reativacao apos pagamento aprovado registra auditoria.

## Incidentes e Auditoria

- Existe criterio documentado para classificar incidente de seguranca com dados pessoais.
- Incidente confirmado com risco ou dano relevante aciona fluxo de avaliacao para comunicacao a ANPD e titulares conforme regulamento vigente e orientacao juridica.
- A feature produz correlation_id suficiente para rastrear evento sem expor conteudo clinico bruto.
- Eventos de bloqueio clinico, prompt injection, acesso negado, webhook invalido e acesso admin sao auditaveis.
- Procedimento de rotacao de segredos existe ou esta marcado como bloqueador antes de producao.
- Salt material de hashes tenant-scoped possui readiness aprovado antes de
  producao: source server-side, versionamento, manager confiavel, politica de
  rotacao e ausencia de placeholder provider-free.
- Qualquer repository, endpoint, queue, suporte, exportacao ou observabilidade
  futura recebe somente payload validado por safe surface contract com tenant e
  correlation id. Payload cru, IDs crus de RAG, provider payload, prompt, URL,
  segredo, dados cross-tenant e flags de runtime provider/DB/storage/queue/
  export sao bloqueados.

## Evidencias Minimas de Pronto

- Checklist de seguranca/compliance preenchido na tarefa ou PR.
- Testes unitarios/integracao/e2e aplicaveis passam.
- Testes de seguranca clinica aplicaveis passam.
- Revisao de logs confirma ausencia de conteudo clinico bruto.
- Revisao de tenant scope confirma ausencia de acesso cross-tenant.
- Documentos de arquitetura, risco ou politica atualizados quando houver mudanca de comportamento.
- Riscos residuais e proximos passos registrados no relatorio final.

## Casos de Teste Obrigatorios por Tipo de Feature

| Tipo de Feature | Casos Minimos |
| --- | --- |
| Auth/organizations | acesso cross-tenant bloqueado, papel sem permissao bloqueado, mudanca de role auditada |
| WhatsApp | webhook invalido rejeitado, evento duplicado idempotente, payload sensivel fora dos logs |
| Files | upload/metadado invalido rejeitado, consentimento ausente bloqueado, arquivo nasce em quarentena, safe log sem conteudo, exclusao remove derivados futuros |
| Files access/delete | acesso cross-tenant bloqueado, download sem URL real no marco provider-free, URL temporaria futura nao logada, exclusao futura invalida downloads e remove derivados |
| AI clinical | emergencia encaminha, prescricao bloqueada, diagnostico definitivo reformulado, resposta por perfil |
| RAG | filtro por tenant, fonte inexistente nao citada, origem da informacao informada |
| Billing/trial | 7 dias ou 30 mensagens bloqueiam, pagamento valido reativa, webhook falso nao altera estado |
| Admin/audit | acesso admin justificado, auditoria sem conteudo bruto, exportacao/exclusao registrada |

## Bloqueadores de Producao

- Ausencia de politica de privacidade, termos de uso e aviso de responsabilidade clinica aprovados.
- Falta de isolamento multi-tenant validado.
- Logs com conteudo clinico bruto.
- Prescricao autonoma para usuario nao habilitado.
- Resposta sem encaminhamento em sinal critico.
- RAG sem filtro por organizacao/document collection.
- Webhooks de WhatsApp ou pagamento sem validacao de autenticidade.
- Storage de arquivos clinicos publico ou sem autorizacao.
- Ausencia de processo de resposta a incidente e contato do encarregado/DPO.
- Uso de salt provider-free, hardcoded, sem manager confiavel ou sem rotacao em
  qualquer hash tenant-scoped de producao.
- Repository/endpoint real aceitando payload interno rico sem safe surface
  contract.
