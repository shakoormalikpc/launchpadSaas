import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays } from "lucide-react";
import { format } from "date-fns";
import { Seo } from "@/components/seo/Seo";
import { getAllPosts, urlForImage } from "@/lib/sanity";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";

/**
 * Formats an ISO date into a human-readable label, tolerating null dates.
 *
 * @param iso - ISO date string, or null.
 * @returns A formatted date (e.g. "August 8, 2026"), or an empty string.
 */
function formatDate(iso: string | null): string {
  if (!iso) return "";
  return format(new Date(iso), "MMMM d, yyyy");
}

/**
 * Sanity-powered blog index. Fetches published posts from the Content Lake and
 * lists them as cards linking to each article.
 *
 * @returns The rendered blog index page.
 */
export default function CmsBlogIndex() {
  const {
    data: posts,
    isLoading,
    isError,
  } = useQuery({ queryKey: ["sanity", "posts"], queryFn: getAllPosts });

  return (
    <div className="min-h-screen bg-background font-sans">
      <Seo
        title="Blog | LaunchPad"
        titleFull
        description="Insights on financial literacy education, state personal finance requirements, and teaching real-world money skills in K-12 schools."
        path="/blog-cms"
      />

      <MarketingHeader />

      <main>
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-6 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground font-display leading-tight">
            Blog
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Insights on financial literacy education, state personal finance requirements, and
            helping students build real-world money skills.
          </p>
        </section>

        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
          {isLoading && (
            <p className="text-center text-muted-foreground">Loading posts…</p>
          )}

          {isError && (
            <p className="text-center text-destructive">
              Couldn't load posts. Please try again later.
            </p>
          )}

          {!isLoading && !isError && posts?.length === 0 && (
            <p className="text-center text-muted-foreground">
              No posts yet. Add one in the Studio and it'll appear here.
            </p>
          )}

          <div className="grid grid-cols-1 gap-10">
            {posts?.map((post) => (
              <article
                key={post._id}
                className="group overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-shadow hover:shadow-card"
              >
                <Link to={`/blog-cms/${post.slug}`} className="block">
                  {post.mainImage?.asset?._ref && (
                    <img
                      src={urlForImage(post.mainImage).width(1376).height(768).fit("crop").auto("format").url()}
                      alt={post.mainImage.alt ?? post.title}
                      width={1376}
                      height={768}
                      className="w-full h-auto"
                    />
                  )}
                  <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {post.publishedAt && (
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {formatDate(post.publishedAt)}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-3 text-2xl font-bold text-foreground group-hover:text-primary">
                      {post.title}
                    </h2>
                    {post.excerpt && (
                      <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
                    )}
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                      Read article
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
