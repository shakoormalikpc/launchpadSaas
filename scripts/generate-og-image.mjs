/**
 * Generates the 1200x630 Open Graph / social-share card at public/social-card.png.
 *
 * Design: brand teal→cyan gradient background with a centered white panel that
 * holds the real LaunchPad logo, the program headline, and supporting copy.
 * The white panel cleanly frames the logo (which has no alpha channel).
 *
 * Run with: node scripts/generate-og-image.mjs
 */
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

const W = 1200;
const H = 630;

// Brand tokens (from src/index.css --primary / --hero-gradient), as hex.
const TEAL = "#10b77f";
const CYAN = "#22c3c3";
const INK = "#0f172a";
const SLATE = "#475569";

// Resize the real logo to fit inside the panel.
const logoTargetW = 360;
const logo = await sharp(resolve(root, "src/assets/launchpad-logo.png"))
  .resize({ width: logoTargetW })
  .toBuffer();
const logoMeta = await sharp(logo).metadata();
const logoH = logoMeta.height ?? 123;
const logoX = Math.round((W - logoTargetW) / 2);
const logoY = 108;

const svg = `
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${TEAL}"/>
      <stop offset="1" stop-color="${CYAN}"/>
    </linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="10" stdDeviation="24" flood-color="#0f172a" flood-opacity="0.18"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect x="80" y="70" width="${W - 160}" height="${H - 140}" rx="36" fill="#ffffff" filter="url(#shadow)"/>
  <text x="${W / 2}" y="330" text-anchor="middle" font-family="Arial, 'Segoe UI', Helvetica, sans-serif" font-size="58" font-weight="700" fill="${INK}">Financial Literacy Program</text>
  <text x="${W / 2}" y="398" text-anchor="middle" font-family="Arial, 'Segoe UI', Helvetica, sans-serif" font-size="58" font-weight="700" fill="${TEAL}">for Schools &amp; Teachers</text>
  <text x="${W / 2}" y="458" text-anchor="middle" font-family="Arial, 'Segoe UI', Helvetica, sans-serif" font-size="27" font-weight="400" fill="${SLATE}">14 interactive lessons · quizzes · progress tracking · teacher dashboards</text>
  <text x="${W / 2}" y="512" text-anchor="middle" font-family="Arial, 'Segoe UI', Helvetica, sans-serif" font-size="24" font-weight="600" fill="${TEAL}">app.launchpadfinancialliteracy.com</text>
</svg>`;

const base = await sharp(Buffer.from(svg)).png().toBuffer();

const out = await sharp(base)
  .composite([{ input: logo, top: logoY, left: logoX }])
  .png()
  .toBuffer();

const outPath = resolve(root, "public/social-card.png");
writeFileSync(outPath, out);

const meta = await sharp(out).metadata();
console.log(`Wrote ${outPath} — ${meta.width}x${meta.height}, ${(out.length / 1024).toFixed(1)} KB (logo ${logoTargetW}x${logoH})`);
// touch readFileSync import usage guard (kept for potential future font embedding)
void readFileSync;
