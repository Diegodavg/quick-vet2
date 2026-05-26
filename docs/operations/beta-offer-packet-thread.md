# Beta Offer Packet Thread

BETA_OFFER_PACKET_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Oferta comercial beta
Worker: Commercial Offer Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Criar um pacote provider-free para apresentar a oferta de beta fechado sem
tomar decisao comercial irreversivel. O pacote permite vender a conversa:
quem usa, o que inclui, trial, limites, responsabilidades e bloqueios. Preco
final, cobranca real e checkout continuam sob aprovacao do usuario.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Commercial Offer Builder | Criar `COMMERCIAL_BETA_OFFER_PACKET_V1`. |
| Billing Reviewer | Garantir `price_requires_user_approval` e sem Mercado Pago real. |
| Clinical Safety Reviewer | Garantir limites de diagnostico, prescricao e emergencia. |
| Security Reviewer | Bloquear dado financeiro, pessoal, clinico e segredos. |
| UI Builder | Exibir oferta em `/sales` sem formulario, checkout ou provider. |
| Tester | Cobrir pacote pronto, bloqueado, contagens e safe summary. |

## Contrato

Marcador: `COMMERCIAL_BETA_OFFER_PACKET_V1`.

O pacote fica `ready_for_manual_offer` somente quando beta fechado e go/no-go
manual estao prontos. Caso contrario fica `blocked_until_closed_beta_ready`.

Politica de preco: `price_requires_user_approval`.

## Oferta permitida

- Nome: Beta fechado assistido.
- Trial: 7 dias ou 30 mensagens, o que vencer primeiro.
- Respostas do assistente nao contam contra trial por padrao.
- Uso restrito a veterinario, atendente vinculado, equipe designada ou
  estudante supervisionado.
- Pagamento real e preco final dependem de aprovacao.

## Nao prometer

- preco final aprovado sem decisao do usuario;
- checkout ou assinatura Mercado Pago ativa;
- WhatsApp real liberado para qualquer cliente;
- uso direto pelo tutor final;
- diagnostico definitivo ou prescricao autonoma;
- RAG cientifico ou IA de producao sem gates aprovados;
- armazenamento de dados reais sem termos, privacidade, auditoria e tenant
  isolation.

## Dados proibidos

- preco final decidido sem aprovacao;
- link real de checkout, Pix, boleto, cartao ou dados de pagador;
- token, segredo, webhook, payload de provider ou chave de API;
- nome, telefone, email, CPF, CRMV, RA ou documento pessoal em tela publica;
- conversa clinica, arquivo, exame, imagem, audio, PDF, laudo, tutor, animal ou
  paciente real.

## Criterio de pronto

- Contrato exportado no snapshot comercial.
- UI `/sales` mostra `BETA_OFFER_UI_V1`.
- Testes unitarios cobrem pacote pronto e bloqueado.
- Checks de UI e sales runtime exigem marcadores.
- Build, export, navegador local e secret scan passam.
