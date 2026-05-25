# RAG Source Approval Packet Runbook

SCIENTIFIC_RAG_SOURCE_APPROVAL_PACKET_V1

Data: 2026-05-25

Status: contrato provider-free para decidir uso de uma fonte cientifica antes
de qualquer ingestao real.

## Objetivo

Separar fonte descoberta, metadado citavel, texto completo, embedding e RAG em
producao. Uma revista aprovada nao aprova automaticamente todos os artigos, e
um artigo aprovado como metadado nao autoriza texto completo, embedding ou uso
clinico em cliente real.

## Estados

- `ready_for_metadata_only`: fonte pode orientar descoberta ou catalogacao, sem
  citacao clinica final.
- `ready_for_citation_only`: fonte pode ser citada com metadados, locator e
  forca de evidencia, mas ainda sem texto completo ou embedding.
- `blocked_until_source_review`: falta whitelist, citacao, revisao, licenca ou
  seguranca clinica.
- `blocked_until_license_or_budget_approval`: ha pedido de texto completo,
  embedding, vector DB, storage, provider ou custo.

## Checks obrigatorios

- familia de fonte na whitelist;
- metadados de citacao completos;
- revisao manual de escopo veterinario;
- licenca revisada;
- gate de embedding e custo;
- ausencia de texto completo bruto;
- fronteira provider-free sem rede, PubMed, OpenAI, storage, banco ou WhatsApp.

## Permitido agora

- usar metadados aprovados;
- usar citacao metadata-only quando o registro estiver aprovado;
- exibir familia de fonte e forca de evidencia;
- encaminhar pacote para Coordenador AI e Compliance antes de qualquer resposta.

## Bloqueado

- texto completo restrito;
- PDF copiado sem licenca;
- embeddings sem ASK_BEFORE_COST;
- vector DB ou storage real sem ASK_BEFORE_PRODUCTION;
- RAG live em cliente real;
- documento do usuario promovido como ciencia;
- diagnostico definitivo ou prescricao autonoma baseada na fonte.

## Dados proibidos

Nao registrar texto completo restrito, PDF copiado, token, segredo, payload
provider, conversa clinica real, dados de tutor, animal, exame, laudo, audio,
imagem, prompt, resposta de IA ou citacao inventada.
