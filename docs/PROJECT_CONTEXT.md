# PROJECT_CONTEXT — Quiz Intelligence (610)

**Transferência obrigatória para implementação.** Gerado em 2026-11-27.

## Contexto do produto

Plataforma web de quiz de conhecimentos gerais com progressão intelectual individualizada e monetização por relatórios. Nome provisório: **Quiz Intelligence**. Idioma: pt-BR. Moeda: BRL. Preparado para i18n.

## Referências estudadas

Sporcle, Kahoot, Quizizz, JetPunk, Trivia Crack, Duolingo, Brilliant, Typeform, Quizlet. Ver `docs/research/`.

## Problemas identificados no mercado

Paywall cosmético, percentis inventados, feedback prematuro de desempenho, UI genérica, streaks compulsivos.

## Padrões recomendados

Uma pergunta por tela; categorias com identidade; progressão por domínio; preços centralizados; máquina de estados; snapshots de perguntas.

## Diferenciação

1. Atlas Noturno (mapa radial de saberes)
2. Índice geral só via bônus multi-categoria
3. Paywall estrutural (docs privados)
4. Relatórios determinísticos + narrativa opcional de IA
5. Demo Premium seedada para demonstração comercial

## Requisitos de design

Direção escolhida: **Atlas Noturno** (`docs/design/VISUAL_DIRECTION.md`). Tokens em `DESIGN_SYSTEM.md`.

## Jornada proposta

Landing → Auth → Categorias → Quiz (10) → Bônus (5) → Conclusão → Paywall/Relatório → Atlas/Histórico.

## Decisões fundamentadas

| Decisão | Motivo |
|---------|--------|
| Monorepo npm workspaces | Domínio compartilhado web/functions |
| DEMO / LOCAL_EMULATOR / PRODUCTION | Spark sem Functions em público |
| Pontuação no domínio puro | Testável e reutilizável |
| Mock payment/AI | Sem credenciais externas |
| Conta demo Premium | Cliente testa relatórios sem pagar |
| Firebase Hosting SPA | Deploy pedido no projeto wilson-4613f |

## Limitações da investigação

Sem dados de receita dos concorrentes. Firebase CLI nesta máquina (borderlesspc1) pode não ter IAM em `wilson-4613f` até validação no deploy. OpenAI e pagamento reais BLOCKED.

## Configuração comercial

Centralizada em `packages/config`. Relatórios pagos comunicados antes do quiz. Sem urgência artificial.
