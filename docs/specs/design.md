# Design Técnico

## Camadas

1. **Presentation** `apps/web`
2. **Domain** `packages/domain` (puro, sem Firebase)
3. **Contracts** `packages/contracts` (Zod)
4. **Config** `packages/config`
5. **Persistence / Auth / Payments / AI** via adaptadores em `functions` e `apps/web/src/services`

## Contratos de pergunta (público vs privado)

Público: id, version, categoryId, difficulty, question, options (sem correctOptionId/explanation).  
Privado: + correctOptionId, explanation, sources, contentHash.

## Sessão

Estados: CREATED | CATEGORY_IN_PROGRESS | BONUS_IN_PROGRESS | COMPLETED | ABANDONED | EXPIRED  
Pagamento independente: PENDING | PAID | FAILED | CANCELLED | REFUNDED | CHARGEBACK

## Modos

- DEMO: fixtures + mock + banner
- LOCAL_EMULATOR: Auth/Firestore/Functions emuladores
- PRODUCTION: sem mocks; boot falha se inválido
