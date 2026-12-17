import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "./firebase";

const functions = getFunctions(app, "us-central1");

export type UnlockPixResult = {
  orderId: string;
  paymentId: string;
  status: string;
  amountReais: number;
  pixQrCodeImage?: string;
  pixPayload?: string;
  pixExpirationDate?: string;
  invoiceUrl?: string;
};

export type UnlockPixStatus = {
  status: string;
  paid: boolean;
  sessionId: string;
};

export async function createUnlockPix(input: {
  sessionId: string;
  amountReais: number;
  cpf: string;
}): Promise<UnlockPixResult> {
  const fn = httpsCallable(functions, "createUnlockPix");
  const res = await fn(input);
  return res.data as UnlockPixResult;
}

export async function checkUnlockPix(orderId: string): Promise<UnlockPixStatus> {
  const fn = httpsCallable(functions, "checkUnlockPix");
  const res = await fn({ orderId });
  return res.data as UnlockPixStatus;
}

export async function acceptVip(input: {
  answerSeal: string;
  answers: Array<{ questionId: string; selectedOptionId: string }>;
}): Promise<{ vipAccepted: true; correct: number; alreadyAccepted: boolean }> {
  const fn = httpsCallable(functions, "acceptVip");
  const res = await fn(input);
  return res.data as { vipAccepted: true; correct: number; alreadyAccepted: boolean };
}

export type PixKeyType = "CPF" | "CNPJ" | "EMAIL" | "PHONE" | "EVP";

export async function requestWithdraw(input: {
  amountReais: number;
  pixKeyType: PixKeyType;
  pixKey: string;
}): Promise<{ withdrawalId: string; status: string; balanceReais: number }> {
  const fn = httpsCallable(functions, "requestWithdraw");
  const res = await fn(input);
  return res.data as { withdrawalId: string; status: string; balanceReais: number };
}

export async function createVipBet(input: {
  amountReais: number;
  cpf: string;
  categoryId: string;
}): Promise<UnlockPixResult> {
  const fn = httpsCallable(functions, "createVipBet");
  const res = await fn(input);
  return res.data as UnlockPixResult;
}

export async function settleVipBet(input: {
  orderId: string;
  answerSeal: string;
  answers: Array<{ questionId: string; selectedOptionId: string }>;
}): Promise<{ correct: number; multiplier: number; prizeReais: number; balanceReais: number }> {
  const fn = httpsCallable(functions, "settleVipBetCall");
  const res = await fn(input);
  return res.data as { correct: number; multiplier: number; prizeReais: number; balanceReais: number };
}
