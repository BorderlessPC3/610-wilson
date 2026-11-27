import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const dist = join(process.cwd(), "apps/web/dist");
const forbidden = ["OPENAI_API_KEY", "PAYMENT_SECRET_KEY", "PAYMENT_WEBHOOK_SECRET", "BEGIN PRIVATE KEY", "sk-"];

function walk(dir: string, files: string[] = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, files);
    else if (/\.(js|css|html|map)$/.test(name)) files.push(p);
  }
  return files;
}

const files = walk(dist);
let failed = false;
for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const needle of forbidden) {
    if (text.includes(needle)) {
      console.error(`Secret-like token found in ${file}: ${needle}`);
      failed = true;
    }
  }
}
if (failed) process.exit(1);
console.log(`Bundle verify OK (${files.length} files)`);
