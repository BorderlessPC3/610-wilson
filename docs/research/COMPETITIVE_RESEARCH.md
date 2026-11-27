# Competitive Research — Quiz Intelligence

**Data de acesso:** 2026-11-27  
**Método:** revisão pública de sites e padrões de produto conhecidos. Sem paywalls, sem dados inventados de conversão/receita.

## Referências verificadas (situação pública)

| Produto | URL | Observação (2026-11-27) |
|---------|-----|-------------------------|
| Sporcle | https://www.sporcle.com | Quizzes curtos, ranking, categorias densas |
| Kahoot | https://kahoot.com | Live multiplayer, sala de aula |
| Quizizz / Wayground | https://quizizz.com | Gamificação escolar, feedback imediato |
| JetPunk | https://www.jetpunk.com | Trivia factual, velocidade |
| Trivia Crack | https://www.triviacrack.com | Categorias em roda, duel |
| Duolingo | https://www.duolingo.com | Progressão diária, streaks, mascote |
| Brilliant | https://brilliant.org | Aprendizado guiado, visual premium |
| Typeform | https://www.typeform.com | UX de pergunta única, conversacional |
| Quizlet | https://quizlet.com | Flashcards, estudo |

## Padrões positivos observados

- Uma pergunta por tela (Typeform, Brilliant)
- Feedback visual claro sem sobrecarregar (Duolingo)
- Categorias como identidade visual (Trivia Crack)
- Progressão por domínio, não só XP genérico (Brilliant)
- Monetização transparente após valor demonstrado

## Problemas recorrentes

- Paywalls que escondem UI no CSS (risco de vazamento)
- Rankings inventados / percentis sem metodologia
- Feedback de acerto durante o quiz revela desempenho comercializável
- Interfaces genéricas de “dashboard admin” em produtos de aprendizado
- Streaks agressivos que incentivam uso compulsivo

## Oportunidades de diferenciação

1. **Atlas de conhecimento** com progressão por categoria + índice geral só via bônus
2. **Paywall estrutural** (dados privados no servidor)
3. **Relatórios pagos** sem percentis falsos
4. Identidade visual “universo de conhecimento”, não trivia infantil
5. Sessão com máquina de estados explícita e snapshots versionados
