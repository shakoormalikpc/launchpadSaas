import type { PortableTextBlock } from "@portabletext/react";

/**
 * A Sanity image asset reference as returned by GROQ. The `asset._ref` is
 * resolved to a URL via the image URL builder in `@/lib/sanity`.
 */
export interface SanityImage {
  asset?: { _ref: string; _type: string };
  hotspot?: { x: number; y: number };
  crop?: { top: number; bottom: number; left: number; right: number };
  alt?: string;
}

/**
 * An inline YouTube embed block within a Portable Text body. Rendered through
 * the site's click-to-play {@link VideoEmbed} facade.
 */
export interface SanityYouTube {
  _type: "youtube";
  videoId: string;
  title?: string;
  label?: string;
}

/** Fields needed to render a post in the blog listing. */
export interface SanityPostSummary {
  _id: string;
  title: string;
  slug: string;
  publishedAt: string | null;
  excerpt: string | null;
  mainImage: SanityImage | null;
}

/** A full post, including the Portable Text body for the detail page. */
export interface SanityPost extends SanityPostSummary {
  body: PortableTextBlock[] | null;
}
