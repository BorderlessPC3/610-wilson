# Security Report (local)

**Data:** 2026-11-27

## Controles

- Firestore default deny
- Resultados/gabaritos em coleções privadas
- Mock payment/AI bloqueados em PRODUCTION
- Bundle verify contra tokens secretos
- Admin via custom claim

## Testes

Vitest: scoring + paywall contracts + holdout.

## Limitações

- Deploy Functions depende de Blaze
- App Check não habilitado nesta entrega DEMO
- Conformidade LGPD: minuta apenas
