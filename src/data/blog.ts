/**
 * Blog content for the LaunchPad application subdomain.
 *
 * Posts are authored as plain data (single source of truth for both the
 * client-rendered blog pages and the build-time prerenderer in
 * `scripts/prerender.mjs`). Each post carries its own SEO metadata — an
 * optimized `metaTitle`/`metaDescription` distinct from the on-page `h1` — so
 * the {@link Seo} component and the prerendered `<head>` stay consistent.
 */

import { SITE_URL, SITE_NAME, canonicalUrl } from "@/lib/seo";

/** A single rendered block within a post body. */
export type BlogBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "image"; src: string; alt: string };

/** A published blog post. */
export interface BlogPost {
  /** URL slug (kebab-case); the post lives at `/blog/<slug>`. */
  slug: string;
  /** Optimized meta/browser title (used verbatim, no brand suffix appended). */
  metaTitle: string;
  /** Optimized meta description (~150 chars) for search snippets. */
  metaDescription: string;
  /** Visible on-page `<h1>` headline. */
  h1: string;
  /** One-line summary shown on the blog index and used for social/OG text. */
  excerpt: string;
  /** Author display name / credentials. */
  author: string;
  /** ISO date the post was published (YYYY-MM-DD). */
  datePublished: string;
  /** Absolute-from-root path to the hero image (WebP). */
  heroImage: string;
  /** Descriptive alt text for the hero image. */
  heroImageAlt: string;
  /** Ordered content blocks that make up the post body. */
  content: BlogBlock[];
}

/**
 * All published posts, newest first. Add new entries to the front of this
 * array; the blog index, sitemap, and prerenderer all read from it.
 */
export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-schools-meet-state-financial-literacy-requirements",
    metaTitle: "How Schools Meet State Financial Literacy Requirements",
    metaDescription:
      "35 states now require a personal finance course to graduate. See how schools meet state financial literacy requirements with LaunchPad's curriculum.",
    h1: "How Schools Are Meeting State Financial Literacy Requirements",
    excerpt:
      "With 35 states now requiring a personal finance course to graduate, schools need an engaging, standards-aligned curriculum. Here's how LaunchPad helps them deliver it.",
    author: "Edward Foxworth III, MBA, MAET",
    datePublished: "2026-07-31",
    heroImage: "/images/image_01.webp",
    heroImageAlt:
      "Students learning personal finance in a classroom as their school meets state financial literacy graduation requirements with LaunchPad.",
    content: [
      {
        type: "paragraph",
        text: "Financial literacy is no longer viewed as an optional enrichment activity—it has become an essential life skill. Today, 35 states—and a growing number each year—have enacted legislation requiring students to complete a personal finance course before graduating from high school. As these requirements continue to expand, school districts and youth-serving organizations are seeking engaging, standards-aligned solutions that prepare students to make informed financial decisions throughout their lives.",
      },
      {
        type: "paragraph",
        text: "From budgeting and saving to understanding credit, banking, taxes, and investing, today's students need practical financial knowledge that extends well beyond the classroom.",
      },
      {
        type: "paragraph",
        text: "The challenge for many educators is finding a comprehensive, engaging, and easy-to-implement curriculum that meets state standards while keeping students actively involved in the learning process.",
      },
      {
        type: "heading",
        text: "A complete financial literacy curriculum",
      },
      {
        type: "paragraph",
        text: "LaunchPad Financial Literacy was created to meet that need.",
      },
      {
        type: "paragraph",
        text: "The LaunchPad Financial Literacy Series provides schools, youth organizations, after-school programs, and community partners with a complete financial education curriculum designed to help students develop real-world money management skills. Through interactive lessons, assessments, engaging classroom discussions, and practical examples, students gain the knowledge and confidence needed to make sound financial decisions today while preparing for tomorrow.",
      },
      {
        type: "paragraph",
        text: "LaunchPad's success is already being demonstrated through partnerships with respected educational and youth-serving organizations, including Sound Mind, Sound Body, Franklin-Wright Settlements, and Healthy Kidz, Inc. These collaborations have helped introduce financial literacy to hundreds of students through school-year programming, summer learning experiences, and youth development initiatives. By meeting students where they are and presenting financial concepts in relatable, age-appropriate ways, LaunchPad has proven to be an engaging and impactful resource for educators and program leaders alike.",
      },
      {
        type: "image",
        src: "/images/image_02.webp",
        alt: "Students collaborating on a hands-on personal finance activity during a LaunchPad financial literacy lesson.",
      },
      {
        type: "heading",
        text: "The Digital Experience: flexible, self-paced learning",
      },
      {
        type: "paragraph",
        text: "For organizations seeking even greater flexibility, The Digital Experience delivers the same high-quality curriculum through an interactive online learning platform. Students complete pre-assessments, participate in engaging lessons, reinforce learning through built-in activities, receive immediate feedback, and demonstrate mastery through post-assessments—all at their own pace. Educators benefit from an easy-to-manage platform that simplifies implementation while providing meaningful insight into student progress.",
      },
      {
        type: "paragraph",
        text: "Whether implemented during the school day, in after-school programs, summer learning initiatives, workforce development programs, or family engagement events, LaunchPad offers a turnkey solution that supports financial literacy goals while preparing students for the financial decisions they will face throughout their lives.",
      },
      {
        type: "image",
        src: "/images/image_03.webp",
        alt: "A student completing an interactive online financial literacy lesson on the LaunchPad Digital Experience platform.",
      },
      {
        type: "heading",
        text: "Preparing students for the future",
      },
      {
        type: "paragraph",
        text: "As expectations for financial education continue to grow, providing students with practical financial knowledge is one of the most valuable investments a school or organization can make. Financial literacy empowers young people to make informed decisions, avoid costly financial mistakes, and pursue opportunities with confidence.",
      },
      {
        type: "paragraph",
        text: "The future belongs to students who are prepared—not only academically, but financially. LaunchPad Financial Literacy is proud to partner with schools and youth organizations that are making that vision a reality.",
      },
      {
        type: "paragraph",
        text: "To learn more about the LaunchPad Financial Literacy Series and The Digital Experience, visit www.LaunchPadFinancialLiteracy.com and discover how your school or organization can prepare students for a lifetime of financial success.",
      },
    ],
  },
];

