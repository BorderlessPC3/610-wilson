import { reportUnlockPricing } from "@qi/config";

export function unlockAmountReais(): number {
  return reportUnlockPricing.fixedReais;
}

export function clampUnlockAmountReais(_value?: number): number {
  return reportUnlockPricing.fixedReais;
}

export function parseUnlockAmountInput(_raw: string): number {
  return reportUnlockPricing.fixedReais;
}

export function formatUnlockAmountBRL(reais: number = reportUnlockPricing.fixedReais): string {
  return reais.toLocaleString("pt-BR", {
    style: "currency",
    currency: reportUnlockPricing.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function isUnlockAmountValid(reais: number): boolean {
  return Number.isFinite(reais) && Math.abs(reais - reportUnlockPricing.fixedReais) < 0.001;
}
