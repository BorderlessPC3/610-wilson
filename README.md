# Quiz Intelligence (610 — Wilson)

Plataforma de quiz com progressão por categoria, desafio bônus e relatórios Premium.

## Stack

React + Vite + TypeScript · Firebase Auth/Firestore/Hosting · Cloud Functions (emulador/Blaze) · Vitest

## Ambientes

- `DEMO` — site publicado com banco editorial e conta Premium seed
- `LOCAL_EMULATOR` — Auth/Firestore/Functions locais
- `PRODUCTION` — bloqueia mocks

## Comandos

```bash
npm install
cp .env.example .env   # preencher; nunca commitar .env
npm run dev:demo
npm run test
npm run build
npm run verify
npm run seed           # requer Admin SDK / IAM no projeto
```

## Conta demo

Credenciais no `.env` local e na documentação Drive do cliente (não versionadas).

## Documentação

Comece por `docs/PROJECT_CONTEXT.md`.
