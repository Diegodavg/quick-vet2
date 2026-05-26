# Beta Close Packet Thread

BETA_CLOSE_PACKET_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Fechamento comercial beta
Worker: Commercial Close Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Criar um pacote provider-free para transformar qualificacao e oferta em uma
decisao manual de fechamento do beta. O pacote responde: "posso fechar este
piloto agora?" sem cobrar, sem criar checkout, sem ativar cliente real e sem
liberar uso clinico automaticamente.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Commercial Close Builder | Criar `COMMERCIAL_BETA_CLOSE_PACKET_V1`. |
| Billing Reviewer | Bloquear pagamento real, preco final e checkout sem aprovacao. |
| Clinical Safety Reviewer | Bloquear tutor direto, diagnostico definitivo e prescricao autonoma. |
| Security Reviewer | Bloquear PII, dados clinicos, dados financeiros e segredos. |
| UI Builder | Exibir fechamento em `/sales` sem formulario ou provider. |
| Tester | Cobrir pacote pronto, bloqueado, contagens e safe summary. |

## Contrato

Marcador: `COMMERCIAL_BETA_CLOSE_PACKET_V1`.

O pacote fica `ready_for_manual_close` somente quando qualificacao e oferta
estao prontas. Caso contrario fica
`blocked_until_offer_and_qualification_ready`.

## Passos de fechamento

- qualificacao confirmada;
- oferta apresentada;
- escopo aceito;
- aceite manual confirmado;
- caminho de pagamento confirmado;
- ativacao agendada.

## Condicoes de parada

- preco ou cobranca real nao aprovados pelo usuario;
- cliente quer checkout ou Mercado Pago ativo agora;
- cliente quer uso direto pelo tutor final;
- cliente exige diagnostico definitivo ou prescricao autonoma;
- cliente quer usar dados reais antes de termos, privacidade, auditoria e
  tenant isolation;
- Meta, WhatsApp, provider, billing, IA, RAG ou conta externa estao bloqueados;
- aparece risco juridico, clinico, LGPD ou financeiro sem aprovacao.

## Dados proibidos

- preco final, dados de pagamento, checkout, Pix, boleto, cartao ou pagador;
- nome, telefone, email, CPF, CRMV, RA, documento pessoal ou dado de tutor;
- conversa clinica, exame, imagem, audio, PDF, laudo, animal, paciente ou
  arquivo real;
- token, segredo, payload de provider, webhook, callback ou chave de API;
- confirmacao de producao clinica real antes de aprovacao juridica e clinica.

## Criterio de pronto

- Contrato exportado no snapshot comercial.
- UI `/sales` mostra `BETA_CLOSE_UI_V1`.
- Testes unitarios cobrem pacote pronto e bloqueado.
- Checks de UI e sales runtime exigem marcadores.
- Build, export, navegador local e secret scan passam.
