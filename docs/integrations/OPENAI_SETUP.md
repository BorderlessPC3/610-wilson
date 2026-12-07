# OpenAI Setup

1. Criar chave no painel OpenAI (`platform.openai.com` → API keys).
2. Definir no `.env` da raiz (gitignored) e em `functions/.env`:
   - `OPENAI_API_KEY=...`
   - `OPENAI_MODEL=gpt-4.1-mini`
   - `QUESTION_PROVIDER=openai`
   - `AI_DAILY_BUDGET=5`
3. **Nunca** expor a chave no front, no GitHub ou em chat público.
4. Gerar lote local:
   ```bash
   npx tsx scripts/generate-ai-batch.ts history 5
   ```
   Saída: `docs/ai-drafts/` (status `draft` / `needs_review`).
5. Cloud Function `generateQuestionBatch` usa o mesmo provider (admin only). Em produção, configurar o secret na Functions.
6. Se a chave vazou em chat/log: **revogar e criar outra** no painel OpenAI.
