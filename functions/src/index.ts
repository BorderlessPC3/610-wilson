import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { onCall, onRequest, HttpsError } from "firebase-functions/v2/https";
import { verifyMockSignature, type MockPaymentEvent } from "./payments/mockProvider";
import { getQuestionProvider } from "./questions/providers";
import { scoreSession, transition, type AnswerRecord } from "./scoringLocal";

initializeApp();
const db = getFirestore();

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
