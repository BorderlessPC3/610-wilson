import { createHash, createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";

export const CATEGORY_LABELS: Record<string, string> = {
  sports: "Esporte",
  politics: "Política",
  math: "Matemática",
  geography: "Geografia",
  history: "História",
};

export const ALLOWED_CATEGORY_IDS = Object.keys(CATEGORY_LABELS);

export type PrivateQ = {
  id: string;
  categoryId: string;
  language: "pt-BR";
  difficulty: "easy" | "medium" | "hard";
  question: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: string;
  explanation: string;
  isBonus: boolean;
};

export type PublicQ = Omit<PrivateQ, "correctOptionId" | "explanation">;

/** Chave estável para detectar pergunta repetida (mesmo enunciado / quase igual). */
export function questionFingerprint(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function significantTokens(text: string): Set<string> {
  const stop = new Set([
    "a",
    "o",
    "os",
    "as",
    "um",
    "uma",
    "de",
    "da",
    "do",
    "das",
    "dos",
    "e",
    "em",
    "no",
    "na",
    "nos",
    "nas",
    "por",
    "para",
    "com",
    "que",
    "qual",
    "quais",
    "quem",
    "foi",
    "sao",
    "ser",
    "seu",
    "sua",
    "seus",
    "suas",
  ]);
  return new Set(
    questionFingerprint(text)
      .split(" ")
      .filter((t) => t.length > 2 && !stop.has(t)),
  );
}

/** Similaridade Jaccard em tokens (pega paráfrases tipo "Copa 2014" repetida). */
export function questionSimilarity(a: string, b: string): number {
  const ta = significantTokens(a);
  const tb = significantTokens(b);
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter += 1;
  const union = ta.size + tb.size - inter;
  return union ? inter / union : 0;
}

/** Remove duplicatas exatas e quase iguais (mantém a primeira). */
export function dedupeQuestions(list: PrivateQ[], similarityThreshold = 0.55): PrivateQ[] {
  const out: PrivateQ[] = [];
  for (const q of list) {
    const key = questionFingerprint(q.question);
    if (!key) continue;
    const isDup = out.some(
      (prev) =>
        questionFingerprint(prev.question) === key ||
        questionSimilarity(prev.question, q.question) >= similarityThreshold,
    );
    if (isDup) continue;
    out.push(q);
  }
  return out;
}

function normalizeBatch(raw: unknown, categoryId: string, isBonus: boolean): PrivateQ[] {
  const list = Array.isArray(raw) ? raw : (raw as { questions?: unknown[] })?.questions;
  if (!Array.isArray(list)) throw new Error("OpenAI response missing questions array");

  const mapped: PrivateQ[] = [];
  list.forEach((item, index) => {
    const q = item as Record<string, unknown>;
    const question = String(q.question ?? "").trim();
    if (question.length < 8) return;
    const difficulty = (["easy", "medium", "hard"].includes(String(q.difficulty))
      ? String(q.difficulty)
      : "medium") as PrivateQ["difficulty"];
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
    mapped.push({
      id: `ai_${categoryId}_${randomUUID().slice(0, 8)}_${index}`,
      categoryId,
      language: "pt-BR" as const,
      difficulty,
      question,
      options,
      correctOptionId,
      explanation,
      isBonus,
    });
  });
  if (!mapped.length) throw new Error("OpenAI não retornou perguntas válidas");
  return dedupeQuestions(mapped);
}

export async function generatePrivateQuestions(input: {
  categoryId: string;
  count: number;
  isBonus?: boolean;
  /** Enunciados já usados nesta sessão (não repetir). */
  avoidQuestions?: string[];
}): Promise<PrivateQ[]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY missing");

  const count = Math.min(Math.max(Number(input.count) || 5, 1), 20);
  const label = CATEGORY_LABELS[input.categoryId] ?? input.categoryId;
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
  const isBonus = Boolean(input.isBonus);
  const avoid = (input.avoidQuestions ?? [])
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 24);

  const system = [
    "Você é um editor de quizzes intelectuais em português do Brasil.",
    "Gere perguntas objetivas de múltipla escolha com 4 alternativas (a,b,c,d).",
    "Uma única alternativa correta. Evite ambiguidades e pegadinhas ruins.",
    "OBRIGATÓRIO: cada pergunta deve ser única — temas, fatos e enunciados diferentes entre si.",
    "Não reformule a mesma pergunta. Não repita o mesmo fato histórico/esportivo com palavras diferentes.",
    "Responda APENAS JSON válido no formato:",
    '{"questions":[{"difficulty":"easy|medium|hard","question":"...","options":[{"id":"a","text":"..."},{"id":"b","text":"..."},{"id":"c","text":"..."},{"id":"d","text":"..."}],"correctOptionId":"a|b|c|d","explanation":"..."}]}',
  ].join(" ");

  const avoidBlock =
    avoid.length > 0
      ? ` NÃO repita nem parafraseie nenhuma destas perguntas já usadas:\n${avoid
          .map((t, i) => `${i + 1}. ${t}`)
          .join("\n")}`
      : "";

  const user = isBonus
    ? `Gere ${count} perguntas bônus ÚNICAS de ${label} (categoryId=${input.categoryId}), nível médio-difícil, em pt-BR. Cada item deve ser claramente de ${label}, com fatos/temas diferentes.${avoidBlock}`
    : `Gere ${count} perguntas inéditas e ÚNICAS estritamente de ${label} (categoryId=${input.categoryId}), nível misto. Todas devem ser sobre ${label} (não misture outras matérias). Assuntos e fatos distintos entre si.${avoidBlock}`;

  const resp = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.95,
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
  const batch = normalizeBatch(JSON.parse(content), input.categoryId, isBonus);
  if (avoid.length === 0) return batch;
  return batch.filter(
    (q) =>
      !avoid.some(
        (prev) =>
          questionFingerprint(prev) === questionFingerprint(q.question) ||
          questionSimilarity(prev, q.question) >= 0.55,
      ),
  );
}

export function toPublic(q: PrivateQ): PublicQ {
  const { correctOptionId: _c, explanation: _e, ...pub } = q;
  return pub;
}

function secretKey(): Buffer {
  const secret = process.env.AI_SESSION_SECRET || process.env.AI_ADMIN_TOKEN || "dev-insecure";
  return createHash("sha256").update(secret).digest();
}

export function sealPrivates(questions: PrivateQ[]): string {
  const payload = JSON.stringify(
    questions.map((q) => ({
      id: q.id,
      categoryId: q.categoryId,
      difficulty: q.difficulty,
      question: q.question,
      correctOptionId: q.correctOptionId,
      explanation: q.explanation,
      isBonus: q.isBonus,
    })),
  );
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey(), iv);
  const enc = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64url");
}

export function unsealPrivates(token: string): Array<{
  id: string;
  categoryId: string;
  difficulty: PrivateQ["difficulty"];
  question: string;
  correctOptionId: string;
  explanation: string;
  isBonus: boolean;
}> {
  const buf = Buffer.from(token, "base64url");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const enc = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", secretKey(), iv);
  decipher.setAuthTag(tag);
  const json = Buffer.concat([decipher.update(enc), decipher.final()]).toString("utf8");
  return JSON.parse(json);
}
