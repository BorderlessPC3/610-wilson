import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.QI_URL ?? "https://wilson-4613f.web.app";
const outRoot = join(process.cwd(), "docs/checklists-610/screenshots");

async function shot(page, day, name, clip) {
  const dir = join(outRoot, day);
  mkdirSync(dir, { recursive: true });
  const path = join(dir, name);
  await page.screenshot({ path, fullPage: !clip, clip });
  return path;
}

async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/app**", { timeout: 20000 });
}

async function playFullQuiz(page) {
  await page.goto(`${BASE}/app/quiz/setup?category=history`);
  await page.getByRole("button", { name: "Iniciar sessão" }).click();
  await page.waitForURL("**/app/quiz/**");
  for (let i = 0; i < 15; i++) {
    await page.waitForTimeout(200);
    const options = page.locator("main button").filter({ hasText: /^[A-D]\./i });
    const count = await options.count();
    if (count === 0) break;
    await options.nth(i % Math.max(count, 1)).click();
    await page.getByRole("button", { name: "Confirmar resposta" }).click();
    await page.waitForTimeout(250);
  }
  await page.waitForURL("**/conclusao**", { timeout: 30000 });
}

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(BASE);
await shot(page, "25", "01-page-full.png");
const hero = await page.locator("main section").first().boundingBox();
if (hero) await shot(page, "25", "02-detalhe-hero.png", hero);
const notice = await page.getByText("IA em desenvolvimento").locator("..").boundingBox();
if (notice) await shot(page, "25", "03-detalhe-ia.png", notice);
const nav = await page.locator("header").boundingBox();
if (nav) await shot(page, "25", "04-detalhe-nav.png", nav);

await login(page, "demo@quizintelligence.app", "DemoPremium610!");
await shot(page, "26", "01-page-full.png");
const cards = await page.locator("main >> nth=0").boundingBox();
if (cards) await shot(page, "26", "02-detalhe-dashboard.png", { x: cards.x, y: cards.y, width: Math.min(cards.width, 700), height: Math.min(cards.height, 320) });
await page.goto(`${BASE}/categorias`);
await shot(page, "26", "03-detalhe-categorias.png", { x: 40, y: 120, width: 700, height: 360 });
await page.goto(`${BASE}/planos`);
await shot(page, "26", "04-detalhe-planos.png", { x: 40, y: 120, width: 900, height: 320 });

await playFullQuiz(page);
await shot(page, "27", "01-page-full.png");
await page.getByRole("link", { name: "Abrir relatório" }).click();
await page.waitForURL("**/relatorio/**");
await shot(page, "27", "02-detalhe-relatorio.png", { x: 40, y: 100, width: 900, height: 420 });
await page.goto(`${BASE}/app/mapa`);
await shot(page, "27", "03-detalhe-atlas.png", { x: 40, y: 100, width: 900, height: 420 });
await page.goto(`${BASE}/app/assinatura`);
await shot(page, "27", "04-detalhe-assinatura.png", { x: 40, y: 100, width: 700, height: 280 });

await page.goto(`${BASE}/app/quiz/setup`);
await shot(page, "30", "01-page-full.png");
const setup = await page.locator("main").boundingBox();
if (setup) await shot(page, "30", "02-detalhe-setup.png", { x: setup.x, y: setup.y, width: Math.min(setup.width, 720), height: 300 });
await page.goto(`${BASE}/como-funciona`);
await shot(page, "30", "03-detalhe-como.png", { x: 40, y: 100, width: 800, height: 360 });
await page.goto(`${BASE}/faq`);
await shot(page, "30", "04-detalhe-faq.png", { x: 40, y: 100, width: 800, height: 300 });

await browser.close();
console.log("Screenshots saved");
