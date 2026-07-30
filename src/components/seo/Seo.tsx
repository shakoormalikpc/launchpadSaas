import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  SITE_NAME,
  SITE_LOCALE,
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_ALT,
  OG_IMAGE_WIDTH,
  OG_IMAGE_HEIGHT,
  TWITTER_HANDLE,
  canonicalUrl,
} from "@/lib/seo";

/**
 * Props for the {@link Seo} head manager.
 */
export interface SeoProps {
  /** Page title (brand suffix is appended automatically unless `titleFull`). */
  title: string;
  /** Meta description for this page. */
  description?: string;
  /** Canonical path (defaults to the current location pathname). */
  path?: string;
  /** When true, emit `noindex` so the page is excluded from search results. */
  noindex?: boolean;
  /** When true, emit `nofollow` alongside the robots directive. */
  nofollow?: boolean;
  /** Absolute Open Graph / Twitter image URL. */
  image?: string;
  /** Alt text describing the social image. */
  imageAlt?: string;
  /** Open Graph object type. */
  type?: "website" | "article";
  /** Use the title verbatim, without appending the brand name. */
  titleFull?: boolean;
  /** Optional JSON-LD structured data object(s) for this page. */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

/** data-attribute marking head elements this component owns, for cleanup. */
const MANAGED = "data-seo-managed";

/**
 * Ensures a `<meta>` tag with the given key/attribute exists and sets its
 * content. Tags are tagged with a data attribute so they can be reconciled.
 *
 * @param attr - Either "name" or "property".
 * @param key - The meta key (e.g. "description", "og:title").
 * @param content - The value to assign.
 * @returns Nothing; mutates the document head.
 */
function setMeta(attr: "name" | "property", key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    el.setAttribute(MANAGED, "");
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/**
 * Ensures a single `<link rel="canonical">` exists and points at `href`.
 *
 * @param href - The absolute canonical URL.
 * @returns Nothing; mutates the document head.
 */
function setCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Renders no visible UI; imperatively syncs per-route SEO tags (title,
 * description, canonical, robots, Open Graph, Twitter, JSON-LD) into the
 * document head. Safe for a client-rendered SPA — Googlebot executes the JS
 * and honours the resulting `robots`/canonical tags.
 *
 * @param props - {@link SeoProps} describing the current page.
 * @returns `null` (head-only side effects).
 */
export function Seo({
  title,
  description,
  path,
  noindex = false,
  nofollow = false,
  image = DEFAULT_OG_IMAGE,
  imageAlt = DEFAULT_OG_IMAGE_ALT,
  type = "website",
  titleFull = false,
  jsonLd,
}: SeoProps): null {
  const location = useLocation();
  const resolvedPath = path ?? location.pathname;
  const url = canonicalUrl(resolvedPath);
  const fullTitle = titleFull ? title : `${title} | ${SITE_NAME}`;

  useEffect(() => {
    document.title = fullTitle;

    const robots = `${noindex ? "noindex" : "index"}, ${nofollow ? "nofollow" : "follow"}`;
    setMeta("name", "robots", robots);

    if (description) setMeta("name", "description", description);

    setCanonical(url);

    // Open Graph
    setMeta("property", "og:title", fullTitle);
    if (description) setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("property", "og:type", type);
    setMeta("property", "og:site_name", SITE_NAME);
    setMeta("property", "og:locale", SITE_LOCALE);
    setMeta("property", "og:image", image);
    setMeta("property", "og:image:width", String(OG_IMAGE_WIDTH));
    setMeta("property", "og:image:height", String(OG_IMAGE_HEIGHT));
    setMeta("property", "og:image:alt", imageAlt);

    // Twitter
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:site", TWITTER_HANDLE);
    setMeta("name", "twitter:title", fullTitle);
    if (description) setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", image);
    setMeta("name", "twitter:image:alt", imageAlt);

    // JSON-LD structured data (page-scoped; removed on unmount)
    let script: HTMLScriptElement | null = null;
    if (jsonLd) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute(MANAGED, "page-jsonld");
      script.text = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }

    return () => {
      if (script && script.parentNode) script.parentNode.removeChild(script);
    };
  }, [fullTitle, description, url, noindex, nofollow, image, imageAlt, type, jsonLd]);

  return null;
}

export default Seo;
