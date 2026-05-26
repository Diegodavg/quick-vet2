# Pilot Demo Script Thread

PILOT_DEMO_SCRIPT_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Demo comercial segura
Worker: Safe Demo Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Criar um roteiro provider-free para demonstrar valor comercial sem usar dados
reais, sem chamar IA, sem WhatsApp real, sem RAG real e sem cobrar cliente. O
roteiro ajuda venda do beta fechado enquanto preserva limites clinicos,
financeiros e LGPD.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Safe Demo Builder | Criar `COMMERCIAL_PILOT_DEMO_SCRIPT_V1`. |
| Commercial Agent | Garantir fala vendavel sem promessa de producao. |
| Clinical Safety Reviewer | Cobrir emergencia, diagnostico e medicamento. |
| Security Reviewer | Bloquear dados reais, arquivos, telefone e provider payload. |
| Tester | Cobrir demo liberada, bloqueada e safe summary. |
| Docs Writer | Registrar ADR, aceite, UI e trilha operacional. |

## Contrato

Marcador: `COMMERCIAL_PILOT_DEMO_SCRIPT_V1`.

O roteiro so fica `ready_for_safe_demo` quando a venda beta fechada e o
go/no-go de beta estiverem prontos. Caso contrario, fica
`blocked_until_closed_beta_ready`.

## Cenarios de demo

- triagem de recepcao;
- sinal de emergencia;
- limite de diagnostico;
- limite medicamentoso;
- evidencia cientifica;
- bloqueio por assinatura.

Todos os cenarios sao sinteticos. Nao devem incluir tutor, animal, telefone,
CRMV, RA, exame, imagem, audio, laudo, conversa clinica real, dados de
pagamento, segredo ou payload de provider.

## Fala comercial permitida

- O produto apoia veterinarios e equipe designada no primeiro atendimento.
- Tutor final nao fala direto com a IA na oferta inicial.
- A demo usa cenarios sinteticos.
- Casos graves exigem atendimento presencial imediato.
- Diagnostico definitivo, prescricao autonoma, checkout real e producao
  clinica continuam bloqueados ate aprovacao.

## Promessas proibidas

- prometer diagnostico definitivo;
- prometer prescricao autonoma;
- substitui consulta presencial;
- WhatsApp oficial em producao sem verificacao;
- Mercado Pago recorrente ativo;
- RAG cientifico live sem indexacao aprovada;
- uso direto pelo tutor final.

## Fora de escopo

- executar IA real;
- chamar OpenAI, RAG, embeddings, vector DB ou PubMed;
- enviar WhatsApp real;
- criar checkout, link de pagamento, Pix, boleto ou assinatura;
- usar dado real;
- registrar cliente piloto real;
- autorizar producao clinica.

## Criterio de pronto

- Contrato exportado pelo modulo comercial.
- UI `/sales` exibe roteiro e promessas proibidas.
- Unit tests cobrem demo liberada, bloqueada e safe summary.
- Checks de UI e sales runtime exigem marcadores.
- Build, export, navegador local e secret scan passam.
