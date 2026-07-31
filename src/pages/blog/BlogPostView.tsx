import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, Clock, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Seo } from "@/components/seo/Seo";
import { SITE_URL } from "@/lib/seo";
import {
  type BlogPost,
  buildBlogPostingJsonLd,
  formatPostDate,
  getReadingMinutes,
} from "@/data/blog";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";

/** Marketing URL rendered as a link inside post copy. */
const COMPANY_LINK_TOKEN = "www.LaunchPadFinancialLiteracy.com";
const COMPANY_LINK_HREF = "https://launchpadfinancialliteracy.com";

/**
 * Renders a paragraph, turning any inline reference to the company website into
 * a real link. Keeps post copy as plain data while still producing a clickable
 * CTA in the final paragraph.
 *
 * @param text - The paragraph text.
 * @returns The paragraph content with the company URL linkified.
 */
function renderParagraph(text: string) {
  if (!text.includes(COMPANY_LINK_TOKEN)) return text;
  const [before, after] = text.split(COMPANY_LINK_TOKEN);
  return (
    <Fragment>
      {before}
      <a
        href={COMPANY_LINK_HREF}
        className="font-medium text-primary underline underline-offset-2 hover:no-underline"
        rel="noopener"
      >
        {COMPANY_LINK_TOKEN}
      </a>
      {after}
    </Fragment>
  );
}

/**
 * Presentational renderer for a single blog post. Kept free of routing params
 * so it can be rendered both by the `/blog/:slug` route and by the build-time
 * prerenderer (which passes the resolved {@link BlogPost} directly).
 *
 * @param props.post - The post to render.
 * @returns The full article page (header, article, footer).
 */
export function BlogPostView({ post }: { post: BlogPost }) {
  const minutes = getReadingMinutes(post);

  return (
    <div className="min-h-screen bg-background font-sans">
      <Seo
        title={post.metaTitle}
        titleFull
        description={post.metaDescription}
        path={`/blog/${post.slug}`}
        type="article"
        image={`${SITE_URL}${post.heroImage}`}
        imageAlt={post.heroImageAlt}
        jsonLd={buildBlogPostingJsonLd(post)}
      />

      <MarketingHeader />

      <main>
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to all posts
          </Link>

          <header className="mt-6 mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground font-display leading-tight">
              {post.h1}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{post.author}</span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" />
                <time dateTime={post.datePublished}>{formatPostDate(post.datePublished)}</time>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {minutes} min read
              </span>
            </div>
          </header>

          <img
            src={post.heroImage}
            alt={post.heroImageAlt}
            width={1376}
            height={768}
            className="mb-10 w-full h-auto rounded-2xl border border-border shadow-card"
          />

          <div className="space-y-6">
            {post.content.map((block, i) => {
              if (block.type === "heading") {
                return (
                  <h2 key={i} className="pt-2 text-2xl font-bold text-foreground font-display">
                    {block.text}
                  </h2>
                );
              }
              if (block.type === "image") {
                return (
                  <img
                    key={i}
                    src={block.src}
                    alt={block.alt}
                    width={1376}
                    height={768}
                    loading="lazy"
                    className="my-2 w-full h-auto rounded-2xl border border-border shadow-soft"
                  />
                );
              }
              return (
                <p key={i} className="text-lg leading-relaxed text-foreground/90">
                  {renderParagraph(block.text)}
                </p>
              );
            })}
          </div>

          {/* End-of-post CTA into the product */}
          <div className="mt-12 rounded-2xl border border-primary/20 bg-primary/5 p-8 text-center">
            <h2 className="text-2xl font-bold text-foreground">
              Bring LaunchPad to your school
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Explore the interactive, standards-aligned financial literacy curriculum that helps
              your students meet state requirements — try it firsthand with a free demo.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/demo">
                <Button size="lg" className="px-8 font-bold text-base w-full sm:w-auto">
                  <Rocket className="mr-2 h-5 w-5" />
                  Try the Free Demo
                </Button>
              </Link>
              <Link to="/blog">
                <Button size="lg" variant="outline" className="px-8 text-base w-full sm:w-auto">
                  Read more articles
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </article>
      </main>

      <MarketingFooter />
    </div>
  );
}

export default BlogPostView;
