import { createHash } from "crypto";
import { aiBudgetSafe } from "./aiGuard";

export interface QuestionProvider {
  generateBatch(input: { categoryId: string; count: number }): Promise<object[]>;
}

type GeneratedQuestion = {
  categoryId: string;
  language: "pt-BR";
  difficulty: "easy" | "medium" | "hard";
  question: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: string;
  explanation: string;
  sources: string[];
  verificationStatus: "pending" | "needs_review";
  status: "draft";
  contentHash: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  sports: "Esporte",
  politics: "Política",
  math: "Matemática",
  geography: "Geografia",
  history: "História",
};

export class MockQuestionProvider implements QuestionProvider {
  async generateBatch(input: { categoryId: string; count: number }) {
    if (process.env.APP_ENV === "PRODUCTION") {
      throw new Error("MockQuestionProvider blocked in PRODUCTION");
    }
    aiBudgetSafe();
    const count = Math.min(input.count, 20);
    return Array.from({ length: count }, (_, i) => {
      const question = `Pergunta mock ${i + 1} de ${input.categoryId}?`;
      return {
        categoryId: input.categoryId,
        language: "pt-BR",
        difficulty: "medium",
        question,
        options: [
          { id: "a", text: "Opção A" },
          { id: "b", text: "Opção B" },
          { id: "c", text: "Opção C" },
          { id: "d", text: "Opção D" },
        ],
        correctOptionId: "a",
        explanation: "Explicação mock para validação de schema.",
        sources: [],
        verificationStatus: "pending",
        status: "draft",
        contentHash: createHash("sha256").update(question).digest("hex"),
      };
    });
  }
}

function normalizeBatch(raw: unknown, categoryId: string): GeneratedQuestion[] {
  const list = Array.isArray(raw) ? raw : (raw as { questions?: unknown[] })?.questions;
  if (!Array.isArray(list)) throw new Error("OpenAI response missing questions array");

  return list.map((item, index) => {
    const q = item as Record<string, unknown>;
    const question = String(q.question ?? "").trim();
    const difficulty = (["easy", "medium", "hard"].includes(String(q.difficulty))
      ? String(q.difficulty)
      : "medium") as GeneratedQuestion["difficulty"];
    const optionsRaw = Array.isArray(q.options) ? q.options : [];
    const options = ["a", "b", "c", "d"].map((id, i) => {
      const opt = optionsRaw[i] as { id?: string; text?: string } | string | undefined;
      if (typeof opt === "string") return { id, text: opt.trim() };
      return { id, text: String(opt?.text ?? `Opção ${id.toUpperCase()}`).trim() };
    });
    let correctOptionId = String(q.correctOptionId ?? "a").toLowerCase();
    if (!options.some((o) => o.id === correctOptionId)) correctOptionId = "a";
    const explanation = String(q.explanation ?? "").trim() || "Explicação pendente de revisão editorial.";
    if (question.length < 8) {
      throw new Error(`Pergunta inválida no índice ${index}`);
    }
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

export class OpenAIQuestionProvider implements QuestionProvider {
  async generateBatch(input: { categoryId: string; count: number }): Promise<object[]> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY missing");

    const count = Math.min(Math.max(Number(input.count) || 5, 1), 20);
    // Rough estimate: ~$0.01–0.03 per question on mini models
    aiBudgetSafe(0.02 * count);

    const label = CATEGORY_LABELS[input.categoryId] ?? input.categoryId;
    const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";

    const system = [
      "Você é um editor de quizzes intelectuais em português do Brasil.",
      "Gere perguntas objetivas de múltipla escolha com 4 alternativas (a,b,c,d).",
      "Uma única alternativa correta. Evite ambiguidades e pegadinhas ruins.",
      "Responda APENAS JSON válido no formato:",
      '{"questions":[{"difficulty":"easy|medium|hard","question":"...","options":[{"id":"a","text":"..."},{"id":"b","text":"..."},{"id":"c","text":"..."},{"id":"d","text":"..."}],"correctOptionId":"a|b|c|d","explanation":"...","sources":["..."]}]}',
    ].join(" ");

    const user = `Gere ${count} perguntas inéditas de ${label} (categoryId=${input.categoryId}), nível misto, adequadas a um atlas de conhecimento adulto.`;

    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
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

    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`OpenAI HTTP ${resp.status}: ${errText.slice(0, 400)}`);
    }

    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("OpenAI empty content");

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error("OpenAI returned non-JSON content");
    }

    return normalizeBatch(parsed, input.categoryId);
  }
}

export function getQuestionProvider(): QuestionProvider {
  const name = process.env.QUESTION_PROVIDER ?? "mock";
  if (name === "openai") return new OpenAIQuestionProvider();
  return new MockQuestionProvider();
}
