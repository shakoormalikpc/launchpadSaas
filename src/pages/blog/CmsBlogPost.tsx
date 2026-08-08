import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { format } from "date-fns";
import { Seo } from "@/components/seo/Seo";
import { getPostBySlug, urlForImage } from "@/lib/sanity";
import { PortableTextContent } from "@/components/blog/PortableTextContent";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import NotFound from "../NotFound";

/**
 * Route component for `/blog-cms/:slug`. Fetches a single post from Sanity and
 * renders its Portable Text body, or falls back to the 404 page.
 *
 * @returns The rendered post, a loading state, or the {@link NotFound} page.
 */
export default function CmsBlogPost() {
  const { slug } = useParams<{ slug: string }>();

  const {
    data: post,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["sanity", "post", slug],
    queryFn: () => getPostBySlug(slug as string),
    enabled: Boolean(slug),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background font-sans">
        <MarketingHeader />
        <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
          <p className="text-center text-muted-foreground">Loading…</p>
        </main>
        <MarketingFooter />
      </div>
    );
  }

  if (isError || !post) return <NotFound />;

  const heroUrl = post.mainImage?.asset?._ref
    ? urlForImage(post.mainImage).width(1376).height(768).fit("crop").auto("format").url()
    : null;

  return (
    <div className="min-h-screen bg-background font-sans">
      <Seo
        title={post.title}
        titleFull
        description={post.excerpt ?? undefined}
        path={`/blog-cms/${post.slug}`}
        type="article"
        image={heroUrl ?? undefined}
        imageAlt={post.mainImage?.alt ?? post.title}
      />

      <MarketingHeader />

      <main>
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <Link
            to="/blog-cms"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all posts
          </Link>

          <header className="mt-6 mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground font-display leading-tight">
              {post.title}
            </h1>
            {post.publishedAt && (
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" />
                  <time dateTime={post.publishedAt}>
                    {format(new Date(post.publishedAt), "MMMM d, yyyy")}
                  </time>
                </span>
              </div>
            )}
          </header>

          {heroUrl && (
            <img
              src={heroUrl}
              alt={post.mainImage?.alt ?? post.title}
              width={1376}
              height={768}
              className="mb-10 w-full h-auto rounded-2xl border border-border shadow-card"
            />
          )}

          <div className="space-y-6">
            {post.body && post.body.length > 0 ? (
              <PortableTextContent value={post.body} />
            ) : (
              <p className="text-muted-foreground">This post has no content yet.</p>
            )}
          </div>
        </article>
      </main>

      <MarketingFooter />
    </div>
  );
}
