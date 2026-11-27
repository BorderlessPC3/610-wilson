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
  mainQuestions: 10,
  bonusQuestions: 5,
  optionsPerQuestion: 4,
  resumeWindowHours: 24,
  minEvidenceAnswers: 5,
} as const;

export const productsSimulated = {
  reportOneShot: {
    id: "report_oneshot",
    name: "Relatório individual",
    priceCents: 1990,
    currency: "BRL",
    simulated: true,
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
  aiGenerationEnabled: false,
  aiGenerationNotice: true,
  paymentsSimulated: true,
  demoBanner: true,
  gamificationParticipationOnlyForFree: true,
} as const;

export const aiLimits = {
  dailyBudgetUsd: 5,
  maxBatchSize: 20,
  maxRetries: 2,
  timeoutMs: 30000,
} as const;

export const categoriesSeed = [
  { id: "history", name: "História", icon: "monument", color: "#C4A574" },
  { id: "geography", name: "Geografia", icon: "globe", color: "#6FA8C4" },
  { id: "science", name: "Ciência", icon: "flask", color: "#7D9B8A" },
  { id: "biology", name: "Biologia", icon: "leaf", color: "#6FAF8A" },
  { id: "physics", name: "Física", icon: "atom", color: "#8A9BC4" },
  { id: "chemistry", name: "Química", icon: "beaker", color: "#C48A6F" },
  { id: "math", name: "Matemática", icon: "sigma", color: "#A08AC4" },
  { id: "technology", name: "Tecnologia", icon: "cpu", color: "#74B0C4" },
  { id: "literature", name: "Literatura", icon: "book", color: "#C4A08A" },
  { id: "philosophy", name: "Filosofia", icon: "thought", color: "#9B8AC4" },
  { id: "arts", name: "Artes", icon: "palette", color: "#C47D9B" },
  { id: "music", name: "Música", icon: "note", color: "#C4B06F" },
  { id: "cinema", name: "Cinema", icon: "film", color: "#8AC4B0" },
  { id: "sports", name: "Esportes", icon: "trophy", color: "#7DC48A" },
  { id: "astronomy", name: "Astronomia", icon: "stars", color: "#6F8AC4" },
  { id: "economy", name: "Economia", icon: "chart", color: "#C4A06F" },
  { id: "general", name: "Cultura geral", icon: "compass", color: "#A0C48A" },
  { id: "current", name: "Atualidades", icon: "news", color: "#C48A8A" },
] as const;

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
