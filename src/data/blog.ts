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
  | { type: "image"; src: string; alt: string }
  | { type: "video"; youTubeId: string; title: string; label?: string };

/** A post author with byline credentials and an "About the Author" bio. */
export interface Author {
  /** Full display name, e.g. "Edward Foxworth III". */
  name: string;
  /** Post-nominal credentials shown after the name, e.g. "MBA, MAET". */
  credentials: string;
  /** Short role/title line, e.g. "Founder & CEO of APEX Leadership Academy". */
  title: string;
  /** Absolute-from-root path to the author's headshot (WebP). */
  photo: string;
  /** Descriptive alt text for the author's headshot. */
  photoAlt: string;
  /** Ordered paragraphs that make up the "About the Author" bio. */
  bio: string[];
}

/**
 * Edward Foxworth III — creator of LaunchPad Financial Literacy and the author
 * of the blog. Single source of truth for the byline and "About the Author"
 * card rendered on each post.
 */
export const EDWARD_FOXWORTH: Author = {
  name: "Edward Foxworth III",
  credentials: "MBA, MAET",
  title: "Founder & CEO, APEX Leadership Academy · Creator of LaunchPad Financial Literacy",
  photo: "/images/author-edward-foxworth.webp",
  photoAlt: "Portrait of Edward Foxworth III, founder of LaunchPad Financial Literacy.",
  bio: [
    "Edward Foxworth III, MBA, MAET is the Founder & CEO of APEX Leadership Academy, a nonprofit organization committed to preparing young people for lifelong success through leadership development, financial education, entrepreneurship, and workforce readiness. He is also the creator of LaunchPad Financial Literacy, an engaging financial education initiative that helps students develop the knowledge, confidence, and practical skills needed to make informed financial decisions.",
    "As more states require personal finance education for high school graduation, Edward created LaunchPad Financial Literacy with a simple belief: every student deserves the opportunity to graduate with the financial knowledge and confidence to build a successful future. Today, LaunchPad partners with schools, youth organizations, and community leaders to deliver engaging, standards-aligned financial education that prepares students for the financial opportunities and responsibilities of adulthood.",
    "The ELEVATE 1M Initiative is LaunchPad's national campaign with the goal of empowering one million young people by 2035 through high-quality financial literacy education. By bringing together educators, schools, nonprofits, employers, and community partners, the initiative is helping create a generation of financially capable young adults prepared to succeed in college, careers, entrepreneurship, and life.",
    "Learn more about LaunchPad Financial Literacy and the ELEVATE 1M Initiative at www.LaunchPadFinancialLiteracy.com.",
  ],
};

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
  /** Author display name / credentials (byline text). */
  author: string;
  /** Full author profile used for the byline link and "About the Author" card. */
  authorProfile: Author;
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
    slug: "small-savings-can-lead-to-big-opportunities",
    metaTitle: "Small Savings Can Lead to Big Opportunities",
    metaDescription:
      "Saving doesn't start with extra money — it starts with a habit. Learn how small, consistent savings build confidence and discipline, and how LaunchPad helps students begin.",
    h1: "Small Savings Can Lead to Big Opportunities",
    excerpt:
      "Saving doesn't begin when there's money left over — it begins with the habit. Here's how small, consistent savings build a lifelong money mindset.",
    author: "Edward Foxworth III, MBA, MAET",
    authorProfile: EDWARD_FOXWORTH,
    datePublished: "2026-08-03",
    heroImage: "/images/small-savings-big-opportunities.webp",
    heroImageAlt:
      "A student drops a coin into a clear piggy bank while a tablet shows a savings tracker with goals for a first car fund and college textbooks, a graduate pictured in the background.",
    content: [
      {
        type: "paragraph",
        text: "Many families believe saving begins when there is extra money left over. In reality, saving begins with building the habit.",
      },
      {
        type: "heading",
        text: "Why it matters",
      },
      {
        type: "paragraph",
        text: "Students can become successful savers by consistently setting aside even small amounts of money.",
      },
      {
        type: "heading",
        text: "The opportunity",
      },
      {
        type: "paragraph",
        text: "Simple savings goals help students build confidence, discipline, and a long-term mindset.",
      },
      {
        type: "heading",
        text: "LaunchPad in action",
      },
      {
        type: "paragraph",
        text: "\"The greatest success wasn't what students remembered for the test. It was watching them begin to think differently about their future.\" — Summer School Program Director",
      },
      {
        type: "heading",
        text: "Experience LaunchPad Financial Literacy",
      },
      {
        type: "paragraph",
        text: "Watch a quick overview of how LaunchPad helps students build real-world money skills:",
      },
      {
        type: "video",
        youTubeId: "QE-vo-2V6Dg",
        title: "LaunchPad Financial Literacy overview",
        label: "Watch the LaunchPad overview",
      },
      {
        type: "heading",
        text: "Ready to bring LaunchPad to your organization?",
      },
      {
        type: "paragraph",
        text: "Discover how the LaunchPad Financial Literacy Series and The Digital Experience are helping schools, youth organizations, summer camps, and community partners prepare students with practical money management skills. Learn more at www.LaunchPadFinancialLiteracy.com.",
      },
    ],
  },
  {
    slug: "why-your-first-paycheck-matters-more-than-you-think",
    metaTitle: "Why Your First Paycheck Matters More Than You Think",
    metaDescription:
      "A first paycheck brings surprises — taxes, deductions, take-home pay. Learn why understanding your paycheck builds financial confidence and how LaunchPad helps students prepare.",
    h1: "Why Your First Paycheck Matters More Than You Think",
    excerpt:
      "A first paycheck is exciting — until taxes and deductions surprise you. Here's why understanding your paycheck early builds lifelong financial confidence.",
    author: "Edward Foxworth III, MBA, MAET",
    authorProfile: EDWARD_FOXWORTH,
    datePublished: "2026-08-02",
    heroImage: "/images/why-your-first-paycheck-matters.webp",
    heroImageAlt:
      "A young professional reviews her first paycheck beside a laptop paycheck dashboard breaking down federal income tax, state tax and FICA, retirement and benefits, and net take-home pay.",
    content: [
      {
        type: "paragraph",
        text: "Receiving a first paycheck is exciting, but many students are surprised by taxes and deductions. Understanding a paycheck before entering the workforce builds confidence.",
      },
      {
        type: "heading",
        text: "Why it matters",
      },
      {
        type: "paragraph",
        text: "A paycheck represents more than income—it represents responsibility and an opportunity to build lifelong financial habits.",
      },
      {
        type: "heading",
        text: "The opportunity",
      },
      {
        type: "paragraph",
        text: "Parents and educators can use a first paycheck to teach saving, budgeting, and planning ahead.",
      },
      {
        type: "heading",
        text: "LaunchPad in action",
      },
      {
        type: "paragraph",
        text: "\"Our students really enjoyed the course content and videos. They left feeling more prepared for the financial decisions they'll soon be making.\" — Youth Program Director",
      },
      {
        type: "heading",
        text: "Experience LaunchPad Financial Literacy",
      },
      {
        type: "paragraph",
        text: "Watch a quick overview of how LaunchPad helps students build real-world money skills:",
      },
      {
        type: "video",
        youTubeId: "UN2i-BsFmXM",
        title: "LaunchPad Financial Literacy overview",
        label: "Watch the LaunchPad overview",
      },
      {
        type: "heading",
        text: "Ready to bring LaunchPad to your organization?",
      },
      {
        type: "paragraph",
        text: "Discover how the LaunchPad Financial Literacy Series and The Digital Experience are helping schools, youth organizations, summer camps, and community partners prepare students with practical money management skills. Learn more at www.LaunchPadFinancialLiteracy.com.",
      },
    ],
  },
  {
    slug: "35-states-require-financial-literacy-is-your-student-ready",
    metaTitle: "35 States Require Financial Literacy: Is Your Student Ready?",
    metaDescription:
      "35 states now require personal finance to graduate. Learn why financial literacy matters for students and how LaunchPad prepares them with real-world money skills.",
    h1: "35 States Require Financial Literacy. Is Your Student Ready?",
    excerpt:
      "Financial literacy is no longer optional — 35 states now require personal finance to graduate. Here's why it matters and how to prepare students for the money decisions ahead.",
    author: "Edward Foxworth III, MBA, MAET",
    authorProfile: EDWARD_FOXWORTH,
    datePublished: "2026-08-01",
    heroImage: "/images/35-states-require-financial-literacy.webp",
    heroImageAlt:
      "A teacher points to a U.S. map highlighting the 35 states that require financial literacy, with budgeting, credit score, savings, and investing dashboards, as students follow along on laptops.",
    content: [
      {
        type: "paragraph",
        text: "Financial literacy is no longer considered an optional life skill. Today, 35 states—and the number continues to grow—require students to complete personal finance before graduating high school. Students don't suddenly become financially responsible on graduation day. They learn those habits over time, through education and practice.",
      },
      {
        type: "heading",
        text: "Why it matters",
      },
      {
        type: "paragraph",
        text: "Students are already making financial decisions through birthday money, gift cards, online shopping, and part-time jobs. Financial literacy helps them build the habits that shape tomorrow.",
      },
      {
        type: "heading",
        text: "The opportunity",
      },
      {
        type: "paragraph",
        text: "Schools, parents, and community organizations can prepare students through practical lessons in budgeting, saving, credit, banking, and goal setting.",
      },
      {
        type: "heading",
        text: "LaunchPad in action",
      },
      {
        type: "paragraph",
        text: "\"Students who normally didn't participate were asking questions about budgeting, saving, and credit. They were connecting what they learned in class to situations they were seeing at home.\" — Middle School Teacher",
      },
      {
        type: "heading",
        text: "Experience LaunchPad Financial Literacy",
      },
      {
        type: "paragraph",
        text: "Watch a quick overview of how LaunchPad helps students build real-world money skills:",
      },
      {
        type: "video",
        youTubeId: "5ev4zKRHSds",
        title: "LaunchPad Financial Literacy overview",
        label: "Watch the LaunchPad overview",
      },
      {
        type: "heading",
        text: "Ready to bring LaunchPad to your organization?",
      },
      {
        type: "paragraph",
        text: "Discover how the LaunchPad Financial Literacy Series and The Digital Experience are helping schools, youth organizations, summer camps, and community partners prepare students with practical money management skills. Learn more at www.LaunchPadFinancialLiteracy.com.",
      },
    ],
  },
  {
    slug: "how-schools-meet-state-financial-literacy-requirements",
    metaTitle: "How Schools Meet State Financial Literacy Requirements",
    metaDescription:
      "35 states now require a personal finance course to graduate. See how schools meet state financial literacy requirements with LaunchPad's curriculum.",
    h1: "How Schools Are Meeting State Financial Literacy Requirements",
    excerpt:
      "With 35 states now requiring a personal finance course to graduate, schools need an engaging, standards-aligned curriculum. Here's how LaunchPad helps them deliver it.",
    author: "Edward Foxworth III, MBA, MAET",
    authorProfile: EDWARD_FOXWORTH,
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
      block.type === "heading" || block.type === "paragraph"
        ? total + block.text.trim().split(/\s+/).length
        : total,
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
  const profile = post.authorProfile;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.h1,
    description: post.metaDescription,
    image: `${SITE_URL}${post.heroImage}`,
    datePublished: post.datePublished,
    dateModified: post.datePublished,
    author: {
      "@type": "Person",
      name: profile.name,
      jobTitle: profile.title,
      image: `${SITE_URL}${profile.photo}`,
      description: profile.bio[0],
      url: "https://launchpadfinancialliteracy.com",
    },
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
