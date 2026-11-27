import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { categoriesSeed, productsSimulated, scoringConfig } from "../packages/config/src/index.ts";

function loadEnvFile(path: string) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) continue;
    const i = trimmed.indexOf("=");
    if (i < 0) continue;
    const key = trimmed.slice(0, i).trim();
    const value = trimmed.slice(i + 1).trim().replace(/^"|"$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(resolve(process.cwd(), ".env"));

const projectId = process.env.FIREBASE_PROJECT_ID ?? process.env.VITE_FIREBASE_PROJECT_ID ?? "wilson-4613f";
const demoEmail = process.env.DEMO_EMAIL ?? "demo@quizintelligence.app";
const demoPassword = process.env.DEMO_PASSWORD ?? "DemoPremium610!";
const adminEmail = process.env.ADMIN_EMAIL ?? "admin@quizintelligence.app";
const adminPassword = process.env.ADMIN_PASSWORD ?? "AdminDemo610!";

if (!getApps().length) {
  const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (saPath && existsSync(saPath)) {
    initializeApp({
      credential: cert(JSON.parse(readFileSync(saPath, "utf8"))),
      projectId,
    });
  } else {
    initializeApp({ projectId });
  }
}

const auth = getAuth();
const db = getFirestore();

async function upsertUser(email: string, password: string, displayName: string, claims?: object) {
  let user;
  try {
    user = await auth.getUserByEmail(email);
    await auth.updateUser(user.uid, { password, displayName });
  } catch {
    user = await auth.createUser({ email, password, displayName, emailVerified: true });
  }
  if (claims) await auth.setCustomUserClaims(user.uid, claims);
  return user;
}

async function main() {
  const questions = JSON.parse(
    readFileSync(resolve(process.cwd(), "tests/fixtures/questions.json"), "utf8"),
  ).questions as Array<Record<string, unknown>>;

  console.log(`Seeding project ${projectId} with ${questions.length} questions…`);

  for (const cat of categoriesSeed) {
    await db
      .collection("categories")
      .doc(cat.id)
      .set({
        ...cat,
        description: `Categoria ${cat.name}`,
        status: "active",
        version: 1,
        subcategories: [`${cat.id}-core`],
        difficultyConfig: { easy: 0.33, medium: 0.34, hard: 0.33 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
  }

  for (const q of questions) {
    const id = String(q.id);
    const { correctOptionId, explanation, sources, verificationStatus, contentHash, ...pub } = q;
    await db.collection("questionsPublic").doc(id).set(pub);
    await db.collection("questionsPrivate").doc(id).set(q);
  }

  await db.collection("appConfig").doc("commercial").set({
    scoringConfig,
    productsSimulated,
    aiGenerationEnabled: false,
    updatedAt: new Date().toISOString(),
  });

  for (const product of Object.values(productsSimulated)) {
    await db.collection("products").doc(product.id).set(product);
  }

  const demo = await upsertUser(demoEmail, demoPassword, "Demo Premium");
  await db.collection("users").doc(demo.uid).set({
    email: demoEmail,
    displayName: "Demo Premium",
    role: "user",
    createdAt: new Date().toISOString(),
  });
  await db.collection("entitlements").doc(demo.uid).set({
    userId: demo.uid,
    premiumActive: true,
    oneShotSessionIds: [],
    source: "seed",
    updatedAt: new Date().toISOString(),
  });
  await db.collection("subscriptions").doc(demo.uid).set({
    status: "active",
    planId: "premium_monthly",
    simulated: true,
    updatedAt: new Date().toISOString(),
  });

  // Seed sample progress for demo atlas
  const sampleCredits: Record<string, number> = {};
  for (const cat of categoriesSeed) {
    sampleCredits[cat.id] = 12 + (cat.id.length % 20);
  }
  await db.collection("categoryProgressPrivate").doc(demo.uid).set({
    userId: demo.uid,
    credits: sampleCredits,
    updatedAt: new Date().toISOString(),
  });
  await db.collection("generalProgressPrivate").doc(demo.uid).set({
    userId: demo.uid,
    credits: 24,
    updatedAt: new Date().toISOString(),
  });

  const admin = await upsertUser(adminEmail, adminPassword, "Admin QI", { admin: true });
  await db.collection("users").doc(admin.uid).set({
    email: adminEmail,
    displayName: "Admin QI",
    role: "admin",
    createdAt: new Date().toISOString(),
  });

  console.log("Seed OK");
  console.log(`Demo Premium: ${demoEmail}`);
  console.log(`Admin: ${adminEmail}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
