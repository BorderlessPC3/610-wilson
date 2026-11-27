let spent = 0;

export function aiBudgetSafe(cost = 0.01) {
  const budget = Number(process.env.AI_DAILY_BUDGET ?? 5);
  if (spent + cost > budget) {
    throw new Error("AI daily budget exceeded");
  }
  spent += cost;
}

export function resetAiBudgetForTests() {
  spent = 0;
}
