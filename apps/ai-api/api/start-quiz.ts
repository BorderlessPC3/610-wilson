import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  ALLOWED_CATEGORY_IDS,
  dedupeQuestions,
  generatePrivateQuestions,
  sealPrivates,
  toPublic,
  type PrivateQ,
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
  if (id === "all") return "all";
  return ALLOWED_CATEGORY_IDS.includes(id) ? id : "history";
}

async function buildMain(categoryId: string, mainCount: number): Promise<PrivateQ[]> {
  if (categoryId === "all") {
    const per = Math.max(2, Math.ceil(mainCount / ALLOWED_CATEGORY_IDS.length));
    const batches = await Promise.all(
      ALLOWED_CATEGORY_IDS.map((id) =>
        fillUnique({ categoryId: id, need: per, isBonus: false }),
      ),
    );
    const mixed: PrivateQ[] = [];
    for (let i = 0; i < per; i += 1) {
      for (const batch of batches) {
        if (batch[i]) mixed.push(batch[i]!);
      }
    }
    let pool = dedupeQuestions(mixed);
    if (pool.length < mainCount) {
      pool = await fillUnique({
        categoryId: "history",
        need: mainCount,
        isBonus: false,
        seed: pool,
      });
    }
    return dedupeQuestions(pool).slice(0, mainCount);
  }

  const first = await fillUnique({
    categoryId,
    need: Math.ceil(mainCount / 2),
    isBonus: false,
  });
  return fillUnique({
    categoryId,
    need: mainCount,
    isBonus: false,
    seed: first,
  });
}

function bonusCategory(mainId: string): string {
  const others = ALLOWED_CATEGORY_IDS.filter((id) => id !== mainId);
  return others[Math.floor(Math.random() * others.length)] ?? "history";
}

async function fillUnique(input: {
  categoryId: string;
  need: number;
  isBonus: boolean;
  seed?: PrivateQ[];
}): Promise<PrivateQ[]> {
  let pool = dedupeQuestions(input.seed ?? []);
  let guard = 0;
  while (pool.length < input.need && guard < 3) {
    guard += 1;
    const missing = input.need - pool.length;
    // pede um pouco a mais para absorver colisões
    const batch = await generatePrivateQuestions({
      categoryId: input.categoryId,
      count: Math.min(Math.max(missing + 2, 4), 12),
      isBonus: input.isBonus,
      avoidQuestions: pool.map((q) => q.question),
    });
    pool = dedupeQuestions([...pool, ...batch]);
  }
  return pool.slice(0, input.need);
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
  const mainCount = Math.min(Math.max(Number(body.mainCount ?? 12) || 12, 8), 12);
  const bonusCount = Math.min(Math.max(Number(body.bonusCount ?? 0) || 0, 0), 0);

  try {
    const main = await buildMain(categoryId, mainCount);
    const bonus: PrivateQ[] =
      bonusCount > 0
        ? await fillUnique({
            categoryId: bonusCategory(categoryId === "all" ? "history" : categoryId),
            need: bonusCount,
            isBonus: true,
          })
        : [];
    const all = dedupeQuestions([...main, ...bonus]);

    if (main.length < mainCount) {
      throw new Error(`Poucas perguntas únicas na categoria (${main.length}/${mainCount})`);
    }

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
      notice: "Perguntas geradas na hora, sem repetir enunciado na sessão.",
    });
  } catch (err) {
    res.status(500).json({
      error: "start_quiz_failed",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
