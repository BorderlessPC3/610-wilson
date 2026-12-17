const KEY = "qi.oneshot.v1";

type Store = Record<string, string[]>;

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Store;
  } catch {
    return {};
  }
}

function write(data: Store) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

/** Libera relatório avulso simulado para um usuário (ou guest→user após login). */
export function grantLocalOneShot(ownerKey: string, sessionId: string) {
  const data = read();
  const list = new Set(data[ownerKey] ?? []);
  list.add(sessionId);
  data[ownerKey] = [...list];
  write(data);
}

export function listLocalOneShots(ownerKey: string): string[] {
  return read()[ownerKey] ?? [];
}

export function claimGuestOneShots(userId: string) {
  const data = read();
  const guest = data.guest ?? [];
  if (!guest.length) return;
  const merged = new Set([...(data[userId] ?? []), ...guest]);
  data[userId] = [...merged];
  delete data.guest;
  write(data);
}

const PENDING_KEY = "qi.pendingUnlockSession";
const PENDING_AMOUNT_KEY = "qi.pendingUnlockAmountReais";

export function setPendingUnlockSession(sessionId: string, amountReais?: number) {
  localStorage.setItem(PENDING_KEY, sessionId);
  if (typeof amountReais === "number" && Number.isFinite(amountReais)) {
    localStorage.setItem(PENDING_AMOUNT_KEY, String(amountReais));
  }
}

export function consumePendingUnlockSession(): string | null {
  const id = localStorage.getItem(PENDING_KEY);
  if (id) localStorage.removeItem(PENDING_KEY);
  return id;
}

export function peekPendingUnlockSession(): string | null {
  return localStorage.getItem(PENDING_KEY);
}

export function setPendingUnlockAmountReais(amountReais: number) {
  localStorage.setItem(PENDING_AMOUNT_KEY, String(amountReais));
}

export function peekPendingUnlockAmountReais(): number | null {
  const raw = localStorage.getItem(PENDING_AMOUNT_KEY);
  if (raw == null) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function consumePendingUnlockAmountReais(): number | null {
  const n = peekPendingUnlockAmountReais();
  localStorage.removeItem(PENDING_AMOUNT_KEY);
  return n;
}
