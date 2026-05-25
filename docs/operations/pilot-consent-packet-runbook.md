# Pilot Consent Packet Runbook

PILOT_CONSENT_PACKET_V1

Data: 2026-05-25

Status: contrato provider-free para aceite manual antes do primeiro uso
assistido.

## Objetivo

Garantir que nenhum cliente piloto comece sem termos, privacidade, LGPD, aviso
clinico, ciencia de beta e consentimento de suporte/incidente.

## Documentos obrigatorios

- Termos de uso.
- Politica de privacidade.
- Aviso clinico.
- Consentimento de tratamento de dados.
- Ciencia de beta fechado assistido.
- Aviso de suporte, auditoria e incidente.

## Agentes designados

- privacy-reviewer: revisa politica, consentimento, retencao e LGPD.
- security-reviewer: revisa logs, segregacao e dados sensiveis.
- clinical-safety-reviewer: revisa aviso clinico, diagnostico, prescricao e
  encaminhamento presencial.
- operator: coleta aceite manual e executa checklist.
- support-lead: explica suporte, incidente e PAUSE_PILOT_FIRST.

## Registro permitido

Registrar somente:

- codigo interno da organizacao piloto;
- categoria de perfil autorizado;
- versao dos documentos aceitos;
- data e hora do aceite;
- origem do aceite como onboarding manual;
- status de aceite sem texto clinico ou dado pessoal bruto.

## Dados proibidos

Nao registrar nesta superficie:

- nome, e-mail, telefone, CPF, CRMV, RA, assinatura ou documento bruto;
- conversa clinica real, exame, laudo, audio, imagem, PDF, tutor, animal ou
  paciente;
- token, segredo, webhook, header, payload provider ou chave de API;
- Pix, boleto, cartao, checkout, comprovante ou dado de pagador.

## Go/no-go

`ready_for_manual_acceptance` permite seguir para primeiro uso assistido somente
se o restante dos gates do piloto tambem estiver pronto.

`blocked_until_required_acceptance` bloqueia uso real ate todos os aceites
obrigatorios estarem completos.

`blocked_until_document_versions` bloqueia aceite se qualquer documento nao
tiver versao definida.
