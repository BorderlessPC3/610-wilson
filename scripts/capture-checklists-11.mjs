import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.QI_URL ?? "https://purequiz.web.app";
const outRoot = join(process.cwd(), "docs/checklists-610/screenshots");

const IDS = [
  ["q_sports_01", "a"],
  ["q_politics_01", "a"],
  ["q_math_01", "a"],
  ["q_geography_01", "a"],
  ["q_history_01", "a"],
  ["q_sports_02", "d"],
  ["q_politics_02", "d"],
  ["q_math_02", "d"],
  ["q_geography_02", "d"],
  ["q_history_02", "d"],
  ["q_sports_03", "c"],
  ["q_politics_03", "c"],
];

function session(id, correctWanted) {
  const answers = IDS.map(([qid, correct], i) => ({
    questionId: qid,
    selectedOptionId: i < correctWanted ? correct : "b",
    isBonus: false,
  }));
  return {
    id,
    userId: "guest",
    categoryId: "all",
    status: iStatus(correctWanted),
    mainQuestionIds: IDS.map(([qid]) => qid),
    bonusQuestionIds: [],
    answers: correctWanted == null ? [] : answers,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    source: "fixture",
  };
}

function iStatus(correctWanted) {
  return correctWanted == null ? "CATEGORY_IN_PROGRESS" : "COMPLETED";
}

async function shot(page, folder, name, clip) {
  const dir = join(outRoot, folder);
  mkdirSync(dir, { recursive: true });
  if (clip) await page.screenshot({ path: join(dir, name), clip });
  else await page.screenshot({ path: join(dir, name) });
}

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(BASE);
await page.waitForTimeout(1200);
await shot(page, "11-1", "01-page-full.png");

await page.goto(`${BASE}/categorias`);
await page.waitForTimeout(800);
const firstCard = page.locator("article.qi-card-quiz").first();
const cardBox = await firstCard.boundingBox();
if (cardBox) {
  await shot(page, "11-1", "02-detalhe-todos.png", {
    x: Math.max(0, cardBox.x - 12),
    y: Math.max(0, cardBox.y - 12),
    width: Math.min(cardBox.width + 24, 520),
    height: Math.min(cardBox.height + 24, 420),
  });
}
await shot(page, "11-2", "01-page-full.png");

await page.goto(`${BASE}/quiz/setup?category=all`);
await page.waitForTimeout(600);
const setup = await page.locator("main").boundingBox();
if (setup) {
  await shot(page, "11-1", "03-detalhe-setup.png", {
    x: setup.x,
    y: setup.y,
    width: Math.min(setup.width, 860),
    height: Math.min(setup.height, 480),
  });
}

const header = await page.locator(".qi-shell-header").boundingBox();
if (header) {
  await shot(page, "11-2", "02-detalhe-nav.png", {
    x: header.x,
    y: header.y,
    width: Math.min(header.width, 1440),
    height: Math.min(header.height, 140),
  });
}

await page.evaluate((play) => {
  const all = JSON.parse(localStorage.getItem("qi.sessions.v1") || "{}");
  all[play.id] = play;
  localStorage.setItem("qi.sessions.v1", JSON.stringify(all));
}, session("shot-play-11", null));

await page.goto(`${BASE}/quiz/shot-play-11`);
await page.waitForTimeout(500);
const stage = await page.locator(".qi-quiz-stage").boundingBox();
if (stage) {
  await shot(page, "11-1", "04-detalhe-timer.png", {
    x: stage.x,
    y: stage.y,
    width: Math.min(stage.width, 980),
    height: Math.min(stage.height, 520),
  });
}

async function conclusion(id, correct, folder, file, clipOnly) {
  await page.evaluate(
    ({ stored }) => {
      const all = JSON.parse(localStorage.getItem("qi.sessions.v1") || "{}");
      all[stored.id] = stored;
      localStorage.setItem("qi.sessions.v1", JSON.stringify(all));
    },
    { stored: session(id, correct) },
  );
  await page.goto(`${BASE}/quiz/${id}/conclusao`);
  await page.waitForTimeout(900);
  await page.locator(".qi-modal-close").click({ timeout: 2500 }).catch(() => null);
  await page.waitForTimeout(300);
  const banner = page.locator(".qi-feedback-banner");
  await banner.waitFor({ state: "visible", timeout: 8000 }).catch(() => null);
  if (clipOnly) {
    const box = (await banner.boundingBox()) || (await page.locator("main").boundingBox());
    if (box) {
      await shot(page, folder, file, {
        x: Math.max(0, box.x - 8),
        y: Math.max(0, box.y - 8),
        width: Math.min(box.width + 16, 1100),
        height: Math.min(box.height + 16, 360),
      });
    }
  } else {
    await shot(page, folder, file);
  }
}

await conclusion("shot-ok-10", 10, "11-2", "03-detalhe-feedback.png", true);
await conclusion("shot-ok-12", 12, "11-3", "03-detalhe-excepcional.png", true);

await page.goto(`${BASE}/como-funciona`);
await page.waitForTimeout(700);
await shot(page, "11-3", "01-page-full.png");

await page.goto(`${BASE}/faq`);
await page.waitForTimeout(600);
const faq = await page.locator("main").boundingBox();
if (faq) {
  await shot(page, "11-3", "02-detalhe-faq.png", {
    x: faq.x,
    y: faq.y,
    width: Math.min(faq.width, 900),
    height: Math.min(faq.height, 420),
  });
}

await page.goto(`${BASE}/quiz/setup?category=history`);
await page.waitForTimeout(400);
const hist = await page.locator("select.qi-field, select").first().boundingBox();
if (hist) {
  await shot(page, "11-2", "04-detalhe-select.png", {
    x: Math.max(0, hist.x - 40),
    y: Math.max(0, hist.y - 80),
    width: Math.min(640, 1440 - hist.x),
    height: 220,
  });
}

await page.goto(BASE);
await page.evaluate(() => window.scrollTo(0, 700));
await page.waitForTimeout(300);
await shot(page, "11-3", "04-detalhe-hero-scroll.png", {
  x: 40,
  y: 120,
  width: 980,
  height: 420,
});

await browser.close();
console.log("captura 11 ok", BASE);
