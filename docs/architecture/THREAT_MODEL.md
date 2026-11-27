# Threat Model

## Ativos

Relatórios, gabaritos, pontuações, entitlements, segredos OpenAI/pagamento, dados pessoais.

## Ameaças e mitigações

| Ameaça | Mitigação |
|--------|-----------|
| CSS paywall | Dados privados nunca enviados sem entitlement |
| Escrita de score no cliente | Rules deny + functions |
| Cross-user report | Ownership check |
| Mock em produção | Boot guard |
| Segredo no bundle | Sem VITE_ em secrets; verify script |
| Webhook forge | Assinatura + idempotência |
| Abuso IA | Budget + circuit breaker |
| Duplicação de pontos | Idempotência submitAnswer + créditos por questionId |

## LGPD

Minutas de privacidade/termos. Exportação e exclusão planejadas. Sem conformidade jurídica definitiva sem revisão especializada.
