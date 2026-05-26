# Pilot Handoff Packet Thread

PILOT_HANDOFF_PACKET_THREAD_V1

Data: 2026-05-25
Trilha: L3 - Pacote operacional do primeiro piloto
Worker: Pilot Handoff Builder
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Criar um pacote provider-free para preparar o primeiro uso assistido de um
cliente piloto. O pacote nao cadastra cliente real, nao cobra, nao chama
provider e nao armazena dado sensivel; ele define o handoff minimo entre
comercial, suporte, billing, privacidade, WhatsApp e seguranca clinica.

## Agentes designados

| Agente | Responsabilidade |
| --- | --- |
| Pilot Handoff Builder | Criar `COMMERCIAL_PILOT_HANDOFF_PACKET_V1`. |
| Commercial Agent | Separar venda beta manual de primeiro uso assistido. |
| Support Agent | Definir handoff suporte sem caso clinico real. |
| Billing Reviewer | Bloquear dados de pagamento e cobranca real. |
| Security Reviewer | Bloquear segredo, provider payload e dado sensivel. |
| Clinical Safety Reviewer | Manter paradas clinicas e uso somente por equipe designada. |
| Tester | Cobrir pacote pronto, bloqueado e safe summary. |

## Contrato

Marcador: `COMMERCIAL_PILOT_HANDOFF_PACKET_V1`.

O pacote fica `blocked_until_activation_ready` ate
`COMMERCIAL_PILOT_ACTIVATION_V1` liberar todas as etapas manuais. Quando a
ativacao estiver completa, ele pode ficar `ready_for_manual_handoff`.

Itens obrigatorios:

- handoff suporte;
- aceite manual;
- registro comercial;
- controle de canal;
- parada clinica;
- revisao de valor.

## Registros permitidos

Somente metadados operacionais minimizados:

- codigo interno do cliente piloto;
- organizacao e responsavel em sistema aprovado;
- perfil dos usuarios autorizados;
- aceite de termos, privacidade e aviso clinico;
- plano beta manual aprovado;
- canal escolhido e criterio de pausa;
- data do primeiro teste assistido;
- data de revisao comercial e clinica.

## Dados proibidos

- segredos ou tokens;
- dados de cartao, Pix, boleto ou pagador;
- conversa clinica bruta;
- documento, exame, audio, imagem ou laudo real;
- CRMV, RA, telefone, tutor, animal ou paciente em tela publica;
- payload de WhatsApp, Mercado Pago, OpenAI, storage, banco ou fila.

## Fora de escopo

- persistir cliente piloto real;
- enviar WhatsApp real;
- cobrar ou gerar link de pagamento;
- chamar OpenAI, RAG, embeddings ou vector DB;
- usar dado real ou credencial;
- autorizar producao clinica.

## Criterio de pronto

- Contrato exportado pelo modulo comercial.
- UI `/sales` exibe pacote de handoff com status e itens.
- Unit tests cobrem pronto, bloqueado e safe summary.
- Checks de UI e sales runtime exigem marcadores.
- Build, export, navegador local e secret scan passam.
