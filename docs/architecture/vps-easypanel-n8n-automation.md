# VPS Hostinger + EasyPanel + n8n Automation

Status: decisao inicial aprovada para camada de automacoes; ponte MVP n8n ->
QuickVet Pro criada e testada em 2026-05-27.

## Decisao

Usar o VPS da Hostinger com EasyPanel para hospedar automacoes operacionais em
n8n. O app publico, landing, checkout redirect e endpoints criticos continuam
em ambiente controlado do QuickVet Pro, enquanto o n8n atua como orquestrador de
processos.

## Papel de cada camada

| Camada | Responsabilidade |
| --- | --- |
| Netlify / app QuickVet Pro | site, rotas seguras, WhatsApp webhook, checkout redirect, regras de trial e bloqueio |
| Mercado Pago | cobranca recorrente, checkout e eventos de pagamento |
| Hostinger VPS + EasyPanel | hospedar automacoes Docker com n8n e servicos auxiliares |
| n8n | fluxos de operacao, notificacoes, conciliacao e tarefas administrativas |

## Fluxos bons para n8n

- receber evento aprovado do Mercado Pago e chamar endpoint seguro do app:
  `POST https://quick-vet-2.netlify.app/api/automation/paid-contact`;
- avisar admin quando houver pagamento aprovado, recusado ou pendente;
- monitorar saude do WhatsApp oficial;
- disparar checklist de onboarding;
- rodar rotinas de conciliacao de assinaturas;
- preparar ingestao assistida de documentos para RAG cientifico;
- gerar relatorios operacionais sem texto clinico bruto;
- criar tarefas internas de suporte.

## O que nao deve ficar solto no n8n

- regra clinica principal;
- prompt final de resposta ao WhatsApp sem guardrails do app;
- decisao de liberar/bloquear assinante sem validação server-side;
- segredos expostos em nodes;
- payload bruto de WhatsApp, exames, imagens, audio ou documentos;
- dados de pagamento completos;
- prescricao, diagnostico definitivo ou recomendacao clinica autonoma.

## Stack sugerida no VPS

- EasyPanel como painel Docker;
- n8n com banco PostgreSQL proprio;
- Redis opcional para filas futuras;
- dominio dedicado, por exemplo `automation.quickvet.app.br`;
- TLS ativo pelo proxy do EasyPanel;
- variaveis de ambiente guardadas no EasyPanel;
- backup automatico do volume e do PostgreSQL do n8n.

## Seguranca minima

- n8n com login forte e 2FA quando disponivel;
- editor do n8n sem acesso publico amplo;
- webhooks com segredo em URL ou header;
- limitar payloads a ids, status e referencias seguras;
- app valida assinatura/evento antes de liberar WhatsApp;
- logs do n8n sem caso clinico bruto;
- rotacao de credenciais antes de venda ampla.

## Ordem de implantacao

1. Criar stack n8n no EasyPanel.
2. Configurar dominio e TLS.
3. Configurar variaveis seguras: Mercado Pago, Netlify/app callback e chave de webhook interna.
4. Criar workflow `mercado_pago_payment_approved_to_quickvet`.
5. Criar workflow `whatsapp_health_monitor`.
6. Criar workflow `customer_onboarding_checklist`.
7. Testar com evento sandbox/controlado.
8. So depois ligar webhook de producao do Mercado Pago.

## Criterio de pronto

- n8n acessivel com login;
- workflows exportados em JSON e documentados;
- nenhum segredo versionado;
- nenhum payload clinico bruto persistido;
- evento aprovado do Mercado Pago chega ao app;
- app decide liberacao, nao o n8n sozinho;
- falha de n8n nao derruba WhatsApp nem landing.

## Payload app para liberar pagante

O workflow n8n deve chamar:

`POST https://quick-vet-2.netlify.app/api/automation/paid-contact`

Headers:

- `Content-Type: application/json`;
- `x-quickvet-automation-secret: <QUICKVET_AUTOMATION_SECRET>`.

Body minimo:

```json
{
  "contactPhone": "5544999091148",
  "plan": "pro",
  "providerSubscriptionId": "preapproval-id-do-mercado-pago",
  "activatedAt": "2026-05-27T12:00:00.000Z"
}
```

Resposta esperada:

```json
{
  "ok": true,
  "status": "paid_contact_activated",
  "rawContactLogged": false
}
```

O app grava apenas hash do contato e hash da assinatura, nunca telefone bruto ou
payload completo do Mercado Pago.

## Workflow MVP publicado

Workflow criado no n8n:

- nome: `QuickVet Pro - Mercado Pago libera WhatsApp`;
- id interno n8n: `I28I5SHlSbnMDBEu`;
- status: publicado/ativo;
- webhook de producao:
  `https://assistencia-vet-n8n-vet.exusjw.easypanel.host/webhook/quickvet-mercado-pago-approved`.

Sequencia atual:

1. `Webhook Mercado Pago QuickVet` recebe `POST` do Mercado Pago.
2. `Normalizar evento Mercado Pago` extrai telefone, plano, id de assinatura e
   data de ativacao.
3. `Liberar WhatsApp pago no QuickVet` chama o endpoint seguro do app com
   header interno.
4. `Responder Mercado Pago 200` confirma recebimento para evitar retry
   desnecessario.

Smoke test executado:

- evento simulado com `metadata.contactPhone` e `metadata.plan`;
- n8n retornou HTTP 200;
- execucao n8n `19` terminou com status `success`;
- app QuickVet ativou o contato como `paid_contact`;
- resposta do app confirmou `rawContactLogged: false`.

## Limitacao comercial importante

O workflow depende de o evento do Mercado Pago trazer um telefone WhatsApp
associavel ao assinante, preferencialmente em `metadata.contactPhone`,
`metadata.whatsapp`, `metadata.phone` ou `external_reference` contendo apenas
telefone normalizado.

Enquanto o checkout publico for apenas o redirect generico para um
`preapproval_plan`, o Mercado Pago pode nao enviar esse telefone no evento. Para
venda automatica completa, o app precisa coletar o WhatsApp do comprador antes
do checkout e criar uma assinatura/preapproval com referencia segura ao contato,
ou registrar essa associacao em uma base propria antes de redirecionar.
