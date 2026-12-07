import { createHash } from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";

const CATEGORY_LABELS: Record<string, string> = {
  sports: "Esporte",
  politics: "Política",
  math: "Matemática",
  geography: "Geografia",
  history: "História",
};

function unauthorized(res: VercelResponse) {
  return res.status(401).json({ error: "unauthorized" });
}

function normalizeBatch(raw: unknown, categoryId: string) {
  const list = Array.isArray(raw) ? raw : (raw as { questions?: unknown[] })?.questions;
  if (!Array.isArray(list)) throw new Error("OpenAI response missing questions array");

  return list.map((item, index) => {
    const q = item as Record<string, unknown>;
    const question = String(q.question ?? "").trim();
    const difficulty = (["easy", "medium", "hard"].includes(String(q.difficulty))
      ? String(q.difficulty)
      : "medium") as "easy" | "medium" | "hard";
    const optionsRaw = Array.isArray(q.options) ? q.options : [];
    const options = ["a", "b", "c", "d"].map((id, i) => {
      const opt = optionsRaw[i] as { id?: string; text?: string } | string | undefined;
      if (typeof opt === "string") return { id, text: opt.trim() };
      return { id, text: String(opt?.text ?? `Opção ${id.toUpperCase()}`).trim() };
    });
    let correctOptionId = String(q.correctOptionId ?? "a").toLowerCase();
    if (!options.some((o) => o.id === correctOptionId)) correctOptionId = "a";
    const explanation =
      String(q.explanation ?? "").trim() || "Explicação pendente de revisão editorial.";
    if (question.length < 8) throw new Error(`Pergunta inválida no índice ${index}`);
    return {
      categoryId,
      language: "pt-BR" as const,
      difficulty,
      question,
      options,
      correctOptionId,
      explanation,
      sources: Array.isArray(q.sources) ? q.sources.map(String) : [],
      verificationStatus: "needs_review" as const,
      status: "draft" as const,
      contentHash: createHash("sha256").update(`${categoryId}|${question}`).digest("hex"),
    };
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const adminToken = process.env.AI_ADMIN_TOKEN ?? "";
  const headerToken =
    (req.headers["x-admin-token"] as string | undefined) ||
    (req.headers.authorization?.replace(/^Bearer\s+/i, "") ?? "");
  if (!adminToken || headerToken !== adminToken) {
    unauthorized(res);
    return;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "OPENAI_API_KEY missing" });
    return;
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body ?? {};
  const categoryId = String(body.categoryId ?? "history");
  const count = Math.min(Math.max(Number(body.count ?? 5) || 5, 1), 20);
  const label = CATEGORY_LABELS[categoryId] ?? categoryId;
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

  const system = [
    "Você é um editor de quizzes intelectuais em português do Brasil.",
    "Gere perguntas objetivas de múltipla escolha com 4 alternativas (a,b,c,d).",
    "Uma única alternativa correta. Evite ambiguidades e pegadinhas ruins.",
    "Responda APENAS JSON válido no formato:",
    '{"questions":[{"difficulty":"easy|medium|hard","question":"...","options":[{"id":"a","text":"..."},{"id":"b","text":"..."},{"id":"c","text":"..."},{"id":"d","text":"..."}],"correctOptionId":"a|b|c|d","explanation":"...","sources":["..."]}]}',
  ].join(" ");

  const user = `Gere ${count} perguntas inéditas de ${label} (categoryId=${categoryId}), nível misto, adequadas a um atlas de conhecimento adulto.`;

  try {
    const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });

    if (!openaiRes.ok) {
      const errText = await openaiRes.text();
      res.status(502).json({ error: "openai_error", detail: errText.slice(0, 400) });
      return;
    }

    const data = (await openaiRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      res.status(502).json({ error: "openai_empty" });
      return;
    }

    const parsed = JSON.parse(content);
    const batch = normalizeBatch(parsed, categoryId);
    res.status(200).json({
      provider: "openai",
      model,
      count: batch.length,
      notice: "Lote gerado via Vercel + OpenAI. Status draft · revisar antes de publicar.",
      questions: batch,
    });
  } catch (err) {
    res.status(500).json({
      error: "generate_failed",
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}
