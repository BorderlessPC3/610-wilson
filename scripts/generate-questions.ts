import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { categoriesSeed } from "../packages/config/src/index.ts";

const difficulties = ["easy", "medium", "hard"] as const;

type Q = {
  id: string;
  version: number;
  categoryId: string;
  subcategoryId: string;
  language: "pt-BR";
  difficulty: (typeof difficulties)[number];
  question: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
  sources: string[];
  verificationStatus: "needs_review";
  contentHash: string;
  status: "editorial-demo";
};

const banks: Record<string, Array<{ q: string; a: string; wrong: string[]; exp: string }>> = {};

for (const cat of categoriesSeed) {
  banks[cat.id] = Array.from({ length: 12 }, (_, i) => {
    const n = i + 1;
    const correct = `Resposta correta ${cat.name} #${n}`;
    return {
      q: `Em ${cat.name}, qual afirmação melhor descreve o conceito demonstrativo #${n}?`,
      a: correct,
      wrong: [
        `Afirmação incorreta A sobre ${cat.name} #${n}`,
        `Afirmação incorreta B sobre ${cat.name} #${n}`,
        `Afirmação incorreta C sobre ${cat.name} #${n}`,
      ],
      exp: `Explicação editorial-demo para ${cat.name} #${n}: a alternativa correta resume o conceito de forma inequívoca neste banco de demonstração.`,
    };
  });
}

const questions: Q[] = [];
let idx = 0;
for (const cat of categoriesSeed) {
  const items = banks[cat.id]!;
  for (let i = 0; i < 10; i++) {
    const item = items[i]!;
    const difficulty = difficulties[i % 3]!;
    const options = [
      { id: "a", text: item.a },
      { id: "b", text: item.wrong[0]! },
      { id: "c", text: item.wrong[1]! },
      { id: "d", text: item.wrong[2]! },
    ];
    // rotate correct position
    const rot = i % 4;
    const rotated = [...options.slice(rot), ...options.slice(0, rot)].map((o, j) => ({
      id: ["a", "b", "c", "d"][j]!,
      text: o.text,
    }));
    const correctOptionId = rotated.find((o) => o.text === item.a)!.id;
    const id = `q_${cat.id}_${String(i + 1).padStart(2, "0")}`;
    const body = `${item.q}|${rotated.map((o) => o.text).join("|")}|${correctOptionId}`;
    questions.push({
      id,
      version: 1,
      categoryId: cat.id,
      subcategoryId: `${cat.id}-core`,
      language: "pt-BR",
      difficulty,
      question: item.q,
      options: rotated,
      correctOptionId,
      explanation: item.exp,
      sources: [],
      verificationStatus: "needs_review",
      contentHash: createHash("sha256").update(body).digest("hex").slice(0, 16),
      status: "editorial-demo",
    });
    idx += 1;
  }
}

writeFileSync(
  new URL("../tests/fixtures/questions.json", import.meta.url),
  JSON.stringify({ meta: { count: questions.length, status: "editorial-demo" }, questions }, null, 2),
);
console.log(`Generated ${questions.length} questions`);
