# Core contracts

Este modulo contem contratos de dominio e politicas puras para o QuickVet Pro.

Ele nao deve depender de framework, banco, API externa, fila, storage, provider de IA ou provedor de pagamento. A camada existe para ser reutilizada por auth, organizations, WhatsApp, billing, arquivos, auditoria e orquestracao de IA.

## Arquivos

- `types.ts`: perfis profissionais, organizacoes, status de assinatura, midias, intencoes e helpers basicos.
- `access-policy.ts`: decisoes puras de acesso por perfil, organizacao, assinatura e trial.
- `trial-policy.ts`: avaliacao do trial de 7 dias ou 30 mensagens e recomendacao de contagem.
- `clinical-safety.ts`: flags canonicas de risco clinico e avaliacao deterministica de encaminhamento imediato.
- `source-types.ts`: tipos de fonte, forca de evidencia e proveniencia de resposta.

## Regras de uso

- Nao adicionar integracoes externas neste modulo.
- Nao importar SDKs, clientes HTTP, banco, filas ou bibliotecas de framework.
- Nao registrar dados sensiveis nem texto clinico bruto.
- Manter helpers deterministas e testaveis por unidade.
- Usar estes contratos como fronteira antes de implementar adapters reais.

## Limites clinicos

As politicas deste modulo ajudam a aplicar limites, mas nao substituem revisao clinica. Qualquer resposta de produto deve continuar passando pelo Coordenador AI e pelo Agente de Compliance e Seguranca antes de chegar ao usuario.
