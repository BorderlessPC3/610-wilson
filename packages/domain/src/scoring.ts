import { scoringConfig } from "@qi/config";
import type { Difficulty } from "@qi/contracts";

export type AnswerRecord = {
  questionId: string;
  categoryId: string;
  difficulty: Difficulty;
  selectedOptionId: string;
  correctOptionId: string;
  isBonus: boolean;
  annulled?: boolean;
};

export type ProgressState = {
  categoryCredits: Record<string, number>;
  creditedQuestionIds: Record<string, string[]>;
  generalCredits: number;
  generalCreditedQuestionIds: string[];
  xp: number;
};

export function pointsFor(difficulty: Difficulty, correct: boolean, isBonus: boolean): number {
  if (!correct) return scoringConfig.points.incorrect;
  const base = scoringConfig.points[difficulty];
  return isBonus ? Math.round(base * scoringConfig.bonusMultiplier) : base;
}

export function creditsFor(difficulty: Difficulty): number {
  return scoringConfig.credits[difficulty];
}

export function percentFromCredits(credits: number, goal = scoringConfig.domainGoalCredits): number {
  return 100 * Math.min(1, credits / goal);
}

export function emptyProgress(): ProgressState {
  return {
    categoryCredits: {},
    creditedQuestionIds: {},
    generalCredits: 0,
    generalCreditedQuestionIds: [],
    xp: 0,
  };
}

export function applyAnswer(
  progress: ProgressState,
  answer: AnswerRecord,
  primaryCategoryId: string,
): { progress: ProgressState; sessionPoints: number; credited: boolean } {
  const correct = !answer.annulled && answer.selectedOptionId === answer.correctOptionId;
  const sessionPoints = answer.annulled
    ? 0
    : pointsFor(answer.difficulty, correct, answer.isBonus);

  const next: ProgressState = {
    categoryCredits: { ...progress.categoryCredits },
    creditedQuestionIds: { ...progress.creditedQuestionIds },
    generalCredits: progress.generalCredits,
    generalCreditedQuestionIds: [...progress.generalCreditedQuestionIds],
    xp: progress.xp,
  };

  if (!correct || answer.annulled) {
    return { progress: next, sessionPoints, credited: false };
  }

  next.xp += creditsFor(answer.difficulty) * 10;

  if (answer.isBonus) {
    if (answer.categoryId === primaryCategoryId) {
      return { progress: next, sessionPoints, credited: false };
    }
    if (next.generalCreditedQuestionIds.includes(answer.questionId)) {
      return { progress: next, sessionPoints, credited: false };
    }
    next.generalCreditedQuestionIds.push(answer.questionId);
    next.generalCredits += creditsFor(answer.difficulty);
    return { progress: next, sessionPoints, credited: true };
  }

  const list = next.creditedQuestionIds[answer.categoryId] ?? [];
  if (list.includes(answer.questionId)) {
    return { progress: next, sessionPoints, credited: false };
  }
  next.creditedQuestionIds[answer.categoryId] = [...list, answer.questionId];
  next.categoryCredits[answer.categoryId] =
    (next.categoryCredits[answer.categoryId] ?? 0) + creditsFor(answer.difficulty);
  return { progress: next, sessionPoints, credited: true };
}

export function scoreSession(answers: AnswerRecord[], primaryCategoryId: string) {
  let progress = emptyProgress();
  let sessionScore = 0;
  let valid = 0;
  let correctCount = 0;

  for (const answer of answers) {
    const result = applyAnswer(progress, answer, primaryCategoryId);
    progress = result.progress;
    sessionScore += result.sessionPoints;
    if (!answer.annulled) {
      valid += 1;
      if (answer.selectedOptionId === answer.correctOptionId) correctCount += 1;
    }
  }

  const categoryPercents: Record<string, number | "DADOS INSUFICIENTES"> = {};
  for (const [cat, credits] of Object.entries(progress.categoryCredits)) {
    const evidence = (progress.creditedQuestionIds[cat] ?? []).length;
    categoryPercents[cat] =
      evidence < scoringConfig.minEvidenceAnswers
        ? "DADOS INSUFICIENTES"
        : percentFromCredits(credits);
  }

  const generalEvidence = progress.generalCreditedQuestionIds.length;
  const generalPercent =
    generalEvidence < scoringConfig.minEvidenceAnswers
      ? ("DADOS INSUFICIENTES" as const)
      : percentFromCredits(progress.generalCredits);

  return {
    algorithmVersion: scoringConfig.algorithmVersion,
    sessionScore,
    accuracy: valid === 0 ? 0 : correctCount / valid,
    validAnswers: valid,
    correctCount,
    progress,
    categoryPercents,
    generalPercent,
  };
}
