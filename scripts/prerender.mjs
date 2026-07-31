/**
 * Build-time prerendering for the public pages: the homepage ("/"), the blog
 * index ("/blog"), and every blog post ("/blog/<slug>").
 *
 * Runs after `vite build`. It performs a small SSR build of
 * `src/entry-prerender.tsx`, renders each public route to an HTML string, and
 * writes a static file per route (e.g. `dist/blog/<slug>/index.html`) with the
 * route's markup injected into `#root` and its `<head>` (title, description,
 * canonical, Open Graph, JSON-LD) rewritten to match. This ships meaningful,
 * crawlable HTML with correct per-page metadata before client JS runs.
 *
 * The whole step is guarded: if anything fails, the build still succeeds and
 * the site degrades gracefully to client-side rendering rather than breaking
 * the deployment.
 *
 * Run with: node scripts/prerender.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const ssrOutDir = resolve(root, "dist-ssr");
const distDir = resolve(root, "dist");
const indexPath = join(distDir, "index.html");
const ROOT_MARKER = '<div id="root"></div>';
const ORIGIN = "https://app.launchpadfinancialliteracy.com";
const DEFAULT_OG_IMAGE = `${ORIGIN}/social-card.png`;
const DEFAULT_OG_IMAGE_ALT =
  "LaunchPad Money Mentor — financial literacy program for schools and teachers";

/**
 * Escapes a string for safe insertion into double-quoted HTML attributes and
 * text content.
 *
 * @param {string} value - The raw value.
 * @returns {string} The escaped value.
 */
function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Builds a route's HTML file contents from the base template.
 *
 * @param {string} template - The built `dist/index.html` contents.
 * @param {{ html: string, head: object }} route - Rendered markup + head meta.
 * @param {{ title: string, description: string }} home - Homepage head values
 *   present in the template, replaced for non-home routes.
 * @returns {string} The route's HTML document.
 */
function buildRouteHtml(template, route, home) {
  const { html, head } = route;
  let out = template;

  // Inject prerendered markup and mark which path this file was rendered for.
  out = out.replace(ROOT_MARKER, `<div id="root">${html}</div>`);
  out = out.replace(
    'window.__PRERENDERED_PATH__ = "/";',
    `window.__PRERENDERED_PATH__ = ${JSON.stringify(head.path)};`,
  );

  // The homepage template head is already correct; only rewrite for others.
  if (head.path !== "/") {
    const title = escapeHtml(head.title);
    const description = escapeHtml(head.description);

    // title / og:title / twitter:title all carry the homepage title verbatim.
    out = out.split(escapeHtml(home.title)).join(title);
    // description / og:description / twitter:description.
    out = out.split(escapeHtml(home.description)).join(description);

    // canonical href + og:url (origin with a bare trailing slash only).
    out = out.split(`${ORIGIN}/"`).join(`${ORIGIN}${head.path}"`);

    // og:type.
    if (head.type && head.type !== "website") {
      out = out.replace(
        'property="og:type" content="website"',
        `property="og:type" content="${head.type}"`,
      );
    }

    // Social image + alt overrides.
    if (head.image) {
      out = out.split(DEFAULT_OG_IMAGE).join(escapeHtml(head.image));
    }
    if (head.imageAlt) {
      out = out.split(escapeHtml(DEFAULT_OG_IMAGE_ALT)).join(escapeHtml(head.imageAlt));
    }

    // Per-page JSON-LD.
    if (head.jsonLd) {
      const script = `<script type="application/ld+json">${JSON.stringify(
        head.jsonLd,
      )}</script>`;
      out = out.replace("</head>", `    ${script}\n  </head>`);
    }
  }

  return out;
}

/**
 * Resolves the output file path for a route path.
 *
 * @param {string} path - The route path (e.g. "/", "/blog", "/blog/x").
 * @returns {string} The absolute output file path under `dist/`.
 */
function outputPathFor(path) {
  if (path === "/") return indexPath;
  return join(distDir, path.replace(/^\/+/, ""), "index.html");
}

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
  const { getPrerenderRoutes, renderRoute } = await import(entryUrl);

  const template = readFileSync(indexPath, "utf8");
  if (!template.includes(ROOT_MARKER)) {
    throw new Error(`could not find '${ROOT_MARKER}' in dist/index.html`);
  }

  const routes = getPrerenderRoutes();
  const home = routes.find((r) => r.head.path === "/")?.head ?? {
    title: "",
    description: "",
  };

  if (!template.includes(home.title)) {
    console.warn(
      "prerender: homepage title not found in template — blog head rewrites may be incomplete",
    );
  }

  let count = 0;
  for (const route of routes) {
    const html = renderRoute(route);
    const doc = buildRouteHtml(template, { html, head: route.head }, home);
    const outPath = outputPathFor(route.head.path);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, doc);
    count += 1;
    console.log(
      `prerender: ${route.head.path} → ${outPath.replace(root, ".")} (${html.length} bytes)`,
    );
  }

  console.log(`prerender: wrote ${count} page(s)`);
} catch (err) {
  console.warn(
    `prerender: skipped (falling back to client-side rendering) — ${err?.message ?? err}`,
  );
} finally {
  rmSync(ssrOutDir, { recursive: true, force: true });
}
