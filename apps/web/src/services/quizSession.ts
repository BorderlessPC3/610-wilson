import { ALLOWED_CATEGORY_IDS, scoringConfig } from "@qi/config";
import type { SessionStatus } from "@qi/contracts";
import { scoreSession, transition, type AnswerRecord } from "@qi/domain";
import {
  getPrivateByIds,
  getPublic,
  listBonusPublic,
  listPublicByCategory,
  type PublicQuestion,
} from "./questionBank";

function assertAllowedCategory(categoryId: string): string {
  if ((ALLOWED_CATEGORY_IDS as readonly string[]).includes(categoryId)) return categoryId;
  throw new Error("Categoria fora do escopo oficial (esporte, política, matemática, geografia, história)");
}

export type LocalSession = {
  id: string;
  userId: string;
  categoryId: string;
  status: SessionStatus;
  mainQuestionIds: string[];
  bonusQuestionIds: string[];
  answers: Array<{
    questionId: string;
    selectedOptionId: string;
    isBonus: boolean;
  }>;
  createdAt: string;
  updatedAt: string;
  /** Perguntas públicas geradas pela IA (quando source=ai) */
  questions?: PublicQuestion[];
  /** Pacote selado com gabarito (só a API Vercel abre) */
  answerSeal?: string;
  source?: "fixture" | "ai";
  result?: ReturnType<typeof scoreSession>;
  scoredDetails?: Array<{
    questionId: string;
    question: string;
    selectedOptionId: string;
    correctOptionId: string;
    explanation: string;
    correct: boolean;
    isBonus: boolean;
    categoryId: string;
    difficulty: string;
  }>;
};

const STORAGE_KEY = "qi.sessions.v1";
const AI_URL = (import.meta.env.VITE_AI_API_URL as string | undefined)?.replace(/\/$/, "") ?? "";

function loadAll(): Record<string, LocalSession> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<string, LocalSession>;
  } catch {
    return {};
  }
}

