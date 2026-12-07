# AI API na Vercel (sem Firebase Blaze)

A geração de perguntas usa OpenAI fora do Firebase, em Functions serverless da Vercel.

## URLs

- Produção: https://quiz-intelligence-ai.vercel.app
- Health: `GET /api/health`
- Gerar: `POST /api/generate-questions`

## Secrets (já via CLI)

```bash
cd apps/ai-api
npx vercel env ls --scope 410-borderless
```

Variáveis: `OPENAI_API_KEY`, `OPENAI_MODEL`, `AI_ADMIN_TOKEN`.

## Deploy

```bash
cd apps/ai-api
npx vercel deploy --prod --yes --scope 410-borderless
```

## Teste rápido

```bash
curl -s https://quiz-intelligence-ai.vercel.app/api/health
curl -s -X POST https://quiz-intelligence-ai.vercel.app/api/generate-questions \
  -H "Content-Type: application/json" \
  -H "X-Admin-Token: $AI_ADMIN_TOKEN" \
  -d '{"categoryId":"history","count":2}'
```

## Admin no site

1. Abrir `/admin` logado como admin.
2. Colar `AI_ADMIN_TOKEN` (fica só no `sessionStorage` do browser).
3. Gerar lote.

O quiz público continua no banco editorial até revisão/publicação dos drafts.
