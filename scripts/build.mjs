import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const SOURCE_ORDER = [
  "src/constants.js",
  "src/localize.js",
  "src/grid-utils.js",
  "src/editor-styles.js",
  "src/greenhouse-zone-card.js",
  "src/greenhouse-zone-card-editor.js",
  "src/index.js",
];

function stripModuleSyntax(code) {
  return code
    .replace(/^import\s+[\s\S]*?from\s+["'][^"']+["'];?\r?\n?/gm, "")
    .replace(/^export\s+(?=(?:const|let|var|function|class|async\s+function)\b)/gm, "");
}

const banner = [
  "/**",
  " * Greenhouse Zone Card (bundled for HACS)",
  " * Source files live in ./src/ — run `npm run build` after editing.",
  " */",
  "",
].join("\n");

const body = SOURCE_ORDER.map((relPath) => {
  const fullPath = path.join(rootDir, relPath);
  const raw = fs.readFileSync(fullPath, "utf8");
  const stripped = stripModuleSyntax(raw).trim();
  return `/* --- ${relPath} --- */\n${stripped}`;
}).join("\n\n");

const outPath = path.join(rootDir, "greenhouse-zone-card.js");
fs.writeFileSync(outPath, `${banner}${body}\n`, "utf8");
console.log(`Built ${path.relative(rootDir, outPath)} from ${SOURCE_ORDER.length} modules.`);
