import { createHash } from "crypto";
import {
  ALLOWED_CATEGORY_IDS,
  buildMainQuestions,
  CATEGORY_LABELS,
  dedupeQuestions,
  fillUnique,
  generatePrivateQuestions,
  normalizeCategory,
  sealPrivates,
  toPublic,
  unsealPrivates,
  type PrivateQ,
} from "./openaiQuiz";

const POINTS = { easy: 10, medium: 20, hard: 30 } as const;

type HttpReq = {
  method: string;
  body?: unknown;
  get: (name: string) => string | undefined;
};

type HttpRes = {
  set: (field: string, value: string) => void;
  status: (code: number) => HttpRes;
  json: (body: unknown) => void;
  send: (body: string) => void;
};

function setCors(res: HttpRes) {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Admin-Token");
}

function readBody(req: HttpReq): Record<string, unknown> {
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body || "{}") as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return (req.body ?? {}) as Record<string, unknown>;
}

export async function handleStartQuiz(req: HttpReq, res: HttpRes): Promise<void> {
  setCors(res);
  if (req.method === "OPTIONS") {
    res.status(204).send("");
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

  const body = readBody(req);
  const categoryId = normalizeCategory(String(body.categoryId ?? "history"));
  const mainCount = Math.min(Math.max(Number(body.mainCount ?? 12) || 12, 8), 12);
  const bonusCount = Math.min(Math.max(Number(body.bonusCount ?? 0) || 0, 0), 0);
  const ease = body.ease === true || body.ease === "true";

  try {
    // Até 2 montagens no servidor: nunca responde com menos de mainCount.
    let main: PrivateQ[] | null = null;
    let lastDetail = "";
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        const built = await buildMainQuestions(categoryId, mainCount, ease);
        const unique = dedupeQuestions(built);
        if (unique.length >= mainCount) {
          main = unique.slice(0, mainCount);
          break;
        }
        lastDetail = `attempt ${attempt}: ${unique.length}/${mainCount}`;
      } catch (err) {
        lastDetail = err instanceof Error ? err.message : String(err);
      }
    }
    if (!main || main.length < mainCount) {
      throw new Error(lastDetail || `não fechou ${mainCount} únicas`);
    }

    const others = ALLOWED_CATEGORY_IDS.filter(
      (id) => id !== (categoryId === "all" ? "history" : categoryId),
    );
    const bonusCat = others[Math.floor(Math.random() * others.length)] ?? "history";
    const bonus: PrivateQ[] =
      bonusCount > 0
        ? await fillUnique({ categoryId: bonusCat, need: bonusCount, isBonus: true })
        : [];
    const all = dedupeQuestions([...main, ...bonus]);

    res.status(200).json({
      provider: "openai",
      runtime: "firebase-functions",
      categoryId,
      mainCount: main.length,
      bonusCount: bonus.length,
      questions: all.map(toPublic),
      mainQuestionIds: main.map((q) => q.id),
      bonusQuestionIds: bonus.map((q) => q.id),
      answerSeal: sealPrivates(all),
      notice: "Perguntas geradas na hora via Firebase Functions + OpenAI.",
    });
  } catch (err) {
    res.status(500).json({
      error: "start_quiz_failed",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

export async function handleScoreQuiz(req: HttpReq, res: HttpRes): Promise<void> {
  setCors(res);
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const body = readBody(req);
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
    const details = answers.map(
      (a: { questionId: string; selectedOptionId: string; isBonus?: boolean }) => {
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
      },
    );

    res.status(200).json({
      algorithmVersion: "score.v1",
      runtime: "firebase-functions",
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

export async function handleGenerateQuestions(req: HttpReq, res: HttpRes): Promise<void> {
  setCors(res);
  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const adminToken = process.env.AI_ADMIN_TOKEN ?? "";
  const headerToken =
    (req.get("x-admin-token") as string | undefined) ||
    (req.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "");
  if (!adminToken || headerToken !== adminToken) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  if (!process.env.OPENAI_API_KEY) {
    res.status(500).json({ error: "OPENAI_API_KEY missing" });
    return;
  }

  const body = readBody(req);
  const categoryId = normalizeCategory(String(body.categoryId ?? "history"));
  if (categoryId === "all") {
    res.status(400).json({ error: "invalid_category", detail: "Escolha uma categoria específica" });
    return;
  }
  const count = Math.min(Math.max(Number(body.count ?? 5) || 5, 1), 20);

  try {
    const batch = await generatePrivateQuestions({ categoryId, count, isBonus: false });
    const labeled = CATEGORY_LABELS[categoryId] ?? categoryId;
    res.status(200).json({
      provider: "openai",
      runtime: "firebase-functions",
      categoryId,
      label: labeled,
      count: batch.length,
      questions: batch.map((q) => ({
        categoryId: q.categoryId,
        language: q.language,
        difficulty: q.difficulty,
        question: q.question,
        options: q.options,
        correctOptionId: q.correctOptionId,
        explanation: q.explanation,
        sources: [],
        verificationStatus: "needs_review",
        status: "draft",
        contentHash: createHash("sha256").update(`${q.categoryId}|${q.question}`).digest("hex"),
      })),
      notice: "Lote gerado via Firebase Functions. Status draft · revisão editorial antes de publicar.",
    });
  } catch (err) {
    res.status(500).json({
      error: "generate_failed",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
