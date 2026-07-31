import { useParams } from "react-router-dom";
import { getPostBySlug } from "@/data/blog";
import NotFound from "../NotFound";
import { BlogPostView } from "./BlogPostView";

/**
 * Route component for `/blog/:slug`. Resolves the slug to a post and renders it,
 * or falls back to the 404 page for unknown slugs.
 *
 * @returns The rendered post, or the {@link NotFound} page.
 */
export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const post = getPostBySlug(slug);

  if (!post) return <NotFound />;

  return <BlogPostView post={post} />;
}
