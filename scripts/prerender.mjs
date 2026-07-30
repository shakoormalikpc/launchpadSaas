/**
 * Build-time prerendering for the public homepage ("/").
 *
 * Runs after `vite build`. It performs a small SSR build of
 * `src/entry-prerender.tsx`, renders the public Home component to an HTML
 * string, and injects it into `dist/index.html`'s `#root` container so the
 * homepage ships meaningful, crawlable HTML before client JavaScript runs.
 *
 * The whole step is guarded: if anything fails, the build still succeeds and
 * the site degrades gracefully to client-side rendering (the previous
 * behavior) rather than breaking the deployment.
 *
 * Run with: node scripts/prerender.mjs
 */
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const ssrOutDir = resolve(root, "dist-ssr");
const indexPath = resolve(root, "dist/index.html");
const ROOT_MARKER = '<div id="root"></div>';

try {
  const { build } = await import("vite");

  // SSR-bundle the prerender entry (uses vite.config alias/asset resolution;
  // production mode, so the dev-only lovable-tagger plugin is not applied).
  await build({
    logLevel: "warn",
    build: {
      ssr: "src/entry-prerender.tsx",
      outDir: "dist-ssr",
      emptyOutDir: true,
    },
  });

  const entryUrl = pathToFileURL(resolve(ssrOutDir, "entry-prerender.js")).href;
  const { render } = await import(entryUrl);
  const appHtml = render();

  let html = readFileSync(indexPath, "utf8");
  if (!html.includes(ROOT_MARKER)) {
    throw new Error(`could not find '${ROOT_MARKER}' in dist/index.html`);
  }
  html = html.replace(ROOT_MARKER, `<div id="root">${appHtml}</div>`);
  writeFileSync(indexPath, html);

  console.log(
    `prerender: injected ${appHtml.length} bytes of homepage HTML into dist/index.html`,
  );
} catch (err) {
  console.warn(
    `prerender: skipped (falling back to client-side rendering) — ${err?.message ?? err}`,
  );
} finally {
  rmSync(ssrOutDir, { recursive: true, force: true });
}
