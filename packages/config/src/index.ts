export type AppEnv = "DEMO" | "LOCAL_EMULATOR" | "PRODUCTION";

export const brand = {
  name: "Quiz Intelligence",
  tagline: "Seu atlas pessoal de conhecimento",
  locale: "pt-BR",
  currency: "BRL",
} as const;

export const scoringConfig = {
  algorithmVersion: "score.v1",
  points: { easy: 10, medium: 20, hard: 30, incorrect: 0 },
  bonusMultiplier: 1.5,
  credits: { easy: 1, medium: 2, hard: 3 },
  domainGoalCredits: 100,
  mainQuestions: 12,
  bonusQuestions: 0,
  secondsPerQuestion: 13,
  /** Nos últimos segundos o timer fica vermelho e a tela pisca. */
  urgentSeconds: 3,
  optionsPerQuestion: 4,
  resumeWindowHours: 24,
  minEvidenceAnswers: 5,
} as const;

/** Desbloqueio do primeiro quiz (relatório inicial): preço fixo. */
export const reportUnlockPricing = {
  fixedReais: 7.9,
  minReais: 7.9,
  maxReais: 7.9,
  defaultReais: 7.9,
  currency: "BRL",
} as const;

/** Área VIP: apostas e saque do saldo. Mesmos limites validados nas Functions. */
export const vipConfig = {
  minBetReais: 20,
  maxBetReais: 120,
  minWithdrawReais: 20,
} as const;

export const productsSimulated = {
  reportOneShot: {
    id: "report_oneshot",
    name: "Relatório individual",
    priceCents: 790,
    currency: "BRL",
    simulated: false,
  },
  premiumMonthly: {
    id: "premium_monthly",
    name: "Premium mensal",
    priceCents: 4990,
    currency: "BRL",
    simulated: true,
  },
  premiumYearly: {
    id: "premium_yearly",
    name: "Premium anual",
    priceCents: 39900,
    currency: "BRL",
    simulated: true,
  },
} as const;

export const featureFlags = {
  aiGenerationEnabled: true,
  aiGenerationNotice: true,
  paymentsSimulated: false,
  demoBanner: true,
  gamificationParticipationOnlyForFree: true,
} as const;

export const aiLimits = {
  dailyBudgetUsd: 5,
  maxBatchSize: 20,
  maxRetries: 2,
  timeoutMs: 30000,
} as const;

/** Escopo oficial do produto: só estes 5 conteúdos. */
export const categoriesSeed = [
  { id: "sports", name: "Esporte", icon: "trophy", color: "#7DC48A" },
  { id: "politics", name: "Política", icon: "news", color: "#C48A8A" },
  { id: "math", name: "Matemática", icon: "sigma", color: "#A08AC4" },
  { id: "geography", name: "Geografia", icon: "globe", color: "#6FA8C4" },
  { id: "history", name: "História", icon: "monument", color: "#C4A574" },
] as const;

export const ALLOWED_CATEGORY_IDS = categoriesSeed.map((c) => c.id);

export function assertProductionSafe(env: AppEnv, opts: {
  paymentProvider: string;
  questionProvider: string;
}): void {
  if (env !== "PRODUCTION") return;
  if (opts.paymentProvider === "mock") {
    throw new Error("MockPaymentProvider blocked in PRODUCTION");
  }
  if (opts.questionProvider === "mock") {
    throw new Error("MockQuestionProvider blocked in PRODUCTION");
  }
}
