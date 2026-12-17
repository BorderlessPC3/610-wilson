import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { defineSecret, defineString } from "firebase-functions/params";
import { onCall, onRequest, HttpsError } from "firebase-functions/v2/https";
import { verifyMockSignature, type MockPaymentEvent } from "./payments/mockProvider";
import {
  createUnlockPixOrder,
  markOrderPaid,
  syncUnlockOrderStatus,
} from "./payments/unlockPix";
import {
  acceptVipInvite,
  createVipBetOrder,
  settleVipBet,
} from "./payments/vipBet";
import { applyTransferWebhook, requestVipWithdraw } from "./payments/withdraw";
import { getAsaasWebhookToken, isPaidStatus } from "./payments/asaas";
import {
  handleGenerateQuestions,
  handleScoreQuiz,
  handleStartQuiz,
} from "./questions/httpQuizAi";
import { getQuestionProvider } from "./questions/providers";
import { scoreSession, transition, type AnswerRecord } from "./scoringLocal";

initializeApp();
const db = getFirestore();

const openaiApiKey = defineSecret("OPENAI_API_KEY");
const aiSessionSecret = defineSecret("AI_SESSION_SECRET");
const aiAdminToken = defineSecret("AI_ADMIN_TOKEN");
const asaasApiKey = defineSecret("ASAAS_API_KEY");
const asaasWebhookToken = defineSecret("ASAAS_WEBHOOK_TOKEN");
const openaiModel = defineString("OPENAI_MODEL", { default: "gpt-4.1-mini" });
const asaasApiUrl = defineString("ASAAS_API_URL", {
  default: "https://api.asaas.com/v3",
});

const aiHttpOpts = {
  region: "us-central1" as const,
  timeoutSeconds: 180,
  memory: "512MiB" as const,
  cors: true,
  secrets: [openaiApiKey, aiSessionSecret, aiAdminToken],
};

function applyAiEnv() {
  process.env.OPENAI_API_KEY = openaiApiKey.value();
  process.env.AI_SESSION_SECRET = aiSessionSecret.value();
  process.env.AI_ADMIN_TOKEN = aiAdminToken.value();
  process.env.OPENAI_MODEL = openaiModel.value();
  process.env.QUESTION_PROVIDER = "openai";
}

/** POST /api/start-quiz (via Hosting rewrite) · gera 12 perguntas com OpenAI. */
export const startQuiz = onRequest(aiHttpOpts, async (req, res) => {
  applyAiEnv();
  await handleStartQuiz(req, res);
});

/** POST /api/score-quiz · abre o seal e pontua. */
export const scoreQuiz = onRequest(aiHttpOpts, async (req, res) => {
  applyAiEnv();
  await handleScoreQuiz(req, res);
});

/** POST /api/generate-questions · admin com X-Admin-Token. */
export const generateQuestions = onRequest(aiHttpOpts, async (req, res) => {
  applyAiEnv();
  await handleGenerateQuestions(req, res);
});

const MAIN_Q = 10;
const BONUS_Q = 5;

function requireAuth(uid?: string): string {
  if (!uid) throw new HttpsError("unauthenticated", "Login necessário");
  return uid;
}

