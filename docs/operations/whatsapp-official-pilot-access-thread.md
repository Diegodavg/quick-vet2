# WhatsApp Official Pilot Access Thread

WHATSAPP_OFFICIAL_PILOT_ACCESS_THREAD_V1

Data: 2026-05-25
Trilha: WhatsApp oficial para piloto fechado
Workspace: C:\Users\jihan\OneDrive\Documents\QUICKVET PRO

## Objetivo

Fechar a porta do WhatsApp oficial para uso de piloto controlado. A integracao
ja pode receber webhooks e, quando habilitada, enviar resposta segura de piloto.
Este marco impede que qualquer contato fora da lista autorizada receba
auto-resposta real antes de tenant, billing, trial e perfil clinico estarem
persistidos.

## Contrato

Marcador: `WHATSAPP_OFFICIAL_PILOT_ACCESS_THREAD_V1`

Variavel de ambiente:

- `WHATSAPP_PILOT_ALLOWED_CONTACTS`

Regras:

1. a lista fica apenas em ambiente ignorado, Netlify env ou secret manager;
2. telefones sao normalizados para comparacao, mas nunca retornados em log;
3. lista vazia bloqueia auto-resposta;
4. contato ausente bloqueia auto-resposta;
5. contato fora da lista bloqueia auto-resposta;
6. contato permitido libera apenas a resposta segura de piloto;
7. isso nao libera IA clinica completa, RAG, banco, billing ou atendimento a
   tutor final.

## Trilhas e agentes designados

| Thread | Agente designado | Responsabilidade | Area |
| --- | --- | --- | --- |
| WhatsApp Security Gate | Security Reviewer | Bloquear envio real fora do piloto fechado. | `src/modules/whatsapp` |
| Runtime Builder | Builder | Aplicar gate na funcao publica e endpoint de teste. | `netlify/functions`, `src/app/api` |
| Clinical Safety Reviewer | Clinical Safety Reviewer | Garantir que a resposta continua triagem segura, sem diagnostico/prescricao. | WhatsApp piloto |
| Tester | Tester | Cobrir allow-list, lista vazia e ausencia de vazamento de telefone. | `tests/unit` |
| Docs Writer | Docs Writer | Atualizar runbook, ADR e trilhas. | `docs` |

## Escopo permitido

- Validar contato de piloto por allow-list.
- Retornar apenas flags e contagens seguras.
- Aceitar webhook sem enviar resposta quando gate falha.
- Manter resposta de piloto sem RAG, sem medicacao autonoma e sem diagnostico.

## Escopo bloqueado

- Sem cadastrar cliente real automaticamente.
- Sem persistir telefone real no repositorio.
- Sem expor telefone em resposta, log, commit ou docs.
- Sem liberar tutor final.
- Sem liberar IA/RAG de producao.
- Sem contornar trial, plano, perfil clinico ou assinatura.

## Criterio de pronto

1. helper `decideOfficialWhatsAppPilotContactAccess` existe;
2. webhook publico consulta a allow-list antes de enviar;
3. endpoint de envio manual bloqueia destinatario fora da allow-list;
4. status expõe somente configurado/contagem, sem telefones;
5. testes passam e verificam que telefone cru nao aparece no JSON seguro;
6. docs deixam claro que o piloto segue fechado.
