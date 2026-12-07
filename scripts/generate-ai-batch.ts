/**
 * Gera lote de perguntas via OpenAI (usa .env na raiz).
 * Uso: npx tsx scripts/generate-ai-batch.ts history 5
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv(path: string) {
  try {
    const raw = readFileSync(path, "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      if (!process.env[m[1]!]) process.env[m[1]!] = m[2];
    }
  } catch {
    /* ignore */
  }
}

loadEnv(resolve(process.cwd(), ".env"));
loadEnv(resolve(process.cwd(), "functions/.env"));

const categoryId = process.argv[2] ?? "history";
const count = Number(process.argv[3] ?? 5);

async function main() {
  process.env.QUESTION_PROVIDER = "openai";
  // Dynamic import after env load — compile path uses built provider via duplicate logic
  const { OpenAIQuestionProvider } = await import("../functions/src/questions/providers");
  const provider = new OpenAIQuestionProvider();
  console.log(`Gerando ${count} perguntas de ${categoryId}…`);
  const batch = await provider.generateBatch({ categoryId, count });
  const outDir = resolve(process.cwd(), "docs/ai-drafts");
  mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const out = resolve(outDir, `${categoryId}-${stamp}.json`);
  const payload = {
    meta: {
      categoryId,
      count: batch.length,
      model: process.env.OPENAI_MODEL,
      generatedAt: new Date().toISOString(),
      hash: createHash("sha256").update(JSON.stringify(batch)).digest("hex").slice(0, 12),
    },
    questions: batch,
  };
  writeFileSync(out, JSON.stringify(payload, null, 2));
  console.log(`OK · ${batch.length} perguntas → ${out}`);
  console.log("Primeira pergunta:", (batch[0] as { question?: string })?.question);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
