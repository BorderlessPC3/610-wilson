import { scoringConfig } from "@qi/config";
import type { SessionStatus } from "@qi/contracts";
import { scoreSession, transition, type AnswerRecord } from "@qi/domain";
import {
  getPrivateByIds,
  getPublic,
  listBonusPublic,
  listPublicByCategory,
  type PublicQuestion,
} from "./questionBank";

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
  result?: ReturnType<typeof scoreSession>;
};

const STORAGE_KEY = "qi.sessions.v1";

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

export function createSession(userId: string, categoryId: string): LocalSession {
  const main = listPublicByCategory(categoryId, scoringConfig.mainQuestions);
  const bonus = listBonusPublic(categoryId, scoringConfig.bonusQuestions);
  if (main.length < scoringConfig.mainQuestions) {
    throw new Error("Perguntas insuficientes na categoria");
  }
  const session: LocalSession = {
    id: crypto.randomUUID(),
    userId,
    categoryId,
    status: transition("CREATED", "CATEGORY_IN_PROGRESS"),
    mainQuestionIds: main.map((q) => q.id),
    bonusQuestionIds: bonus.map((q) => q.id),
    answers: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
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
    const question = getPublic(id);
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
    const question = getPublic(id);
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

/** Only call when entitlement allows. Uses private bank in memory. */
export function buildProtectedResult(session: LocalSession) {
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
