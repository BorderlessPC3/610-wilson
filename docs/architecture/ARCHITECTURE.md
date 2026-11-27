# Architecture

```
apps/web ──► packages/domain
          ──► packages/config
          ──► Firebase Client (Auth, Firestore read)
functions ──► packages/domain
          ──► Admin SDK (writes autoritativos)
```

## Fontes de verdade

| Dado | Autoridade |
|------|------------|
| Gabarito | questionsPrivate / Functions |
| Pontuação | Domain + Functions (ou cálculo em memória entitled no DEMO sem Functions) |
| Entitlement | seed Admin / Functions webhook |
| Preços | appConfig |

## ADR index

- ADR-001: monorepo workspaces
- ADR-002: paywall estrutural
- ADR-003: score.v1
- ADR-004: DEMO sem Functions no Hosting Spark
