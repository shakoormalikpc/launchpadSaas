import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import Home from "./pages/Home";
import BlogIndex from "./pages/blog/BlogIndex";
import { BlogPostView } from "./pages/blog/BlogPostView";
import Author from "./pages/Author";
import Contact from "./pages/Contact";
import {
  getAllPosts,
  getPostPath,
  buildBlogPostingJsonLd,
  EDWARD_FOXWORTH,
} from "./data/blog";
import { SITE_URL } from "./lib/seo";

/**
 * Head metadata for a prerendered route. `scripts/prerender.mjs` uses this to
 * rewrite the static `<head>` in `dist/index.html` so each generated file ships
 * the correct title, description, canonical URL, Open Graph type/image, and
 * (optionally) JSON-LD before client JavaScript runs.
 */
export interface RouteHead {
  /** Full document title (used verbatim). */
  title: string;
  /** Meta description. */
  description: string;
  /** Root-relative canonical path (e.g. "/blog/..."). */
  path: string;
  /** Open Graph object type. */
  type: "website" | "article";
  /** Absolute social image URL, if the route overrides the default card. */
  image?: string;
  /** Alt text for the social image, if overridden. */
  imageAlt?: string;
  /** Optional JSON-LD to inject into the head. */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

/** A route to prerender: its path, the element to render, and its head meta. */
export interface PrerenderRoute {
  path: string;
  element: ReactElement;
  head: RouteHead;
}

/**
 * Every public route to prerender into its own static HTML file. The homepage
 * (`/`) head is already correct in `index.html`, so its `head` mirrors those
 * static values (the prerenderer treats "/" as a no-op head rewrite).
 *
 * @returns The ordered list of prerender routes.
 */
export function getPrerenderRoutes(): PrerenderRoute[] {
  const routes: PrerenderRoute[] = [
    {
      path: "/",
      element: <Home />,
      head: {
        title: "K-12 Financial Literacy Curriculum for Schools | LaunchPad",
        description:
          "A K-12 financial literacy curriculum for schools: 14 interactive, standards-aligned personal finance lessons with quizzes and teacher dashboards.",
        path: "/",
        type: "website",
      },
    },
    {
      path: "/blog",
      element: <BlogIndex />,
      head: {
        title: "Financial Literacy Blog for Schools & Educators | LaunchPad",
        description:
          "Insights on financial literacy education, state personal finance requirements, and teaching real-world money skills in K-12 schools.",
        path: "/blog",
        type: "website",
      },
    },
    {
      path: "/author",
      element: <Author />,
      head: {
        title: "About the Author: Edward Foxworth III | LaunchPad",
        description:
          "Meet Edward Foxworth III, MBA, MAET — founder of APEX Leadership Academy and creator of LaunchPad Financial Literacy, empowering students with real-world money skills.",
        path: "/author",
        type: "article",
        image: `${SITE_URL}${EDWARD_FOXWORTH.photo}`,
        imageAlt: EDWARD_FOXWORTH.photoAlt,
      },
    },
    {
      path: "/contact",
      element: <Contact />,
      head: {
        title: "Contact Us | LaunchPad Money Mentor",
        description:
          "Contact LaunchPad Money Mentor. Reach our Detroit, Michigan headquarters by phone or email — we're happy to help your school or classroom.",
        path: "/contact",
        type: "website",
      },
    },
  ];

  for (const post of getAllPosts()) {
    routes.push({
      path: getPostPath(post),
      element: <BlogPostView post={post} />,
      head: {
        title: post.metaTitle,
        description: post.metaDescription,
        path: getPostPath(post),
        type: "article",
        image: `${SITE_URL}${post.heroImage}`,
        imageAlt: post.heroImageAlt,
        jsonLd: buildBlogPostingJsonLd(post),
      },
    });
  }

  return routes;
}

/**
 * Renders a single prerender route to a static HTML string for its `#root`
 * container. Only public, presentational components are rendered — no auth
 * providers or user state — so nothing user-specific is baked into the output.
 *
 * @param route - The route to render.
 * @returns The prerendered markup for the route's `#root` container.
 */
export function renderRoute(route: PrerenderRoute): string {
  return renderToString(
    <StaticRouter location={route.path}>{route.element}</StaticRouter>,
  );
}