export const createQuizSession = onCall(async (request) => {
  const uid = requireAuth(request.auth?.uid);
  const categoryId = String(request.data.categoryId ?? "");
  if (!categoryId) throw new HttpsError("invalid-argument", "categoryId obrigatório");

  const snap = await db
    .collection("questionsPublic")
    .where("categoryId", "==", categoryId)
    .limit(MAIN_Q)
    .get();

  if (snap.size < MAIN_Q) {
    throw new HttpsError("failed-precondition", "Perguntas insuficientes");
  }

  const mainQuestionIds = snap.docs.map((d) => d.id);
  const bonusSnap = await db.collection("questionsPublic").limit(80).get();
  const bonusQuestionIds = bonusSnap.docs
    .filter((d) => d.data().categoryId !== categoryId)
    .slice(0, BONUS_Q)
    .map((d) => d.id);

  const ref = db.collection("quizSessions").doc();
  await ref.set({
    userId: uid,
    categoryId,
    status: "CATEGORY_IN_PROGRESS",
    mainQuestionIds,
    bonusQuestionIds,
    answers: [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { sessionId: ref.id };
});

export const submitAnswer = onCall(async (request) => {
  const uid = requireAuth(request.auth?.uid);
  const sessionId = String(request.data.sessionId ?? "");
  const selectedOptionId = String(request.data.selectedOptionId ?? "");
  const ref = db.collection("quizSessions").doc(sessionId);
  await db.runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists) throw new HttpsError("not-found", "Sessão inexistente");
    const data = doc.data()!;
    if (data.userId !== uid) throw new HttpsError("permission-denied", "Sessão de outro usuário");
    if (data.status === "COMPLETED") throw new HttpsError("failed-precondition", "Sessão concluída");

    const answers = [
      ...(data.answers as Array<{ questionId: string; selectedOptionId: string; isBonus: boolean }>),
    ];
    const isBonus = data.status === "BONUS_IN_PROGRESS";
    const queue = isBonus
      ? answers.filter((a) => a.isBonus).length
      : answers.filter((a) => !a.isBonus).length;
    const pool = isBonus ? data.bonusQuestionIds : data.mainQuestionIds;
    const questionId = pool[queue] as string | undefined;
    if (!questionId) throw new HttpsError("failed-precondition", "Sem pergunta atual");
    if (answers.some((a) => a.questionId === questionId)) {
      throw new HttpsError("already-exists", "Resposta duplicada");
    }
    answers.push({ questionId, selectedOptionId, isBonus });

    let status = data.status as import("./scoringLocal").SessionStatus;
    if (!isBonus && answers.filter((a) => !a.isBonus).length >= data.mainQuestionIds.length) {
      status = transition("CATEGORY_IN_PROGRESS", "BONUS_IN_PROGRESS");
    }
    if (isBonus && answers.filter((a) => a.isBonus).length >= data.bonusQuestionIds.length) {
      status = transition("BONUS_IN_PROGRESS", "COMPLETED");
    }
    tx.update(ref, { answers, status, updatedAt: FieldValue.serverTimestamp() });
  });
  return { ok: true };
});

export const completeQuizSession = onCall(async (request) => {
  const uid = requireAuth(request.auth?.uid);
  const sessionId = String(request.data.sessionId ?? "");
  const ref = db.collection("quizSessions").doc(sessionId);
  const doc = await ref.get();
  if (!doc.exists) throw new HttpsError("not-found", "Sessão inexistente");
  const data = doc.data()!;
  if (data.userId !== uid) throw new HttpsError("permission-denied", "Negado");
  if (data.status !== "COMPLETED") throw new HttpsError("failed-precondition", "Ainda em andamento");

  const answerDocs = data.answers as Array<{
    questionId: string;
    selectedOptionId: string;
    isBonus: boolean;
  }>;
  const records: AnswerRecord[] = [];
  for (const a of answerDocs) {
    const q = await db.collection("questionsPrivate").doc(a.questionId).get();
    if (!q.exists) continue;
    const qd = q.data()!;
    records.push({
      questionId: a.questionId,
      categoryId: qd.categoryId,
      difficulty: qd.difficulty,
      selectedOptionId: a.selectedOptionId,
      correctOptionId: qd.correctOptionId,
      isBonus: a.isBonus,
    });
  }
  const result = scoreSession(records, data.categoryId);
  await db.collection("sessionResultsPrivate").doc(sessionId).set({
    userId: uid,
    sessionId,
    result,
    createdAt: FieldValue.serverTimestamp(),
  });
  return { completed: true };
});

export const getProtectedReport = onCall(async (request) => {
  const uid = requireAuth(request.auth?.uid);
  const sessionId = String(request.data.sessionId ?? "");
  const ent = await db.collection("entitlements").doc(uid).get();
  const premium = ent.exists && ent.data()?.premiumActive === true;
  const oneShot = ent.exists && (ent.data()?.oneShotSessionIds ?? []).includes(sessionId);
  if (!premium && !oneShot) {
    throw new HttpsError("permission-denied", "Sem entitlement");
  }
  const result = await db.collection("sessionResultsPrivate").doc(sessionId).get();
  if (!result.exists || result.data()?.userId !== uid) {
    throw new HttpsError("not-found", "Relatório indisponível");
  }
  return result.data();
});

