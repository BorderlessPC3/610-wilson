import questionsFixture from "../../../../tests/fixtures/questions.json";
import type { Difficulty } from "@qi/contracts";

export type PrivateQuestion = {
  id: string;
  version: number;
  categoryId: string;
  subcategoryId?: string;
  language: "pt-BR";
  difficulty: Difficulty;
  question: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
  status: string;
};

export type PublicQuestion = Omit<PrivateQuestion, "correctOptionId" | "explanation">;

const all = questionsFixture.questions as PrivateQuestion[];

function toPublic(q: PrivateQuestion): PublicQuestion {
  const { correctOptionId: _c, explanation: _e, ...pub } = q;
  return pub;
}

export function listPublicByCategory(categoryId: string, count: number): PublicQuestion[] {
  return all.filter((q) => q.categoryId === categoryId).slice(0, count).map(toPublic);
}

/** Mistura as categorias oficiais, sem repetir id. */
export function listPublicMixed(count: number): PublicQuestion[] {
  const cats = ["sports", "politics", "math", "geography", "history"];
  const buckets = cats.map((id) => all.filter((q) => q.categoryId === id));
  const picked: PrivateQuestion[] = [];
  let round = 0;
  while (picked.length < count) {
    let added = false;
    for (const bucket of buckets) {
      const q = bucket[round];
      if (!q) continue;
      if (!picked.some((p) => p.id === q.id)) {
        picked.push(q);
        added = true;
      }
      if (picked.length >= count) break;
    }
    if (!added) break;
    round += 1;
  }
  return picked.map(toPublic);
}

export function listBonusPublic(primaryCategoryId: string, count: number): PublicQuestion[] {
  const others = all.filter((q) => q.categoryId !== primaryCategoryId);
  const picked: PrivateQuestion[] = [];
  const seenCats = new Set<string>();
  for (const q of others) {
    if (picked.length >= count) break;
    if (seenCats.has(q.categoryId) && picked.length < count - 1) continue;
    seenCats.add(q.categoryId);
    picked.push(q);
  }
  while (picked.length < count) {
    const q = others[picked.length % others.length]!;
    if (!picked.find((p) => p.id === q.id)) picked.push(q);
    else break;
  }
  return picked.slice(0, count).map(({ correctOptionId: _c, explanation: _e, ...pub }) => pub);
}

export function getPrivateByIds(ids: string[]): PrivateQuestion[] {
  const map = new Map(all.map((q) => [q.id, q]));
  return ids.map((id) => map.get(id)).filter(Boolean) as PrivateQuestion[];
}

export function getPrivate(id: string): PrivateQuestion | undefined {
  return all.find((q) => q.id === id);
}

export function getPublic(id: string): PublicQuestion | undefined {
  const q = getPrivate(id);
  if (!q) return undefined;
  const { correctOptionId: _c, explanation: _e, ...pub } = q;
  return pub;
}
