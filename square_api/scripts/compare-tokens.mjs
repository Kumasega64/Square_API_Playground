import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = {};
for (const line of readFileSync(join(root, ".env.local"), "utf8").split("\n")) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const i = t.indexOf("=");
  if (i === -1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}

const base = "https://connect.squareupsandbox.com/v2";
const headers = (token) => ({
  Authorization: `Bearer ${token}`,
  "Square-Version": "2025-01-23",
  "Content-Type": "application/json",
});

async function probe(label, token) {
  if (!token) {
    console.log(`${label}: (missing)`);
    return;
  }
  const loc = await fetch(`${base}/locations`, { headers: headers(token) });
  const locData = await loc.json();
  const cat = await fetch(`${base}/catalog/list?types=ITEM,CATEGORY`, {
    headers: headers(token),
  });
  const catData = await cat.json();
  const locOk = loc.ok && !locData.errors?.length;
  const items =
    catData.objects?.filter((o) => o.type === "ITEM").length ?? 0;
  const categories =
    catData.objects?.filter((o) => o.type === "CATEGORY").length ?? 0;
  console.log(
    `${label}: locations=${locOk ? locData.locations?.map((l) => l.name).join("; ") : "FAIL"} items=${items} categories=${categories}${!locOk ? " err=" + (locData.errors?.[0]?.code ?? loc.status) : ""}`
  );
}

await probe("SQUARE_ACCESS_TOKEN", env.SQUARE_ACCESS_TOKEN);
await probe("SQUARE_AUTO_ACCESS_TOKEN", env.SQUARE_AUTO_ACCESS_TOKEN);
await probe("auot", env.auot);
