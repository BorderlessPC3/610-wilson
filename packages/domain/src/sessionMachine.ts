import type { SessionStatus } from "@qi/contracts";

const transitions: Record<SessionStatus, SessionStatus[]> = {
  CREATED: ["CATEGORY_IN_PROGRESS", "ABANDONED", "EXPIRED"],
  CATEGORY_IN_PROGRESS: ["BONUS_IN_PROGRESS", "ABANDONED", "EXPIRED"],
  BONUS_IN_PROGRESS: ["COMPLETED", "ABANDONED", "EXPIRED"],
  COMPLETED: [],
  ABANDONED: [],
  EXPIRED: [],
};

export function canTransition(from: SessionStatus, to: SessionStatus): boolean {
  return transitions[from].includes(to);
}

export function transition(from: SessionStatus, to: SessionStatus): SessionStatus {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid session transition ${from} -> ${to}`);
  }
  return to;
}
