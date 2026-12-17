import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { createPixTransfer, type PixKeyType } from "./asaas";
import { isValidCpf, onlyDigits } from "./unlockPix";

export const MIN_WITHDRAW_REAIS = 20;

const KEY_TYPES: PixKeyType[] = ["CPF", "CNPJ", "EMAIL", "PHONE", "EVP"];

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export function normalizePixKey(type: PixKeyType, raw: string): string {
  const value = String(raw ?? "").trim();
  if (type === "CPF") {
    const cpf = onlyDigits(value);
    if (!isValidCpf(cpf)) throw new Error("CPF da chave Pix inválido");
    return cpf;
  }
  if (type === "CNPJ") {
    const cnpj = onlyDigits(value);
    if (cnpj.length !== 14) throw new Error("CNPJ da chave Pix inválido");
    return cnpj;
  }
  if (type === "EMAIL") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error("E-mail da chave Pix inválido");
    return value.toLowerCase();
  }
  if (type === "PHONE") {
    const digits = onlyDigits(value);
    if (digits.length < 10 || digits.length > 13) throw new Error("Telefone da chave Pix inválido");
    return digits.length <= 11 ? `+55${digits}` : `+${digits}`;
  }
  if (value.length < 32) throw new Error("Chave aleatória Pix inválida");
  return value;
}

type RefundReason = "transfer_failed" | "transfer_cancelled" | "request_error";

async function refundWithdrawal(withdrawalId: string, reason: RefundReason, detail?: string) {
  const db = getFirestore();
  const ref = db.collection("withdrawals").doc(withdrawalId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const w = snap.data()!;
    if (w.refunded === true || w.status === "DONE") return;
    const userRef = db.collection("users").doc(String(w.userId));
    const userSnap = await tx.get(userRef);
    const balance = Number(userSnap.data()?.vipBalanceReais ?? 0);
    tx.set(
      userRef,
      { vipBalanceReais: roundMoney(balance + Number(w.amountReais)), updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    tx.update(ref, {
      refunded: true,
      status: "FAILED",
      failReason: detail ?? reason,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}

export async function requestVipWithdraw(input: {
  userId: string;
  amountReais: number;
  pixKeyType: string;
  pixKey: string;
}): Promise<{ withdrawalId: string; status: string; balanceReais: number }> {
  const type = String(input.pixKeyType).toUpperCase() as PixKeyType;
  if (!KEY_TYPES.includes(type)) throw new Error("Tipo de chave Pix inválido");
  const pixKey = normalizePixKey(type, input.pixKey);
  const amountReais = roundMoney(Number(input.amountReais));
  if (!Number.isFinite(amountReais) || amountReais < MIN_WITHDRAW_REAIS) {
    throw new Error(`O saque mínimo é R$ ${MIN_WITHDRAW_REAIS}`);
  }

  const db = getFirestore();
  const userRef = db.collection("users").doc(input.userId);
  const withdrawalRef = db.collection("withdrawals").doc();
  let balanceAfter = 0;

  // Reserva o valor antes de chamar a Asaas: evita saque duplo em cliques seguidos.
  await db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    if (userSnap.data()?.vipAccepted !== true) throw new Error("Área VIP ainda não liberada");
    const balance = Number(userSnap.data()?.vipBalanceReais ?? 0);
    if (amountReais > balance) throw new Error("Saldo VIP insuficiente");
    balanceAfter = roundMoney(balance - amountReais);
    tx.set(userRef, { vipBalanceReais: balanceAfter, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    tx.set(withdrawalRef, {
      userId: input.userId,
      amountReais,
      pixKeyType: type,
      pixKeyMasked: maskKey(type, pixKey),
      status: "REQUESTED",
      refunded: false,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  let transfer;
  try {
    transfer = await createPixTransfer({
      valueReais: amountReais,
      pixKey,
      pixKeyType: type,
      externalReference: `withdraw_${withdrawalRef.id}`,
      description: "Saque Área VIP PureQuiz",
    });
  } catch (err) {
    // A Asaas não criou a transferência: devolve o saldo reservado.
    const msg = err instanceof Error ? err.message : String(err);
    await refundWithdrawal(withdrawalRef.id, "request_error", msg.slice(0, 200));
    throw new Error(msg);
  }

  const status = String(transfer.status ?? "PENDING").toUpperCase();
  await withdrawalRef.update({
    asaasTransferId: transfer.id,
    status,
    updatedAt: FieldValue.serverTimestamp(),
  });
  if (status === "FAILED" || status === "CANCELLED") {
    await refundWithdrawal(withdrawalRef.id, "transfer_failed", transfer.failReason);
    throw new Error(transfer.failReason || "A Asaas recusou o saque");
  }
  return { withdrawalId: withdrawalRef.id, status, balanceReais: balanceAfter };
}

function maskKey(type: PixKeyType, key: string): string {
  if (type === "EMAIL") {
    const [user = "", domain = ""] = key.split("@");
    return `${user.slice(0, 2)}***@${domain}`;
  }
  return `${key.slice(0, 3)}***${key.slice(-2)}`;
}

/** Webhook Asaas TRANSFER_*: fecha o saque ou devolve o saldo se falhou. */
export async function applyTransferWebhook(input: {
  transferId: string;
  status: string;
  failReason?: string;
}): Promise<{ ok: boolean }> {
  const db = getFirestore();
  const q = await db
    .collection("withdrawals")
    .where("asaasTransferId", "==", input.transferId)
    .limit(1)
    .get();
  if (q.empty) return { ok: false };
  const doc = q.docs[0]!;
  const status = input.status.toUpperCase();
  if (status === "FAILED" || status === "CANCELLED") {
    await refundWithdrawal(doc.id, "transfer_failed", input.failReason);
    return { ok: true };
  }
  await doc.ref.update({ status, updatedAt: FieldValue.serverTimestamp() });
  return { ok: true };
}
