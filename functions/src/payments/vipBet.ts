import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { createAsaasCustomer, createPixPayment, getPixQrCode } from "./asaas";
import { isValidCpf, onlyDigits } from "./unlockPix";
import { ALLOWED_CATEGORY_IDS, unsealPrivates } from "../questions/openaiQuiz";

const MIN_BET = 20;
const MAX_BET = 120;

function normalizeBetCategory(raw: string): string {
  const id = String(raw ?? "").trim();
  if (id === "all" || ALLOWED_CATEGORY_IDS.includes(id)) return id;
  throw new Error("Escolha a categoria da aposta");
}

export function clampBetReais(value: number): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return MIN_BET;
  return Math.min(MAX_BET, Math.max(MIN_BET, n));
}

export function multiplierForCorrect(correct: number): number {
  if (correct >= 10) return 10;
  if (correct === 9) return 5;
  if (correct === 8) return 3;
  return 0;
}

function countCorrect(
  seal: string,
  answers: Array<{ questionId: string; selectedOptionId: string }>,
): number {
  const privates = unsealPrivates(seal);
  const byId = new Map(privates.map((q) => [q.id, q]));
  let correct = 0;
  for (const a of answers) {
    const q = byId.get(a.questionId);
    if (q && a.selectedOptionId === q.correctOptionId) correct += 1;
  }
  return correct;
}

export async function acceptVipInvite(input: {
  userId: string;
  answerSeal: string;
  answers: Array<{ questionId: string; selectedOptionId: string }>;
}): Promise<{ vipAccepted: true; correct: number; alreadyAccepted: boolean }> {
  const correct = countCorrect(input.answerSeal, input.answers);
  if (correct < 8) throw new Error("É preciso 8 acertos para entrar na Área VIP");
  const ref = getFirestore().collection("users").doc(input.userId);
  const alreadyAccepted = (await ref.get()).data()?.vipAccepted === true;
  if (!alreadyAccepted) {
    await ref.set(
      { vipAccepted: true, vipDeclined: false, vipSince: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
  }
  return { vipAccepted: true, correct, alreadyAccepted };
}

export async function createVipBetOrder(input: {
  userId: string;
  email: string;
  displayName: string;
  amountReais: number;
  cpf: string;
  categoryId: string;
}): Promise<{
  orderId: string;
  paymentId: string;
  status: string;
  amountReais: number;
  pixQrCodeImage?: string;
  pixPayload?: string;
}> {
  const db = getFirestore();
  const userRef = db.collection("users").doc(input.userId);
  const userSnap = await userRef.get();
  if (userSnap.data()?.vipAccepted !== true) {
    throw new Error("Área VIP ainda não liberada");
  }

  const amountReais = clampBetReais(input.amountReais);
  if (amountReais < MIN_BET || amountReais > MAX_BET) {
    throw new Error("A aposta fica entre 20 e 120 reais");
  }
  const cpf = onlyDigits(input.cpf);
  if (!isValidCpf(cpf)) throw new Error("CPF inválido");
  const categoryId = normalizeBetCategory(input.categoryId);

  let customerId = String(userSnap.data()?.asaasCustomerId ?? "");
  if (!customerId) {
    const customer = await createAsaasCustomer({
      name: input.displayName || input.email.split("@")[0] || "Cliente PureQuiz",
      email: input.email,
      cpfCnpj: cpf,
    });
    customerId = customer.id;
    await userRef.set(
      { asaasCustomerId: customerId, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
  }

  const orderRef = db.collection("orders").doc();
  const externalReference = `vip_${input.userId}_${orderRef.id}`.slice(0, 100);
  const payment = await createPixPayment({
    customerId,
    valueReais: amountReais,
    externalReference,
    description: `PureQuiz · aposta Área VIP R$ ${amountReais} · ${categoryId}`,
  });
  const paymentId = String(payment.id ?? "").trim();
  if (!paymentId) throw new Error("Asaas não retornou id do pagamento");
  const pix = await getPixQrCode(paymentId);

  await orderRef.set({
    userId: input.userId,
    sessionId: null,
    productId: "vip_bet",
    categoryId,
    amountReais,
    amountCents: Math.round(amountReais * 100),
    currency: "BRL",
    provider: "asaas",
    status: "PENDING",
    settled: false,
    asaasPaymentId: paymentId,
    asaasCustomerId: customerId,
    externalReference,
    pixPayload: pix.payload ?? null,
    pixQrCodeImage: pix.encodedImage ?? null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return {
    orderId: orderRef.id,
    paymentId,
    status: "PENDING",
    amountReais,
    pixQrCodeImage: pix.encodedImage,
    pixPayload: pix.payload,
  };
}

export async function settleVipBet(input: {
  userId: string;
  orderId: string;
  answerSeal: string;
  answers: Array<{ questionId: string; selectedOptionId: string }>;
}): Promise<{ correct: number; multiplier: number; prizeReais: number; balanceReais: number }> {
  const db = getFirestore();
  const orderRef = db.collection("orders").doc(input.orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) throw new Error("Aposta não encontrada");
  const order = orderSnap.data()!;
  if (order.userId !== input.userId) throw new Error("Aposta de outro usuário");
  if (order.productId !== "vip_bet") throw new Error("Pedido não é aposta VIP");
  if (order.status !== "PAID") throw new Error("Pix da aposta ainda não confirmou");

  const correct = countCorrect(input.answerSeal, input.answers);
  const multiplier = multiplierForCorrect(correct);
  const amount = Number(order.amountReais) || 0;
  const prizeReais = Math.round(amount * multiplier * 100) / 100;

  if (order.settled === true) {
    const user = await db.collection("users").doc(input.userId).get();
    return {
      correct: Number(order.correctCount ?? correct),
      multiplier: Number(order.multiplier ?? multiplier),
      prizeReais: Number(order.prizeReais ?? prizeReais),
      balanceReais: Number(user.data()?.vipBalanceReais ?? 0),
    };
  }

  const userRef = db.collection("users").doc(input.userId);
  let balanceReais = 0;
  await db.runTransaction(async (tx) => {
    const fresh = await tx.get(orderRef);
    const userSnap = await tx.get(userRef);
    if (fresh.data()?.settled === true) {
      balanceReais = Number(userSnap.data()?.vipBalanceReais ?? 0);
      return;
    }
    const next = Math.round((Number(userSnap.data()?.vipBalanceReais ?? 0) + prizeReais) * 100) / 100;
    balanceReais = next;
    tx.update(orderRef, {
      settled: true,
      correctCount: correct,
      multiplier,
      prizeReais,
      updatedAt: FieldValue.serverTimestamp(),
    });
    tx.set(
      userRef,
      { vipBalanceReais: next, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
  });

  return { correct, multiplier, prizeReais, balanceReais };
}
