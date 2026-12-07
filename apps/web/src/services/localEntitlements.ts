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

export function setPendingUnlockSession(sessionId: string) {
  localStorage.setItem(PENDING_KEY, sessionId);
}

export function consumePendingUnlockSession(): string | null {
  const id = localStorage.getItem(PENDING_KEY);
  if (id) localStorage.removeItem(PENDING_KEY);
  return id;
}

export function peekPendingUnlockSession(): string | null {
  return localStorage.getItem(PENDING_KEY);
}
