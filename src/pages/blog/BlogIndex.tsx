import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Clock } from "lucide-react";
import { Seo } from "@/components/seo/Seo";
import { SITE_URL } from "@/lib/seo";
import {
  getAllPosts,
  getPostPath,
  getReadingMinutes,
  formatPostDate,
  EDWARD_FOXWORTH,
} from "@/data/blog";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";

/**
 * Public, indexable blog index for the LaunchPad application subdomain. Lists
 * published posts as cards linking to each article.
 *
 * @returns The rendered blog index page.
 */
export default function BlogIndex() {
  const posts = getAllPosts();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${SITE_URL}/blog#blog`,
    name: "LaunchPad Financial Literacy Blog",
    description:
      "Insights on financial literacy education, state personal finance requirements, and teaching money skills in K-12 schools.",
    url: `${SITE_URL}/blog`,
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.h1,
      url: `${SITE_URL}${getPostPath(post)}`,
      datePublished: post.datePublished,
      author: { "@type": "Person", name: post.author },
    })),
  };

  return (
    <div className="min-h-screen bg-background font-sans">
      <Seo
        title="Financial Literacy Blog for Schools & Educators | LaunchPad"
        titleFull
        description="Insights on financial literacy education, state personal finance requirements, and teaching real-world money skills in K-12 schools."
        path="/blog"
        jsonLd={jsonLd}
      />

      <MarketingHeader />

      <main>
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 pb-6 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground font-display leading-tight">
            Financial Literacy
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Insights on financial literacy education, state personal finance requirements, and
            helping students build real-world money skills.
          </p>

          <div className="mx-auto mt-6 inline-flex items-center gap-3 rounded-full border border-border bg-card px-4 py-2 text-left shadow-soft">
            <img
              src={EDWARD_FOXWORTH.photo}
              alt={EDWARD_FOXWORTH.photoAlt}
              width={800}
              height={930}
              className="h-10 w-10 rounded-full border border-border object-cover object-top"
            />
            <span className="text-sm text-muted-foreground">
              Written by{" "}
              <span className="font-semibold text-foreground">{EDWARD_FOXWORTH.name}</span>,{" "}
              {EDWARD_FOXWORTH.credentials}
            </span>
          </div>
        </section>

        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 gap-10">
            {posts.map((post) => (
              <article
                key={post.slug}
                className="group overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-shadow hover:shadow-card"
              >
                <Link to={getPostPath(post)} className="block">
                  <img
                    src={post.heroImage}
                    alt={post.heroImageAlt}
                    width={1376}
                    height={768}
                    className="w-full h-auto"
                  />
                  <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatPostDate(post.datePublished)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {getReadingMinutes(post)} min read
                      </span>
                      <span className="text-muted-foreground">By {post.author}</span>
                    </div>
                    <h2 className="mt-3 text-2xl font-bold text-foreground group-hover:text-primary">
                      {post.h1}
                    </h2>
                    <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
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