export const handlePaymentWebhook = onRequest(async (req, res) => {
  try {
    if (process.env.APP_ENV === "PRODUCTION" && process.env.PAYMENT_PROVIDER === "mock") {
      res.status(500).send("mock blocked");
      return;
    }
    const event = req.body as MockPaymentEvent;
    if (!verifyMockSignature(event)) {
      res.status(401).send("invalid signature");
      return;
    }
    const eventRef = db.collection("paymentEvents").doc(event.id);
    const existing = await eventRef.get();
    if (existing.exists) {
      res.json({ ok: true, deduped: true });
      return;
    }
    await eventRef.set({ ...event, processedAt: FieldValue.serverTimestamp() });

    if (event.type === "payment.approved") {
      const entRef = db.collection("entitlements").doc(event.userId);
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(entRef);
        const oneShot = new Set<string>(snap.exists ? snap.data()?.oneShotSessionIds ?? [] : []);
        if (event.sessionId) oneShot.add(event.sessionId);
        const premiumActive =
          event.productId.startsWith("premium_") ||
          (snap.exists && snap.data()?.premiumActive === true);
        tx.set(
          entRef,
          {
            userId: event.userId,
            premiumActive,
            oneShotSessionIds: Array.from(oneShot),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true },
        );
      });
    }
    if (event.type === "payment.refunded" || event.type === "subscription.expired") {
      await db.collection("entitlements").doc(event.userId).set(
        {
          premiumActive: false,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "webhook_failed" });
  }
});

export const generateQuestionBatch = onCall(async (request) => {
  requireAuth(request.auth?.uid);
  const token = await getAuth().getUser(request.auth!.uid);
  if (token.customClaims?.admin !== true) {
    throw new HttpsError("permission-denied", "Admin only");
  }
  const provider = getQuestionProvider();
  const batch = await provider.generateBatch({
    categoryId: String(request.data.categoryId ?? "history"),
    count: Number(request.data.count ?? 5),
  });
  const providerName = process.env.QUESTION_PROVIDER ?? "mock";
  return {
    batch,
    provider: providerName,
    notice:
      providerName === "openai"
        ? "Lote gerado via OpenAI. Status draft · precisa revisão editorial antes de publicar."
        : "AI generation pipeline mock/contract only",
  };
});

export const getSessionSummary = onCall(async (request) => {
  const uid = requireAuth(request.auth?.uid);
  const sessionId = String(request.data.sessionId ?? "");
  const doc = await db.collection("quizSessions").doc(sessionId).get();
  if (!doc.exists || doc.data()?.userId !== uid) {
    throw new HttpsError("not-found", "Sessão");
  }
  const data = doc.data()!;
  return {
    sessionId,
    status: data.status,
    categoryId: data.categoryId,
    answered: (data.answers ?? []).length,
  };
});

const payOpts = {
  region: "us-central1" as const,
  timeoutSeconds: 60,
  memory: "256MiB" as const,
  secrets: [asaasApiKey, asaasWebhookToken],
};

function applyAsaasEnv() {
  process.env.ASAAS_API_KEY = asaasApiKey.value();
  process.env.ASAAS_WEBHOOK_TOKEN = asaasWebhookToken.value();
  process.env.ASAAS_API_URL = asaasApiUrl.value();
  process.env.PAYMENT_PROVIDER = "asaas";
}

/** Cria cobrança PIX Asaas (produção) para desbloquear o relatório. */
export const createUnlockPix = onCall(payOpts, async (request) => {
  const uid = requireAuth(request.auth?.uid);
  applyAsaasEnv();
  try {
    const email = String(request.auth?.token.email ?? "");
    if (!email) throw new HttpsError("failed-precondition", "Conta sem e-mail");
    const result = await createUnlockPixOrder({
      userId: uid,
      email,
      displayName: String(request.auth?.token.name ?? ""),
      sessionId: String(request.data.sessionId ?? ""),
      amountReais: Number(request.data.amountReais ?? 20),
      cpf: String(request.data.cpf ?? ""),
    });
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("CPF")) throw new HttpsError("invalid-argument", msg);
    if (msg.includes("asaas_not_configured")) {
      throw new HttpsError("failed-precondition", "Asaas não configurado");
    }
    throw new HttpsError("internal", msg.slice(0, 300));
  }
});

const vipOpts = {
  region: "us-central1" as const,
  timeoutSeconds: 60,
  memory: "256MiB" as const,
  secrets: [asaasApiKey, asaasWebhookToken, aiSessionSecret],
};

function applyVipEnv() {
  applyAsaasEnv();
  process.env.AI_SESSION_SECRET = aiSessionSecret.value();
}

