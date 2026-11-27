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
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/app**", { timeout: 20000 });
}

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await login(page);

await page.goto(`${BASE}/app/quiz/setup?category=history`);
await page.getByRole("button", { name: "Iniciar sessão" }).click();
await page.waitForTimeout(800);

for (let i = 0; i < 20; i++) {
  const url = page.url();
  if (url.includes("conclusao")) break;
  const buttons = page.locator("main button");
  const n = await buttons.count();
  let clickedOption = false;
  for (let b = 0; b < n; b++) {
    const text = (await buttons.nth(b).innerText()).trim();
    if (/^[A-D]\./i.test(text)) {
      await buttons.nth(b).click();
      clickedOption = true;
      break;
    }
  }
  if (!clickedOption) {
    console.log("no option at step", i, "url", url);
    break;
  }
  await page.getByRole("button", { name: "Confirmar resposta" }).click();
  await page.waitForTimeout(400);
}

console.log("final url", page.url());
if (!page.url().includes("conclusao")) {
  // force navigate if session completed in storage but UI stuck
  const id = page.url().match(/quiz\/([^/]+)/)?.[1];
  if (id) await page.goto(`${BASE}/app/quiz/${id}/conclusao`);
}

await shot(page, "27", "01-page-full.png");
if (await page.getByRole("link", { name: "Abrir relatório" }).count()) {
  await page.getByRole("link", { name: "Abrir relatório" }).click();
  await page.waitForTimeout(1000);
}
await shot(page, "27", "02-detalhe-relatorio.png", { x: 40, y: 90, width: 980, height: 460 });
await page.goto(`${BASE}/app/mapa`);
await page.waitForTimeout(800);
await shot(page, "27", "03-detalhe-atlas.png", { x: 40, y: 90, width: 980, height: 460 });
await page.goto(`${BASE}/app/assinatura`);
await shot(page, "27", "04-detalhe-assinatura.png", { x: 40, y: 90, width: 760, height: 300 });

await page.goto(`${BASE}/app/quiz/setup`);
await shot(page, "30", "01-page-full.png");
await shot(page, "30", "02-detalhe-setup.png", { x: 40, y: 90, width: 760, height: 320 });
await page.goto(`${BASE}/como-funciona`);
await shot(page, "30", "03-detalhe-como.png", { x: 40, y: 90, width: 860, height: 380 });
await page.goto(`${BASE}/faq`);
await shot(page, "30", "04-detalhe-faq.png", { x: 40, y: 90, width: 860, height: 320 });

await browser.close();
console.log("rest screenshots ok");
