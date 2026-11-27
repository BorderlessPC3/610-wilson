# Data Model

## Coleções

| Coleção | Escrita cliente | Leitura |
|---------|-----------------|---------|
| users | própria (perfil limitado) | própria |
| categories | não | autenticado |
| questionsPublic | não | autenticado |
| questionsPrivate | não | admin / functions |
| quizSessions | não (functions) / demo local | dono |
| sessionAnswers | functions | dono parcial |
| sessionResultsPrivate | não | dono + entitlement |
| categoryProgressPrivate | não | dono + entitlement |
| generalProgressPrivate | não | dono + entitlement |
| reportsPrivate | não | dono + entitlement |
| products | não | autenticado |
| orders | functions | dono |
| subscriptions | functions | dono |
| entitlements | functions/admin | dono |
| paymentEvents | functions | admin |
| questionReports | create autenticado | admin |
| auditLogs | functions | admin |
| aiUsage | functions | admin |
| appConfig | admin | autenticado (público) |

## Índices

- quizSessions: userId + createdAt
- entitlements: userId + status
- questionsPublic: categoryId + status + difficulty
