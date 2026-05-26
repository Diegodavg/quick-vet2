# Closed Beta Release Packet

CLOSED_BETA_RELEASE_PACKET_V1

Data: 2026-05-25

Status: beta fechado vendavel com processo manual; venda publica self-service e
producao clinica continuam bloqueadas.

## Decisao

O QuickVet Pro pode ser apresentado e vendido como piloto assistido para
clinicas, hospitais, pet shops, veterinarios, estudantes supervisionados e
equipes designadas, desde que o cliente aceite os limites do beta.

Nao vender como:

- assinatura publica automatica;
- atendimento direto ao tutor;
- diagnostico definitivo;
- prescricao autonoma;
- producao clinica ampla;
- RAG cientifico live ja validado;
- Mercado Pago recorrente ativo.

## Liberado para beta fechado

- Landing e app web de demonstracao.
- Simulador WhatsApp + IA com cenarios sinteticos.
- Oferta beta assistida com trial de 7 dias ou 30 mensagens.
- Pagamento manual aprovado fora do app, sem checkout real.
- Qualificacao manual de cliente piloto.
- Handoff de suporte.
- Controle diario do piloto por `COMMERCIAL_PILOT_DAILY_OPS_PACKET_V1`.
- Pausa operacional por `PAUSE_PILOT_FIRST`.
- Runbooks de numero WhatsApp, suporte, incidente e rotacao de credenciais.

## Bloqueado para venda publica

- Auth real e sessoes server-side.
- Banco persistente por organizacao.
- Mercado Pago recorrente e webhook assinado.
- Trial/consumo persistidos.
- Auditoria append-only real.
- Storage clinico privado.
- RAG cientifico com fontes indexadas, citadas e aprovadas.
- Aprovacao juridica, LGPD e clinica.
- Rotacao de credenciais expostas antes de trafego real.

## Mensagem comercial segura

"O QuickVet Pro e um assistente de apoio ao primeiro atendimento para
veterinarios e equipes designadas. Nesta etapa, o piloto e acompanhado, usa
limites clinicos claros e nao substitui consulta presencial, diagnostico
profissional ou prescricao veterinaria."

## Condicoes para primeiro cliente

- cliente qualificado;
- responsavel identificado;
- perfis de usuario mapeados;
- termos, privacidade e aviso clinico aceitos;
- canal WhatsApp ativo ou simulador aceito;
- suporte responsavel definido;
- primeiro teste assistido agendado;
- criterio de pausa informado;
- nenhum incidente aberto;
- nenhum segredo exposto pendente de rotacao para trafego real.

## Go/no-go

- `OK_FOR_CLOSED_BETA`: venda manual e piloto assistido.
- `MUST_BE_MANUAL`: cadastro, pagamento, ativacao e suporte.
- `ASK_BEFORE_COST`: qualquer cobranca, provider pago ou envio real.
- `ASK_BEFORE_PRODUCTION`: trafego real, dados reais ou exposicao publica nova.
- `BLOCKER_PUBLIC_SALE`: assinatura self-service.
- `BLOCKED_UNTIL_APPROVAL`: juridico, LGPD, responsavel clinico e decisoes
  comerciais irreversiveis.

## Evidencia segura

Registrar somente metadados operacionais minimizados: status, owner, etapa,
data, codigo interno do cliente piloto e decisao.

Nao registrar telefone bruto, texto clinico bruto, documentos, midias, tokens,
headers, payloads de provider, dados de pagamento ou identificadores completos.
