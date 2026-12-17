import { FieldValue, getFirestore } from "firebase-admin/firestore";
import {
  createAsaasCustomer,
  createPixPayment,
  getAsaasPayment,
  getPixQrCode,
  isPaidStatus,
} from "./asaas";

/** Preço fixo do relatório do primeiro quiz. */
const FIXED_REAIS = 7.9;

export function clampAmountReais(_value?: number): number {
  return FIXED_REAIS;
}

export function onlyDigits(value: string): string {
  return String(value ?? "").replace(/\D/g, "");
}

/** Validação básica de CPF (dígitos verificadores). */
export function isValidCpf(cpfRaw: string): boolean {
  const cpf = onlyDigits(cpfRaw);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1+$/.test(cpf)) return false;
  const calc = (base: string, factor: number) => {
    let sum = 0;
    for (let i = 0; i < base.length; i += 1) {
      sum += Number(base[i]) * (factor - i);
    }
    const mod = (sum * 10) % 11;
    return mod === 10 ? 0 : mod;
  };
  const d1 = calc(cpf.slice(0, 9), 10);
  const d2 = calc(cpf.slice(0, 10), 11);
  return d1 === Number(cpf[9]) && d2 === Number(cpf[10]);
}

async function grantOneShot(userId: string, sessionId: string) {
  const db = getFirestore();
  const entRef = db.collection("entitlements").doc(userId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(entRef);
    const oneShot = new Set<string>(
      snap.exists ? (snap.data()?.oneShotSessionIds as string[] | undefined) ?? [] : [],
    );
    oneShot.add(sessionId);
    tx.set(
      entRef,
      {
        userId,
        premiumActive: snap.exists ? Boolean(snap.data()?.premiumActive) : false,
        oneShotSessionIds: Array.from(oneShot),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  });
}

export async function createUnlockPixOrder(input: {
  userId: string;
  email: string;
  displayName: string;
  sessionId: string;
  amountReais: number;
  cpf: string;
}): Promise<{
  orderId: string;
  paymentId: string;
  status: string;
  amountReais: number;
  pixQrCodeImage?: string;
  pixPayload?: string;
  pixExpirationDate?: string;
  invoiceUrl?: string;
}> {
  const db = getFirestore();
  const amountReais = clampAmountReais(input.amountReais);
  const cpf = onlyDigits(input.cpf);
  if (!isValidCpf(cpf)) throw new Error("CPF inválido");
  if (!input.sessionId.trim()) throw new Error("sessionId obrigatório");

  const userRef = db.collection("users").doc(input.userId);
  const userSnap = await userRef.get();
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
  const externalReference = `qi_${input.userId}_${input.sessionId}_${orderRef.id}`.slice(0, 100);

  const payment = await createPixPayment({
    customerId,
    valueReais: amountReais,
    externalReference,
    description: `PureQuiz · relatório da sessão ${input.sessionId.slice(0, 8)}`,
  });
  const paymentId = String(payment.id ?? "").trim();
  if (!paymentId) throw new Error("Asaas não retornou id do pagamento");

  const pix = await getPixQrCode(paymentId);

  await orderRef.set({
    userId: input.userId,
    sessionId: input.sessionId,
    productId: "report_oneshot",
    amountReais,
    amountCents: Math.round(amountReais * 100),
    currency: "BRL",
    provider: "asaas",
    status: "PENDING",
    asaasPaymentId: paymentId,
    asaasCustomerId: customerId,
    externalReference,
    pixPayload: pix.payload ?? null,
    pixQrCodeImage: pix.encodedImage ?? null,
    pixExpirationDate: pix.expirationDate ?? null,
    invoiceUrl: payment.invoiceUrl ?? null,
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
    pixExpirationDate: pix.expirationDate,
    invoiceUrl: payment.invoiceUrl,
  };
}

export async function syncUnlockOrderStatus(input: {
  userId: string;
  orderId: string;
}): Promise<{ status: string; paid: boolean; sessionId: string }> {
  const db = getFirestore();
  const ref = db.collection("orders").doc(input.orderId);
  const snap = await ref.get();
  if (!snap.exists) throw new Error("Pedido não encontrado");
  const data = snap.data()!;
  if (data.userId !== input.userId) throw new Error("Pedido de outro usuário");

  const sessionId = String(data.sessionId);
  if (data.status === "PAID") {
    return { status: "PAID", paid: true, sessionId };
  }

  const paymentId = String(data.asaasPaymentId ?? "");
  if (!paymentId) throw new Error("Pedido sem paymentId");

  const payment = await getAsaasPayment(paymentId);
  if (isPaidStatus(payment.status)) {
    await markOrderPaid({
      orderId: input.orderId,
      userId: input.userId,
      sessionId,
      paymentId,
      eventName: "poll",
      rawStatus: payment.status ?? "RECEIVED",
    });
    return { status: "PAID", paid: true, sessionId };
  }

  return { status: String(data.status ?? "PENDING"), paid: false, sessionId };
}

export async function markOrderPaid(input: {
  orderId?: string;
  paymentId: string;
  userId?: string;
  sessionId?: string;
  eventName: string;
  rawStatus: string;
}): Promise<{ ok: boolean; orderId?: string }> {
  const db = getFirestore();
  let orderId = input.orderId;
  let userId = input.userId;
  let sessionId = input.sessionId;

  if (!orderId) {
    const q = await db
      .collection("orders")
      .where("asaasPaymentId", "==", input.paymentId)
      .limit(1)
      .get();
    if (q.empty) return { ok: false };
    orderId = q.docs[0]!.id;
    const d = q.docs[0]!.data();
    userId = String(d.userId);
    sessionId = String(d.sessionId);
  }

  if (!userId || !orderId) return { ok: false };
  if (!sessionId || sessionId === "null" || sessionId === "undefined") sessionId = "";

  const ref = db.collection("orders").doc(orderId);
  const eventRef = db.collection("paymentEvents").doc(`asaas_${input.paymentId}_${input.eventName}`);

  await db.runTransaction(async (tx) => {
    const orderSnap = await tx.get(ref);
    if (!orderSnap.exists) return;
    const already = orderSnap.data()?.status === "PAID";
    if (!already) {
      tx.update(ref, {
        status: "PAID",
        paidAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        asaasStatus: input.rawStatus,
      });
    }
    tx.set(
      eventRef,
      {
        id: eventRef.id,
        type: "payment.approved",
        provider: "asaas",
        paymentId: input.paymentId,
        orderId,
        userId,
        sessionId,
        eventName: input.eventName,
        status: input.rawStatus,
        processedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  });

  if (sessionId) await grantOneShot(userId, sessionId);
  return { ok: true, orderId };
}
