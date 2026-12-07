import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.QI_URL ?? "http://127.0.0.1:5173";
const outRoot = join(process.cwd(), "docs/checklists-610/screenshots");

async function shot(page, day, name, clip) {
  const dir = join(outRoot, day);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, name), fullPage: !clip, clip });
}

async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.locator("main").getByRole("button", { name: "Entrar" }).click();
  await page.waitForTimeout(2500);
}

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

// —— Dia 04 ——
await page.goto(BASE);
await page.waitForTimeout(1400);
await shot(page, "04", "01-page-full.png");

await page.goto(`${BASE}/categorias`);
await page.waitForTimeout(900);
const catBox = await page.locator("main").boundingBox();
if (catBox) {
  await shot(page, "04", "02-detalhe-categorias.png", {
    x: catBox.x,
    y: Math.max(0, catBox.y),
    width: Math.min(catBox.width, 1100),
    height: Math.min(catBox.height, 520),
  });
}

await page.goto(`${BASE}/quiz/setup?category=history`);
await page.waitForTimeout(700);
const setupCard = await page.locator("main .qi-card, main section, main").first().boundingBox();
if (setupCard) {
  await shot(page, "04", "03-detalhe-setup.png", {
    x: setupCard.x,
    y: setupCard.y,
    width: Math.min(setupCard.width, 900),
    height: Math.min(setupCard.height, 480),
  });
}

// Força tela de conclusão + modal (sessão fake via localStorage se necessário)
await page.evaluate(() => {
  const id = "shot-session-04";
  const session = {
    id,
    userId: "guest",
    categoryId: "history",
    status: "COMPLETED",
    mainQuestionIds: ["m1"],
    bonusQuestionIds: ["b1"],
    answers: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    source: "fixture",
  };
  const all = JSON.parse(localStorage.getItem("qi.sessions.v1") || "{}");
  all[id] = session;
  localStorage.setItem("qi.sessions.v1", JSON.stringify(all));
});
await page.goto(`${BASE}/quiz/shot-session-04/conclusao`);
await page.waitForTimeout(2000);
const modalEl = page.locator(".qi-unlock-modal").first();
await modalEl.waitFor({ state: "visible", timeout: 8000 }).catch(() => null);
const modal = (await modalEl.boundingBox().catch(() => null)) || (await page.locator("main").boundingBox());
if (modal) {
  await shot(page, "04", "04-detalhe-modal.png", {
    x: Math.max(0, modal.x - 20),
    y: Math.max(0, modal.y - 20),
    width: Math.min(modal.width + 40, 1100),
    height: Math.min(modal.height + 40, 640),
  });
}

// —— Dia 07 ——
await page.goto(`${BASE}/categorias`);
await page.waitForTimeout(900);
await shot(page, "07", "01-page-full.png");

await page.goto(`${BASE}/quiz/setup?category=sports`);
await page.getByRole("button", { name: /Iniciar|Gerando/i }).click();
// pode demorar pela IA; se falhar cai no fixture
await page.waitForTimeout(12000);
if (!page.url().includes("/quiz/")) {
  await page.waitForTimeout(8000);
}
const playBox = await page.locator("main").boundingBox();
if (playBox) {
  await shot(page, "07", "02-detalhe-quiz.png", {
    x: playBox.x,
    y: playBox.y,
    width: Math.min(playBox.width, 980),
    height: Math.min(playBox.height, 520),
  });
}

await login(page, "demo@quizintelligence.app", "DemoPremium610!");
await page.goto(`${BASE}/app`);
await page.waitForTimeout(800);
// relatório: usa sessão completed + entitlement premium
await page.evaluate(() => {
  const id = "shot-session-07";
  const session = {
    id,
    userId: "demo",
    categoryId: "history",
    status: "COMPLETED",
    mainQuestionIds: ["q_history_01"],
    bonusQuestionIds: [],
    answers: [{ questionId: "q_history_01", selectedOptionId: "a", isBonus: false }],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    source: "fixture",
  };
  const all = JSON.parse(localStorage.getItem("qi.sessions.v1") || "{}");
  all[id] = session;
  localStorage.setItem("qi.sessions.v1", JSON.stringify(all));
});
await page.goto(`${BASE}/quiz/shot-session-07/relatorio`);
await page.waitForTimeout(2000);
const report = await page.locator("main").boundingBox();
if (report) {
  await shot(page, "07", "03-detalhe-relatorio.png", {
    x: report.x,
    y: report.y,
    width: Math.min(report.width, 980),
    height: Math.min(report.height, 520),
  });
}

await login(page, "admin@quizintelligence.app", "AdminDemo610!");
await page.goto(`${BASE}/admin`);
await page.waitForTimeout(1200);
const admin = await page.locator("main").boundingBox();
if (admin) {
  await shot(page, "07", "04-detalhe-admin.png", {
    x: admin.x,
    y: admin.y,
    width: Math.min(admin.width, 1000),
    height: Math.min(admin.height, 520),
  });
}

await browser.close();
console.log("Screenshots 04 e 07 ok");
