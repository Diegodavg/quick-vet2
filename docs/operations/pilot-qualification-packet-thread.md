# Pilot Qualification Packet Thread

PILOT_QUALIFICATION_PACKET_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Qualificacao comercial do piloto
Worker: Commercial Qualification Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Criar um pacote provider-free para qualificar clientes do beta fechado antes de
convite, pagamento manual ou primeiro uso assistido. O pacote ajuda a vender
rapido sem abrir formulario real, sem capturar lead no app e sem armazenar dado
pessoal ou clinico na tela publica.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Commercial Qualification Builder | Criar `COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1`. |
| Commercial Agent | Definir cliente ideal, perguntas e recusas. |
| Clinical Safety Reviewer | Bloquear tutor direto, diagnostico definitivo e prescricao autonoma. |
| Security Reviewer | Bloquear PII, dados clinicos, dados financeiros e segredos. |
| UI Builder | Exibir qualificacao em `/sales` sem formulario real. |
| Tester | Cobrir status, contagens, safe summary e marcadores. |

## Contrato

Marcador: `COMMERCIAL_PILOT_QUALIFICATION_PACKET_V1`.

O pacote fica `ready_for_manual_qualification` somente quando beta fechado e
go/no-go manual estao prontos. Caso contrario fica
`blocked_until_closed_beta_ready`.

## Cliente ideal

- medico veterinario com CRMV valido ou responsavel tecnico identificado;
- clinica ou hospital veterinario com equipe designada;
- pet shop com atendente vinculado e encaminhamento veterinario definido;
- estudante de medicina veterinaria com uso educacional supervisionado.

## Perguntas obrigatorias

- perfil da organizacao;
- responsavel clinico;
- equipe autorizada;
- uso pretendido;
- canal de teste;
- trial e pagamento;
- limites clinicos aceitos;
- revisao do piloto.

## Recusar ou pausar

- tutor final quer falar direto com a IA;
- cliente exige diagnostico definitivo ou prescricao autonoma;
- cliente nao aceita atendimento presencial imediato em sinais graves;
- cliente quer self-service antes de auth, banco, billing e auditoria;
- cliente quer usar dados reais sem termos, privacidade e aviso clinico;
- cliente solicita contornar Meta, Mercado Pago, LGPD ou revisao clinica.

## Dados proibidos

- nome, telefone, email, CRMV, RA, CPF ou documento pessoal em tela publica;
- dados de tutor, animal, paciente, exame, audio, imagem, PDF ou laudo real;
- comprovante Pix, boleto, cartao, pagador ou dado financeiro bruto;
- token, segredo, callback, payload de provider ou chave de API;
- texto clinico bruto ou conversa real de WhatsApp.

## Criterio de pronto

- Contrato exportado no snapshot comercial.
- UI `/sales` mostra `PILOT_QUALIFICATION_UI_V1`.
- Testes unitarios cobrem pacote pronto e bloqueado.
- Checks de UI e sales runtime exigem marcadores.
- Build, export, navegador local e secret scan passam.
