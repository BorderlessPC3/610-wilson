const KEY = "qi.sub8Attempts.v1";
const SEEN = "qi.sub8Seen.v1";
const THRESHOLD = 10;

function readCount(): number {
  const n = Number(localStorage.getItem(KEY) ?? "0");
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function seenIds(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN) ?? "[]") as string[];
    return new Set(raw);
  } catch {
    return new Set();
  }
}

/** Depois de 10 relatórios com menos de 8 acertos, a próxima rodada pede perguntas fáceis. */
export function shouldEaseQuestions(): boolean {
  return readCount() >= THRESHOLD;
}

export function noteQuizScore(sessionId: string, correct: number) {
  if (!sessionId) return;
  const seen = seenIds();
  if (seen.has(sessionId)) return;
  seen.add(sessionId);
  localStorage.setItem(SEEN, JSON.stringify([...seen].slice(-80)));
  if (correct >= 8) {
    localStorage.setItem(KEY, "0");
    return;
  }
  localStorage.setItem(KEY, String(readCount() + 1));
}
