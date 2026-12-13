import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "frontend");
const INDEX_HTML = path.join(DIST_DIR, "index.html");
const BUDGET_BYTES = 200 * 1024; // 200 KB gzip

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

if (!fs.existsSync(INDEX_HTML)) {
  console.error(`Missing built HTML at ${INDEX_HTML}. Run npm run build first.`);
  process.exit(1);
}

const html = fs.readFileSync(INDEX_HTML, "utf8");
const initialAssetPaths = new Set();

for (const match of html.matchAll(/<script[^>]+type=["']module["'][^>]+src=["']([^"']+)["']/gi)) {
  initialAssetPaths.add(match[1]);
}
for (const match of html.matchAll(/<link[^>]+rel=["']modulepreload["'][^>]+href=["']([^"']+)["']/gi)) {
  initialAssetPaths.add(match[1]);
}

if (initialAssetPaths.size === 0) {
  console.error("No initial module scripts found in frontend/index.html.");
  process.exit(1);
}

let totalInitialRaw = 0;
let totalInitialGzip = 0;

console.log("=== Initial / JS Bundle Breakdown ===");
for (const rel of initialAssetPaths) {
  const cleanRel = rel.replace(/^\//, "");
  const fullPath = path.join(DIST_DIR, cleanRel);
  if (!fs.existsSync(fullPath)) {
    console.error(`Referenced initial asset missing: ${fullPath}`);
    process.exit(1);
  }
  const content = fs.readFileSync(fullPath);
  const gzipSize = zlib.gzipSync(content).length;
  totalInitialRaw += content.length;
  totalInitialGzip += gzipSize;
  console.log(`  ${cleanRel}: ${formatKb(content.length)} raw | ${formatKb(gzipSize)} gzip`);
}

const assetsDir = path.join(DIST_DIR, "assets");
if (fs.existsSync(assetsDir)) {
  const allJs = fs.readdirSync(assetsDir).filter((f) => f.endsWith(".js"));
  const lazyJs = allJs.filter((f) => !initialAssetPaths.has(`/assets/${f}`));
  if (lazyJs.length > 0) {
    console.log("\n=== Lazy Chunks (excluded from initial budget) ===");
    for (const file of lazyJs) {
      const content = fs.readFileSync(path.join(assetsDir, file));
      const gzipSize = zlib.gzipSync(content).length;
      console.log(`  assets/${file}: ${formatKb(content.length)} raw | ${formatKb(gzipSize)} gzip`);
    }
  }
}

console.log(
  `\nTotal Initial JS: ${formatKb(totalInitialRaw)} raw | ${formatKb(totalInitialGzip)} gzip (budget: ${formatKb(BUDGET_BYTES)} gzip)`
);

if (totalInitialGzip > BUDGET_BYTES) {
  console.error(
    `FAIL: Initial JS gzip size (${formatKb(totalInitialGzip)}) exceeds ${formatKb(BUDGET_BYTES)} budget.`
  );
  process.exit(1);
}

console.log("PASS: Initial JS bundle is within the < 200 KB gzip budget.");