export const acceptVip = onCall(vipOpts, async (request) => {
  const uid = requireAuth(request.auth?.uid);
  applyVipEnv();
  try {
    const answers = Array.isArray(request.data.answers) ? request.data.answers : [];
    return await acceptVipInvite({
      userId: uid,
      answerSeal: String(request.data.answerSeal ?? ""),
      answers,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new HttpsError("failed-precondition", msg.slice(0, 300));
  }
});

export const requestWithdraw = onCall(vipOpts, async (request) => {
  const uid = requireAuth(request.auth?.uid);
  applyVipEnv();
  try {
    return await requestVipWithdraw({
      userId: uid,
      amountReais: Number(request.data.amountReais ?? 0),
      pixKeyType: String(request.data.pixKeyType ?? ""),
      pixKey: String(request.data.pixKey ?? ""),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new HttpsError("failed-precondition", msg.slice(0, 300));
  }
});

export const createVipBet = onCall(vipOpts, async (request) => {
  const uid = requireAuth(request.auth?.uid);
  applyVipEnv();
  try {
    const email = String(request.auth?.token.email ?? "");
    if (!email) throw new HttpsError("failed-precondition", "Conta sem e-mail");
    return await createVipBetOrder({
      userId: uid,
      email,
      displayName: String(request.auth?.token.name ?? ""),
      amountReais: Number(request.data.amountReais ?? 20),
      cpf: String(request.data.cpf ?? ""),
      categoryId: String(request.data.categoryId ?? ""),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new HttpsError("failed-precondition", msg.slice(0, 300));
  }
});

export const settleVipBetCall = onCall(vipOpts, async (request) => {
  const uid = requireAuth(request.auth?.uid);
  applyVipEnv();
  try {
    const answers = Array.isArray(request.data.answers) ? request.data.answers : [];
    return await settleVipBet({
      userId: uid,
      orderId: String(request.data.orderId ?? ""),
      answerSeal: String(request.data.answerSeal ?? ""),
      answers,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new HttpsError("failed-precondition", msg.slice(0, 300));
  }
});

/** Consulta/atualiza status do PIX (poll no checkout). */
export const checkUnlockPix = onCall(payOpts, async (request) => {
  const uid = requireAuth(request.auth?.uid);
  applyAsaasEnv();
  try {
    return await syncUnlockOrderStatus({
      userId: uid,
      orderId: String(request.data.orderId ?? ""),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new HttpsError("internal", msg.slice(0, 300));
  }
});

/** Webhook Asaas · configure no painel com o token ASAAS_WEBHOOK_TOKEN. */
export const asaasWebhook = onRequest(
  {
    region: "us-central1",
    timeoutSeconds: 60,
    secrets: [asaasApiKey, asaasWebhookToken],
    cors: false,
  },
  async (req, res) => {
    applyAsaasEnv();
    if (req.method !== "POST") {
      res.status(405).send("method_not_allowed");
      return;
    }

    const expected = getAsaasWebhookToken();
    const got =
      String(req.get("asaas-access-token") ?? "") ||
      String(req.get("x-asaas-access-token") ?? "") ||
      "";
    if (!expected || got !== expected) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }

    try {
      const body = (typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body) ?? {};
      const eventName = String(body.event ?? body.eventName ?? "");

      if (eventName.startsWith("TRANSFER_")) {
        const transfer = (body.transfer ?? {}) as { id?: string; status?: string; failReason?: string };
        const transferId = String(transfer.id ?? "").trim();
        if (!transferId) {
          res.status(200).json({ ok: true, ignored: "no_transfer_id" });
          return;
        }
        const status =
          transfer.status ??
          (eventName === "TRANSFER_DONE"
            ? "DONE"
            : eventName === "TRANSFER_FAILED"
              ? "FAILED"
              : eventName === "TRANSFER_CANCELLED"
                ? "CANCELLED"
                : "PENDING");
        const result = await applyTransferWebhook({
          transferId,
          status,
          failReason: transfer.failReason,
        });
        res.status(200).json({ ok: result.ok });
        return;
      }

      const payment = (body.payment ?? {}) as { id?: string; status?: string };
      const paymentId = String(payment.id ?? "").trim();
      if (!paymentId) {
        res.status(200).json({ ok: true, ignored: "no_payment_id" });
        return;
      }

      const paidEvent =
        eventName === "PAYMENT_RECEIVED" ||
        eventName === "PAYMENT_CONFIRMED" ||
        isPaidStatus(payment.status);

      if (!paidEvent) {
        res.status(200).json({ ok: true, ignored: eventName || payment.status });
        return;
      }

      const result = await markOrderPaid({
        paymentId,
        eventName: eventName || "webhook",
        rawStatus: String(payment.status ?? "RECEIVED"),
      });
      res.status(200).json({
        ok: result.ok,
        orderId: result.orderId ?? null,
      });
    } catch (err) {
      console.error("asaasWebhook", err);
      res.status(500).json({ error: "webhook_failed" });
    }
  },
);
