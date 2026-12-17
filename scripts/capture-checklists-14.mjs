import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = "https://purequiz.web.app";
const root = join(process.cwd(), "docs/checklists-610/screenshots");

async function shot(page, folder, name, clip) {
  const dir = join(root, folder);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({
    path: join(dir, name),
    fullPage: false,
    clip,
  });
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await shot(page, "14-1", "01-page-full.png");
const hero = await page.locator("h1").first().boundingBox();
if (hero) {
  await shot(page, "14-1", "02-detalhe-hero.png", {
    x: Math.max(0, hero.x - 24),
    y: Math.max(0, hero.y - 40),
    width: Math.min(720, 1440 - hero.x),
    height: 280,
  });
}

await page.goto(`${BASE}/categorias`, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await shot(page, "14-1", "03-detalhe-cards.png", { x: 80, y: 140, width: 980, height: 420 });

await page.goto(`${BASE}/quiz/setup?category=history`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await shot(page, "14-1", "04-detalhe-iniciar.png", { x: 360, y: 120, width: 720, height: 420 });

await page.goto(`${BASE}/vip`, { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await shot(page, "14-2", "01-page-full.png");
await shot(page, "14-2", "02-detalhe-regras.png", { x: 400, y: 140, width: 640, height: 360 });

await page.goto(`${BASE}/cadastro`, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await shot(page, "14-2", "03-detalhe-cidade.png", { x: 430, y: 80, width: 580, height: 520 });

await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await shot(page, "14-2", "04-detalhe-nav.png", { x: 700, y: 36, width: 700, height: 90 });

await page.goto(`${BASE}/quiz/setup?category=sports`, { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await shot(page, "14-3", "01-page-full.png");
await page.goto(`${BASE}/faq`, { waitUntil: "networkidle" });
await shot(page, "14-3", "02-detalhe-faq.png", { x: 200, y: 120, width: 1000, height: 360 });
await page.goto(`${BASE}/vip`, { waitUntil: "networkidle" });
await shot(page, "14-3", "03-detalhe-vip-cta.png", { x: 420, y: 360, width: 600, height: 220 });
await page.goto(`${BASE}/categorias`, { waitUntil: "networkidle" });
await shot(page, "14-3", "04-detalhe-tema.png", { x: 80, y: 200, width: 520, height: 280 });

await browser.close();
console.log("shots ok");
