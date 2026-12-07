import type { VercelRequest, VercelResponse } from "@vercel/node";
import { unsealPrivates } from "../lib/openaiQuestions.js";

function cors(res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

const POINTS = { easy: 10, medium: 20, hard: 30 } as const;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res);
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const seal = String(body.answerSeal ?? "");
  const answers = Array.isArray(body.answers) ? body.answers : [];
  const categoryId = String(body.categoryId ?? "");

  if (!seal || !answers.length) {
    res.status(400).json({ error: "missing_seal_or_answers" });
    return;
  }

  try {
    const privates = unsealPrivates(seal);
    const byId = new Map(privates.map((q) => [q.id, q]));

    let sessionScore = 0;
    let correctCount = 0;
    const details = answers.map((a: { questionId: string; selectedOptionId: string; isBonus?: boolean }) => {
      const q = byId.get(a.questionId);
      if (!q) {
        return {
          questionId: a.questionId,
          question: "(não encontrada)",
          selectedOptionId: a.selectedOptionId,
          correctOptionId: "?",
          explanation: "",
          correct: false,
          isBonus: Boolean(a.isBonus),
          categoryId,
          difficulty: "medium" as const,
        };
      }
      const correct = a.selectedOptionId === q.correctOptionId;
      if (correct) {
        correctCount += 1;
        const base = POINTS[q.difficulty] ?? 10;
        sessionScore += q.isBonus ? Math.round(base * 1.5) : base;
      }
      return {
        questionId: q.id,
        question: q.question,
        selectedOptionId: a.selectedOptionId,
        correctOptionId: q.correctOptionId,
        explanation: q.explanation,
        correct,
        isBonus: q.isBonus,
        categoryId: q.categoryId,
        difficulty: q.difficulty,
      };
    });

    res.status(200).json({
      algorithmVersion: "score.v1",
      sessionScore,
      correctCount,
      validAnswers: answers.length,
      accuracy: answers.length ? correctCount / answers.length : 0,
      details,
    });
  } catch (err) {
    res.status(400).json({
      error: "invalid_seal",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
