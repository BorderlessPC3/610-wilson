# Monetization Research

## Modalidades

| Plano | Acesso |
|-------|--------|
| Free | Quiz + conclusão + histórico básico |
| Avulso | Relatório de uma sessão |
| Premium | Relatórios elegíveis na vigência |

## Princípios

- Preços só em `packages/config` / `appConfig` (nunca hardcoded no front como fonte de verdade)
- Valores de desenvolvimento rotulados como simulados
- Entitlement vinculado a usuário + sessão (avulso) ou assinatura
- Webhook valida assinatura, valor, moeda, produto, idempotência
- MockPaymentProvider bloqueado em PRODUCTION

## Referências de mercado (qualitativo)

Produtos educacionais cobram por relatório/assinatura após demonstrar utilidade. Não há dados de conversão inventados aqui.