function saveAll(data: Record<string, LocalSession>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function createFixtureSession(userId: string, categoryId: string): LocalSession {
  categoryId = assertAllowedCategory(categoryId);
  const main = listPublicByCategory(categoryId, scoringConfig.mainQuestions);
  const bonus = listBonusPublic(categoryId, scoringConfig.bonusQuestions);
  if (main.length < scoringConfig.mainQuestions) {
    throw new Error("Perguntas insuficientes na categoria");
  }
  return {
    id: crypto.randomUUID(),
    userId,
    categoryId,
    status: transition("CREATED", "CATEGORY_IN_PROGRESS"),
    mainQuestionIds: main.map((q) => q.id),
    bonusQuestionIds: bonus.map((q) => q.id),
    answers: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    source: "fixture",
  };
}

/** Cria sessão: tenta IA na Vercel; se falhar, usa banco editorial-demo. */
export async function createSession(userId: string, categoryId: string): Promise<LocalSession> {
  categoryId = assertAllowedCategory(categoryId);
  let session: LocalSession;

  if (AI_URL) {
    try {
      const res = await fetch(`${AI_URL}/api/start-quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          // lotes menores = mais chance de caber no timeout Hobby
          mainCount: 5,
          bonusCount: 3,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || data.error || `HTTP ${res.status}`);
      const questions = (data.questions ?? []) as PublicQuestion[];
      session = {
        id: crypto.randomUUID(),
        userId,
        categoryId,
        status: transition("CREATED", "CATEGORY_IN_PROGRESS"),
        mainQuestionIds: data.mainQuestionIds ?? [],
        bonusQuestionIds: data.bonusQuestionIds ?? [],
        answers: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        questions,
        answerSeal: data.answerSeal,
        source: "ai",
      };
    } catch (err) {
      console.warn("IA start-quiz falhou, usando fixture:", err);
      session = createFixtureSession(userId, categoryId);
    }
  } else {
    session = createFixtureSession(userId, categoryId);
  }

  const all = loadAll();
  all[session.id] = session;
  saveAll(all);
  return session;
}

export function getSession(id: string): LocalSession | null {
  return loadAll()[id] ?? null;
}

export function listUserSessions(userId: string): LocalSession[] {
  return Object.values(loadAll())
    .filter((s) => s.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function resolvePublic(session: LocalSession, id: string): PublicQuestion | undefined {
  if (session.questions?.length) {
    return session.questions.find((q) => q.id === id);
  }
  return getPublic(id);
}

export function currentPublicQuestion(session: LocalSession): {
  question: PublicQuestion;
  index: number;
  total: number;
  phase: "main" | "bonus";
} | null {
  if (session.status === "CATEGORY_IN_PROGRESS") {
    const answered = session.answers.filter((a) => !a.isBonus).length;
    if (answered >= session.mainQuestionIds.length) return null;
    const id = session.mainQuestionIds[answered]!;
    const question = resolvePublic(session, id);
    if (!question) return null;
    return {
      question,
      index: answered + 1,
      total: session.mainQuestionIds.length,
      phase: "main",
    };
  }
  if (session.status === "BONUS_IN_PROGRESS") {
    const answered = session.answers.filter((a) => a.isBonus).length;
    if (answered >= session.bonusQuestionIds.length) return null;
    const id = session.bonusQuestionIds[answered]!;
    const question = resolvePublic(session, id);
    if (!question) return null;
    return {
      question,
      index: answered + 1,
      total: session.bonusQuestionIds.length,
      phase: "bonus",
    };
  }
  return null;
}

export function submitLocalAnswer(
  sessionId: string,
  selectedOptionId: string,
): LocalSession {
  const all = loadAll();
  const session = all[sessionId];
  if (!session) throw new Error("Sessão não encontrada");
  if (session.status === "COMPLETED") throw new Error("Sessão já concluída");

  const current = currentPublicQuestion(session);
  if (!current) throw new Error("Sem pergunta atual");

  if (session.answers.some((a) => a.questionId === current.question.id)) {
    throw new Error("Resposta duplicada");
  }

  session.answers.push({
    questionId: current.question.id,
    selectedOptionId,
    isBonus: current.phase === "bonus",
  });
  session.updatedAt = new Date().toISOString();

  if (session.status === "CATEGORY_IN_PROGRESS") {
    const answered = session.answers.filter((a) => !a.isBonus).length;
    if (answered >= session.mainQuestionIds.length) {
      session.status = transition("CATEGORY_IN_PROGRESS", "BONUS_IN_PROGRESS");
    }
  } else if (session.status === "BONUS_IN_PROGRESS") {
    const answered = session.answers.filter((a) => a.isBonus).length;
    if (answered >= session.bonusQuestionIds.length) {
      session.status = transition("BONUS_IN_PROGRESS", "COMPLETED");
    }
  }

  all[sessionId] = session;
  saveAll(all);
  return session;
}

/** Relatório: sessão IA usa score na Vercel; fixture usa banco local. */
export async function buildProtectedResult(session: LocalSession) {
  if (session.source === "ai" && session.answerSeal && AI_URL) {
    const res = await fetch(`${AI_URL}/api/score-quiz`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: session.categoryId,
        answerSeal: session.answerSeal,
        answers: session.answers,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || data.error || "Falha ao pontuar");

    const all = loadAll();
    const stored = all[session.id];
    if (stored) {
      stored.scoredDetails = data.details;
      all[session.id] = stored;
      saveAll(all);
    }

    return {
      result: {
        algorithmVersion: "score.v1" as const,
        sessionScore: data.sessionScore,
        accuracy: data.accuracy,
        validAnswers: data.validAnswers,
        correctCount: data.correctCount,
        progress: {
          categoryCredits: { [session.categoryId]: data.correctCount },
          creditedQuestionIds: { [session.categoryId]: [] as string[] },
          generalCredits: 0,
          generalCreditedQuestionIds: [] as string[],
          xp: data.sessionScore,
        },
        categoryPercents: {
          [session.categoryId]: Math.round(data.accuracy * 100),
        },
        generalPercent: Math.round(data.accuracy * 100),
      },
      details: data.details,
    };
  }

  const ids = [...session.mainQuestionIds, ...session.bonusQuestionIds];
  const privates = getPrivateByIds(ids);
  const byId = new Map(privates.map((q) => [q.id, q]));
  const records: AnswerRecord[] = session.answers.map((a) => {
    const q = byId.get(a.questionId)!;
    return {
      questionId: a.questionId,
      categoryId: q.categoryId,
      difficulty: q.difficulty,
      selectedOptionId: a.selectedOptionId,
      correctOptionId: q.correctOptionId,
      isBonus: a.isBonus,
    };
  });
  return {
    result: scoreSession(records, session.categoryId),
    details: session.answers.map((a) => {
      const q = byId.get(a.questionId)!;
      return {
        questionId: q.id,
        question: q.question,
        selectedOptionId: a.selectedOptionId,
        correctOptionId: q.correctOptionId,
        explanation: q.explanation,
        correct: a.selectedOptionId === q.correctOptionId,
        isBonus: a.isBonus,
        categoryId: q.categoryId,
        difficulty: q.difficulty,
      };
    }),
  };
}
