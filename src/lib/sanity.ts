import { createClient, type ClientConfig } from "@sanity/client";
import imageUrlBuilder from "@sanity/image-url";
import type { SanityImageSource } from "@sanity/image-url/lib/types/types";
import type { SanityPost, SanityPostSummary } from "@/types/sanity";

/**
 * Publishable Sanity connection values. These are safe to expose in the client
 * bundle. In this Vite SPA they come from `import.meta.env.VITE_*` — Next's
 * `process.env`/`NEXT_PUBLIC_*` mechanism does not exist here.
 */
const projectId = import.meta.env.VITE_SANITY_PROJECT_ID as string | undefined;
const dataset = import.meta.env.VITE_SANITY_DATASET as string | undefined;

if (!projectId || !dataset) {
  // Surfaced during development so a missing .env is obvious, rather than
  // failing with an opaque network error at query time.
  console.warn(
    "[sanity] Missing VITE_SANITY_PROJECT_ID or VITE_SANITY_DATASET — blog content will not load."
  );
}

const config: ClientConfig = {
  projectId: projectId ?? "",
  dataset: dataset ?? "production",
  apiVersion: "2026-08-08", // Pin to a date; bump deliberately when adopting new API features.
  useCdn: true, // Cached, fast reads of published content.
};

/** Shared Sanity read client for the app. */
export const sanityClient = createClient(config);

const builder = imageUrlBuilder(sanityClient);

/**
 * Builds a CDN URL for a Sanity image source (respecting hotspot/crop).
 *
 * @param source - An image field returned by a GROQ query.
 * @returns A Sanity image URL builder to chain sizing/formatting on.
 */
export function urlForImage(source: SanityImageSource) {
  return builder.image(source);
}

/** Common projection shared by list and detail queries. */
const POST_SUMMARY_FIELDS = `
  _id,
  title,
  "slug": slug.current,
  publishedAt,
  excerpt,
  mainImage
`;

/** All published posts, newest first, for the blog listing. */
const ALL_POSTS_QUERY = `*[_type == "post" && defined(slug.current)]
  | order(publishedAt desc) {
  ${POST_SUMMARY_FIELDS}
}`;

/** A single post by slug, including its Portable Text body. */
const POST_BY_SLUG_QUERY = `*[_type == "post" && slug.current == $slug][0] {
  ${POST_SUMMARY_FIELDS},
  body
}`;

/**
 * Fetches all published posts, ordered newest first.
 *
 * @returns A promise resolving to the post summaries for the listing page.
 */
export async function getAllPosts(): Promise<SanityPostSummary[]> {
  return sanityClient.fetch<SanityPostSummary[]>(ALL_POSTS_QUERY);
}

/**
 * Fetches a single post by its slug.
 *
 * @param slug - The post slug from the route params.
 * @returns A promise resolving to the post, or `null` if no match exists.
 */
export async function getPostBySlug(slug: string): Promise<SanityPost | null> {
  return sanityClient.fetch<SanityPost | null>(POST_BY_SLUG_QUERY, { slug });
}