/**
 * Returns every published post, newest first.
 *
 * @returns The full list of {@link BlogPost} entries.
 */
export function getAllPosts(): BlogPost[] {
  return BLOG_POSTS;
}

/**
 * Looks up a post by its URL slug.
 *
 * @param slug - The post slug from the `/blog/:slug` route.
 * @returns The matching {@link BlogPost}, or `undefined` if none matches.
 */
export function getPostBySlug(slug: string | undefined): BlogPost | undefined {
  if (!slug) return undefined;
  return BLOG_POSTS.find((post) => post.slug === slug);
}

/**
 * Estimates reading time from a post's body at ~200 words per minute.
 *
 * @param post - The post to measure.
 * @returns Whole-minute reading estimate (minimum 1).
 */
export function getReadingMinutes(post: BlogPost): number {
  const words = post.content.reduce(
    (total, block) =>
      block.type === "image"
        ? total
        : total + block.text.trim().split(/\s+/).length,
    0,
  );
  return Math.max(1, Math.round(words / 200));
}

/**
 * Builds the canonical `/blog/<slug>` path for a post.
 *
 * @param post - The post to link to.
 * @returns The root-relative post path.
 */
export function getPostPath(post: BlogPost): string {
  return `/blog/${post.slug}`;
}

/**
 * Builds schema.org `BlogPosting` structured data for a post. Shared by the
 * client-side {@link Seo} component and the build-time prerenderer so the
 * JSON-LD emitted in both paths is identical.
 *
 * @param post - The post to describe.
 * @returns A JSON-LD object ready to serialize.
 */
export function buildBlogPostingJsonLd(post: BlogPost): Record<string, unknown> {
  const url = canonicalUrl(getPostPath(post));
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.h1,
    description: post.metaDescription,
    image: `${SITE_URL}${post.heroImage}`,
    datePublished: post.datePublished,
    dateModified: post.datePublished,
    author: { "@type": "Person", name: post.author },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/favicon.png`,
      },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    inLanguage: "en",
  };
}

/**
 * Formats an ISO date (YYYY-MM-DD) as a human-readable US date.
 *
 * @param iso - The ISO date string.
 * @returns A formatted date such as "July 31, 2026".
 */
export function formatPostDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
