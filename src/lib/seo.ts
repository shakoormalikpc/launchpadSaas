/**
 * Central SEO configuration and helpers for the LaunchPad SPA.
 *
 * Because the app is client-side rendered (Vite + React, no SSR), per-route
 * metadata is applied at runtime by the {@link Seo} component. These constants
 * keep the canonical hostname, brand name, and default social image in one
 * place so titles, canonical URLs, and Open Graph tags stay consistent.
 */

/** Canonical origin (preferred hostname, HTTPS, no trailing slash). */
export const SITE_URL = "https://app.launchpadfinancialliteracy.com";

/** Human-readable brand / site name used in titles and og:site_name. */
export const SITE_NAME = "LaunchPad Money Mentor";

/** Default social share image (absolute URL, must be publicly reachable). */
export const DEFAULT_OG_IMAGE = `${SITE_URL}/social-card.png`;

/** Intrinsic dimensions of {@link DEFAULT_OG_IMAGE} (1200x630 card). */
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

/** Default alt text for the social share image. */
export const DEFAULT_OG_IMAGE_ALT =
  "LaunchPad Money Mentor — financial literacy program for schools and teachers";

/** Default locale advertised to social crawlers. */
export const SITE_LOCALE = "en_US";

/** Twitter handle for twitter:site / twitter:creator. */
export const TWITTER_HANDLE = "@LaunchPadMoney";

/**
 * Returns the current calendar year. Centralised so year-bearing copy (e.g. the
 * homepage meta description and footer) stays fresh automatically — never
 * hardcode the year.
 *
 * @returns The current four-digit year (e.g. 2027).
 */
export function getCurrentYear(): number {
  return new Date().getFullYear();
}

/**
 * Builds an absolute, canonicalised URL for a given route path.
 *
 * @param path - Route path beginning with "/" (query/hash are stripped).
 * @returns Absolute HTTPS URL on the preferred hostname, without a trailing
 *   slash except for the root path.
 */
export function canonicalUrl(path: string): string {
  const cleanPath = (path || "/").split(/[?#]/)[0];
  if (cleanPath === "/" || cleanPath === "") return `${SITE_URL}/`;
  const normalised = cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
  return `${SITE_URL}${normalised.replace(/\/+$/, "")}`;
}
