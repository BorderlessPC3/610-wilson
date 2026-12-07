import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  ALLOWED_CATEGORY_IDS,
  generatePrivateQuestions,
  sealPrivates,
  toPublic,
} from "../lib/openaiQuestions.js";

export const config = {
  maxDuration: 60,
};

function cors(res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function normalizeCategory(raw: string): string {
  const id = String(raw || "history");
  return ALLOWED_CATEGORY_IDS.includes(id) ? id : "history";
}

function bonusCategory(mainId: string): string {
  const others = ALLOWED_CATEGORY_IDS.filter((id) => id !== mainId);
  return others[Math.floor(Math.random() * others.length)] ?? "history";
}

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

  if (!process.env.OPENAI_API_KEY) {
    res.status(500).json({ error: "OPENAI_API_KEY missing" });
    return;
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const categoryId = normalizeCategory(String(body.categoryId ?? "history"));
  const bonusCat = bonusCategory(categoryId);
  // Hobby timeout: gerar em paralelo (lotes menores)
  const mainCount = Math.min(Math.max(Number(body.mainCount ?? 5) || 5, 3), 10);
  const bonusCount = Math.min(Math.max(Number(body.bonusCount ?? 3) || 3, 2), 5);

  try {
    const [mainA, mainB, bonus] = await Promise.all([
      generatePrivateQuestions({
        categoryId,
        count: Math.ceil(mainCount / 2),
        isBonus: false,
      }),
      generatePrivateQuestions({
        categoryId,
        count: Math.floor(mainCount / 2),
        isBonus: false,
      }),
      generatePrivateQuestions({
        categoryId: bonusCat,
        count: bonusCount,
        isBonus: true,
      }),
    ]);

    const main = [...mainA, ...mainB].slice(0, mainCount);
    const all = [...main, ...bonus];
    const seal = sealPrivates(all);

    res.status(200).json({
      provider: "openai",
      categoryId,
      mainCount: main.length,
      bonusCount: bonus.length,
      questions: all.map(toPublic),
      mainQuestionIds: main.map((q) => q.id),
      bonusQuestionIds: bonus.map((q) => q.id),
      answerSeal: seal,
      notice: "Perguntas geradas na hora. Gabarito fica selado no servidor.",
    });
  } catch (err) {
    res.status(500).json({
      error: "start_quiz_failed",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
