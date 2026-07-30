import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import Home from "./pages/Home";

/**
 * Renders the public homepage to a static HTML string at build time.
 *
 * Consumed by `scripts/prerender.mjs`, which injects the result into
 * `dist/index.html`'s `#root` so search engines and first paint get real,
 * crawlable homepage content before client-side JavaScript executes. Only the
 * public `Home` component is rendered here — no auth providers or private
 * routes — so no application/user state is ever baked into the static HTML.
 *
 * @returns The prerendered homepage markup for the `#root` container.
 */
export function render(): string {
  return renderToString(
    <StaticRouter location="/">
      <Home />
    </StaticRouter>,
  );
}
