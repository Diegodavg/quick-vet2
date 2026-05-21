# Arquitetura Multiagente

## Coordenador AI

Interpreta mensagem, identifica intencao, classifica risco, decide agentes, consolida respostas e aciona compliance.

## Agentes especialistas

- Triagem: urgencia, sinais de alerta e perguntas iniciais.
- Diagnostico: hipoteses e diferenciais com cautela.
- RAG Clinico: busca cientifica e citacoes.
- FarmacoVet: medicamentos, interacoes, toxicidade e especies sensiveis.
- Exames e Laudos: PDFs, exames laboratoriais e achados.
- Imagens: descricao visual e sinais aparentes.
- Experiencia e Casos: relatos praticos separados de evidencia.
- Compliance e Seguranca: bloqueios, limites, LGPD e perfil.
- Comercial e Onboarding: planos, trial, validacao e assinatura.

## Contrato de resposta

Toda resposta clinica deve incluir metadados internos:

- `risk_level`;
- `user_profile`;
- `source_type`;
- `requires_in_person_care`;
- `requires_veterinarian_validation`;
- `citations`;
- `safety_flags`.

## Ordem de orquestracao padrao

1. Validar acesso, trial e perfil.
2. Classificar formato da entrada.
3. Classificar risco.
4. Acionar agentes necessarios.
5. Consolidar resposta.
6. Aplicar compliance.
7. Registrar auditoria minimizada.
8. Responder pelo canal interno da equipe, como o WhatsApp da IA da clinica.
