import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.QI_URL ?? "https://wilson-4613f.web.app";
const outRoot = join(process.cwd(), "docs/checklists-610/screenshots");

async function shot(page, day, name, clip) {
  const dir = join(outRoot, day);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, name), fullPage: !clip, clip });
}

async function login(page) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel("E-mail").fill("demo@quizintelligence.app");
  await page.getByLabel("Senha").fill("DemoPremium610!");
  await page.locator("main").getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/app**", { timeout: 25000 });
}

async function playFullQuiz(page) {
  await page.goto(`${BASE}/app/quiz/setup?category=history`);
  await page.getByRole("button", { name: "Iniciar sessão" }).click();
  await page.waitForTimeout(700);
  for (let i = 0; i < 20; i++) {
    if (page.url().includes("conclusao")) break;
    const buttons = page.locator("main button");
    const n = await buttons.count();
    let clicked = false;
    for (let b = 0; b < n; b++) {
      const text = (await buttons.nth(b).innerText()).trim();
      if (/^[A-D]\./i.test(text)) {
        await buttons.nth(b).click();
        clicked = true;
        break;
      }
    }
    if (!clicked) break;
    await page.getByRole("button", { name: "Confirmar resposta" }).click();
    await page.waitForTimeout(350);
  }
  if (!page.url().includes("conclusao")) {
    const id = page.url().match(/quiz\/([^/]+)/)?.[1];
    if (id) await page.goto(`${BASE}/app/quiz/${id}/conclusao`);
  }
}

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

// —— Dia 25: landing portal + capas ——
await page.goto(BASE);
await page.waitForTimeout(1200);
await shot(page, "25", "01-page-full.png");
const hero = await page.locator(".qi-hero-card").boundingBox();
if (hero) await shot(page, "25", "02-detalhe-hero.png", hero);
const featured = await page.locator("main section").nth(1).boundingBox();
if (featured) {
  await shot(page, "25", "03-detalhe-capas.png", {
    x: featured.x,
    y: featured.y,
    width: Math.min(featured.width, 1100),
    height: Math.min(featured.height, 420),
  });
}
const search = await page.locator(".qi-search").boundingBox();
if (search) {
  await shot(page, "25", "04-detalhe-busca.png", {
    x: Math.max(0, search.x - 40),
    y: Math.max(0, search.y - 20),
    width: Math.min(search.width + 320, 900),
    height: search.height + 40,
  });
}

// —— Dia 26: auth / dashboard / categorias / planos ——
await login(page);
await page.waitForTimeout(800);
await shot(page, "26", "01-page-full.png");
const dash = await page.locator("main").boundingBox();
if (dash) {
  await shot(page, "26", "02-detalhe-dashboard.png", {
    x: dash.x,
    y: dash.y,
    width: Math.min(dash.width, 780),
    height: Math.min(dash.height, 340),
  });
}
await page.goto(`${BASE}/categorias`);
await page.waitForTimeout(900);
await shot(page, "26", "03-detalhe-categorias.png", { x: 40, y: 110, width: 980, height: 420 });
await page.goto(`${BASE}/planos`);
await page.waitForTimeout(600);
await shot(page, "26", "04-detalhe-planos.png", { x: 40, y: 110, width: 960, height: 360 });

// —— Dia 27: quiz + relatório + atlas + assinatura ——
await page.goto(`${BASE}/app/quiz/setup?category=science`);
await page.getByRole("button", { name: "Iniciar sessão" }).click();
await page.waitForTimeout(800);
await shot(page, "27", "01-page-full.png");
const stage = await page.locator(".qi-quiz-stage").boundingBox();
if (stage) await shot(page, "27", "02-detalhe-quiz.png", stage);
await playFullQuiz(page);
await page.waitForTimeout(600);
if (await page.getByRole("link", { name: /relatório/i }).count()) {
  await page.getByRole("link", { name: /relatório/i }).first().click();
  await page.waitForTimeout(1000);
}
await shot(page, "27", "03-detalhe-relatorio.png", { x: 40, y: 90, width: 980, height: 440 });
await page.goto(`${BASE}/app/mapa`);
await page.waitForTimeout(900);
await shot(page, "27", "04-detalhe-atlas.png", { x: 40, y: 90, width: 980, height: 440 });

// —— Dia 28: tema light/dark + cadastro + assinatura ——
await page.goto(BASE);
await page.waitForTimeout(700);
const themeBtn = page.getByRole("button", { name: /modo claro|modo escuro/i });
await themeBtn.click();
await page.waitForTimeout(900);
await shot(page, "28", "01-page-full.png");
const header = await page.locator("header").boundingBox();
if (header) await shot(page, "28", "02-detalhe-tema.png", header);
await page.goto(`${BASE}/cadastro`);
await page.waitForTimeout(600);
await shot(page, "28", "03-detalhe-cadastro.png", { x: 280, y: 80, width: 880, height: 520 });
await page.goto(`${BASE}/app/assinatura`);
await page.waitForTimeout(600);
await shot(page, "28", "04-detalhe-assinatura.png", { x: 40, y: 90, width: 820, height: 340 });
// volta dark para não deixar sessão estranha
await page.goto(BASE);
await page.getByRole("button", { name: /modo escuro|modo claro/i }).click().catch(() => {});

// —— Dia 30: setup / como funciona / faq / admin ——
await page.goto(`${BASE}/app/quiz/setup`);
await page.waitForTimeout(600);
await shot(page, "30", "01-page-full.png");
await shot(page, "30", "02-detalhe-setup.png", { x: 40, y: 90, width: 760, height: 340 });
await page.goto(`${BASE}/como-funciona`);
await page.waitForTimeout(600);
await shot(page, "30", "03-detalhe-como.png", { x: 40, y: 90, width: 900, height: 400 });
await page.goto(`${BASE}/faq`);
await page.waitForTimeout(600);
await shot(page, "30", "04-detalhe-faq.png", { x: 40, y: 90, width: 900, height: 360 });

await browser.close();
console.log("Screenshots 25/26/27/28/30 ok");
