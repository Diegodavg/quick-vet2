# Paid Pilot Readiness Thread

COMMERCIAL_PAID_PILOT_READINESS_PACKET_V1

Data: 2026-05-25

Status: contrato provider-free, sem cobranca, sem checkout, sem chamada externa e sem
dado real.

## Objetivo

Separar venda manual de piloto pago do primeiro uso real pelo WhatsApp. O pacote
permite enxergar se o produto pode seguir para oferta assistida ou se ainda deve
ficar apenas em demo sintetica e conversa comercial.

## Trilhas e agentes

| Trilha | Agente | Responsabilidade |
| --- | --- | --- |
| P1 - Oferta paga assistida | commercial-agent | Confirmar escopo, preco aprovado pelo usuario e limites da oferta. |
| P2 - Billing manual | billing-specialist | Manter pagamento fora do app ate Mercado Pago ser aprovado. |
| P3 - WhatsApp oficial | whatsapp-specialist | Exigir numero ativo, webhook testavel e allow-list antes do primeiro uso. |
| P4 - Consentimento e LGPD | privacy-reviewer | Exigir termos, privacidade, aviso clinico e consentimento antes de uso real. |
| P5 - Seguranca operacional | security-reviewer | Bloquear tokens, telefone bruto, payload e segredos em logs ou UI. |
| P6 - Seguranca clinica | clinical-safety-reviewer | Bloquear tutor direto, diagnostico definitivo e prescricao autonoma. |
| P7 - Suporte | support-lead | Acompanhar primeiro uso e pausar em incidente. |

## Gates obrigatorios

1. Numero WhatsApp ativo e testavel por `wa.me`.
2. Consentimento completo com versoes documentais.
3. Caminho de pagamento manual aprovado fora do app.
4. Preco ou custo aprovado explicitamente pelo usuario.
5. Suporte responsavel definido.
6. Credenciais rotacionadas antes de qualquer uso real.
7. Aprovacao clinica/juridica para uso real pago.
8. Go/no-go do primeiro cliente liberado.
9. Nenhum incidente aberto.

## O que o pacote permite

- preparar conversa comercial manual;
- ofertar piloto pago assistido somente quando preco e caminho manual forem
  aprovados;
- agendar primeiro uso assistido somente quando todos os gates estiverem verdes;
- registrar apenas metadados minimizados de aceite, canal, billing e suporte.

## O que continua bloqueado

- checkout Mercado Pago dentro do app;
- cobranca recorrente automatica;
- envio WhatsApp real fora da allow-list;
- tutor final falando direto com a IA;
- diagnostico definitivo;
- prescricao autonoma;
- RAG cientifico live como fonte de resposta clinica;
- venda publica self-service.

## Evidencia permitida

Pode registrar:

- estado dos gates;
- responsavel interno;
- status de aceite;
- status do canal;
- status de pagamento manual sem dados financeiros;
- data do primeiro uso assistido.

Nao registrar:

- telefone bruto;
- token, app secret, webhook header, callback secreto ou payload;
- nome, email, CPF, CRMV, RA ou documento pessoal em tela publica;
- conversa clinica, exame, imagem, audio, PDF, laudo, tutor ou animal real;
- Pix, boleto, cartao, checkout, comprovante ou pagador.

## Criterio de pronto

O primeiro piloto pago assistido so pode iniciar quando o pacote retornar
`ready_for_assisted_paid_pilot`. Qualquer outro estado permite apenas demo
sintetica, preparacao comercial e correcao dos gates pendentes.
