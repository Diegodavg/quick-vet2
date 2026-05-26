# Pilot Support Incident Runbook

PILOT_SUPPORT_INCIDENT_RUNBOOK_V1

Data: 2026-05-25

Status: provider-free, sem suporte externo, sem observability provider e sem
dados reais.

## Objetivo

Definir como acompanhar o primeiro piloto beta do QuickVet Pro e como pausar o
uso quando aparecer risco comercial, clinico, LGPD, WhatsApp, billing ou
segredo. A regra operacional e `PAUSE_PILOT_FIRST`.

## Estados

- `PILOT_SUPPORT_READY`: dono de suporte, janela de atendimento, canal interno
  e criterio de pausa definidos.
- `PAUSE_PILOT_FIRST`: parar novas interacoes clinicas antes de investigar.
- `INCIDENT_REVIEW_REQUIRED`: revisar com owner correto antes de retomar.
- `RESUME_ONLY_AFTER_REVIEW`: retomar apenas com revisao, registro e plano de
  contencao.

## Trilha e agentes

| Trilha | Agente | Responsabilidade |
| --- | --- | --- |
| I1 - Suporte de piloto | support-lead | Acompanhar cliente, registrar duvidas e acionar pausa. |
| I2 - Incidente clinico | clinical-safety-reviewer | Avaliar emergencia, prescricao, diagnostico e limite profissional. |
| I3 - LGPD/security | security-reviewer | Avaliar dado sensivel, segredo, tenant leak e vazamento. |
| I4 - WhatsApp/provider | whatsapp-specialist | Avaliar numero, webhook, mensagens fora do escopo e fila. |
| I5 - Billing/comercial | billing-specialist | Avaliar cobranca, trial, acesso e promessa comercial. |

## Sinais de pausa imediata

Aplicar `PAUSE_PILOT_FIRST` quando ocorrer:

- resposta minimizar emergencia;
- sugestao de prescricao indevida;
- diagnostico definitivo;
- tutor final tentando usar a IA diretamente;
- dados de outra organizacao;
- arquivo, audio, imagem ou PDF sensivel exposto;
- WhatsApp enviando fora da allow-list;
- mensagem real sem canal ativo aprovado;
- cobranca sem autorizacao;
- trial vencido com interacao clinica liberada;
- credencial em `EXPOSED_SECRET_ROTATION_REQUIRED`;
- cliente pedindo uso fora do escopo beta.

## Registro minimo

Registrar somente:

- data/hora;
- cliente piloto por codigo interno;
- categoria do incidente;
- severidade;
- owner;
- status;
- decisao de pausar, retomar ou encerrar;
- referencia interna redigida.

Nao registrar:

- texto clinico bruto;
- nome de tutor;
- telefone bruto;
- arquivo, imagem, audio, PDF ou exame;
- token, secret, header, payload de provider;
- dados de pagamento;
- identificador completo de documento profissional.

## Fluxo de resposta

1. Receber sinal de risco.
2. Aplicar `PAUSE_PILOT_FIRST` para novas interacoes clinicas quando o risco
   envolver seguranca, LGPD, cobranca, provider ou limite clinico.
3. Classificar categoria: clinico, LGPD, billing, WhatsApp, credencial,
   suporte, produto ou comercial.
4. Acionar owner da trilha.
5. Registrar evidencia minima e redigida.
6. Decidir: retomar, retomar com restricao, pausar por prazo, encerrar piloto
   ou pedir aprovacao externa.
7. Atualizar checklist do cliente piloto antes de novo uso.

## Go/no-go do dia

Antes de cada dia de piloto:

- suporte responsavel definido;
- canal interno de suporte disponivel;
- WhatsApp oficial ou simulador definido;
- numero ativo ou fallback aceito;
- segredo exposto rotacionado ou trafego real bloqueado;
- cliente ciente dos limites clinicos;
- pausa manual possivel;
- revisao do dia anterior concluida.

## Saida esperada

Um piloto so pode continuar quando `PILOT_SUPPORT_READY` estiver verdadeiro e
nenhum incidente aberto exigir `RESUME_ONLY_AFTER_REVIEW`.
