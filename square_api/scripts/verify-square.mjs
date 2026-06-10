import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(root, ".env.local");

function loadEnv() {
  const env = {};
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const i = trimmed.indexOf("=");
    if (i === -1) continue;
    env[trimmed.slice(0, i).trim()] = trimmed.slice(i + 1).trim();
  }
  return env;
}

const env = loadEnv();
const sandbox =
  env.SQUARE_ENV?.toLowerCase() === "sandbox" ||
  env.SQUARE_ENV?.toLowerCase() === "development";
const token =
  (sandbox && (env.SQUARE_AUTO_ACCESS_TOKEN || env.auot)) ||
  env.SQUARE_ACCESS_TOKEN;
const base = sandbox
  ? "https://connect.squareupsandbox.com/v2"
  : "https://connect.squareup.com/v2";

if (!token) {
  console.error("Missing SQUARE_ACCESS_TOKEN in .env.local");
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${token}`,
  "Square-Version": "2025-01-23",
  "Content-Type": "application/json",
};

console.log(`Environment: ${sandbox ? "sandbox" : "production"}`);
console.log(`Base URL: ${base}`);

const locationsRes = await fetch(`${base}/locations`, { headers });
const locations = await locationsRes.json();
if (!locationsRes.ok || locations.errors) {
  console.error("Locations failed:", locations.errors ?? locationsRes.status);
  process.exit(1);
}
console.log(
  "Locations:",
  locations.locations?.map((l) => l.name).join(", ") || "(none)"
);

const catalogRes = await fetch(`${base}/catalog/list?types=CATEGORY`, {
  headers,
});
const catalog = await catalogRes.json();
if (!catalogRes.ok || catalog.errors) {
  console.error("Catalog failed:", catalog.errors ?? catalogRes.status);
  process.exit(1);
}
console.log("Categories:", catalog.objects?.length ?? 0);
