export type Difficulty = "easy" | "medium" | "hard";
export type SessionStatus =
  | "CREATED"
  | "CATEGORY_IN_PROGRESS"
  | "BONUS_IN_PROGRESS"
  | "COMPLETED"
  | "ABANDONED"
  | "EXPIRED";

export type AnswerRecord = {
  questionId: string;
  categoryId: string;
  difficulty: Difficulty;
  selectedOptionId: string;
  correctOptionId: string;
  isBonus: boolean;
  annulled?: boolean;
};

const points = { easy: 10, medium: 20, hard: 30, incorrect: 0 };
const credits = { easy: 1, medium: 2, hard: 3 };
const bonusMultiplier = 1.5;
const goal = 100;
const minEvidence = 5;

const transitions: Record<SessionStatus, SessionStatus[]> = {
  CREATED: ["CATEGORY_IN_PROGRESS", "ABANDONED", "EXPIRED"],
  CATEGORY_IN_PROGRESS: ["BONUS_IN_PROGRESS", "ABANDONED", "EXPIRED"],
  BONUS_IN_PROGRESS: ["COMPLETED", "ABANDONED", "EXPIRED"],
  COMPLETED: [],
  ABANDONED: [],
  EXPIRED: [],
};

export function transition(from: SessionStatus, to: SessionStatus): SessionStatus {
  if (!transitions[from].includes(to)) throw new Error(`Invalid ${from} -> ${to}`);
  return to;
}

function pointsFor(d: Difficulty, correct: boolean, isBonus: boolean) {
  if (!correct) return points.incorrect;
  const base = points[d];
  return isBonus ? Math.round(base * bonusMultiplier) : base;
}

export function scoreSession(answers: AnswerRecord[], primaryCategoryId: string) {
  const categoryCredits: Record<string, number> = {};
  const creditedQuestionIds: Record<string, string[]> = {};
  let generalCredits = 0;
  const generalCreditedQuestionIds: string[] = [];
  let sessionScore = 0;
  let valid = 0;
  let correctCount = 0;
  let xp = 0;

  for (const answer of answers) {
    const correct = !answer.annulled && answer.selectedOptionId === answer.correctOptionId;
    if (!answer.annulled) {
      valid += 1;
      if (correct) correctCount += 1;
    }
    sessionScore += answer.annulled
      ? 0
      : pointsFor(answer.difficulty, correct, answer.isBonus);
    if (!correct || answer.annulled) continue;
    xp += credits[answer.difficulty] * 10;
    if (answer.isBonus) {
      if (answer.categoryId === primaryCategoryId) continue;
      if (generalCreditedQuestionIds.includes(answer.questionId)) continue;
      generalCreditedQuestionIds.push(answer.questionId);
      generalCredits += credits[answer.difficulty];
      continue;
    }
    const list = creditedQuestionIds[answer.categoryId] ?? [];
    if (list.includes(answer.questionId)) continue;
    creditedQuestionIds[answer.categoryId] = [...list, answer.questionId];
    categoryCredits[answer.categoryId] =
      (categoryCredits[answer.categoryId] ?? 0) + credits[answer.difficulty];
  }

  const percent = (c: number) => 100 * Math.min(1, c / goal);
  const categoryPercents: Record<string, number | "DADOS INSUFICIENTES"> = {};
  for (const [cat, c] of Object.entries(categoryCredits)) {
    const evidence = (creditedQuestionIds[cat] ?? []).length;
    categoryPercents[cat] = evidence < minEvidence ? "DADOS INSUFICIENTES" : percent(c);
  }
  const generalPercent =
    generalCreditedQuestionIds.length < minEvidence
      ? ("DADOS INSUFICIENTES" as const)
      : percent(generalCredits);

  return {
    algorithmVersion: "score.v1",
    sessionScore,
    accuracy: valid === 0 ? 0 : correctCount / valid,
    validAnswers: valid,
    correctCount,
    progress: { categoryCredits, creditedQuestionIds, generalCredits, generalCreditedQuestionIds, xp },
    categoryPercents,
    generalPercent,
  };
}
