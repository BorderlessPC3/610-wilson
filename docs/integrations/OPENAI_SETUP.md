# OpenAI Setup

1. Criar chave no painel OpenAI.
2. Definir `OPENAI_API_KEY`, `OPENAI_MODEL`, `QUESTION_PROVIDER=openai`.
3. Nunca expor no front.
4. Rodar `generateQuestionBatch` só como admin.
5. Budget `AI_DAILY_BUDGET` bloqueia consumo.
