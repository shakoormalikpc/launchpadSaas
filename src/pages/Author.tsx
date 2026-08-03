import { Link } from "react-router-dom";
import { ArrowRight, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Seo } from "@/components/seo/Seo";
import { SITE_URL } from "@/lib/seo";
import { EDWARD_FOXWORTH, getAllPosts, getPostPath, formatPostDate } from "@/data/blog";
import { MarketingHeader } from "@/components/marketing/MarketingHeader";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { AuthorBio } from "@/components/marketing/AuthorBio";

/** Company (marketing) website the author is associated with. */
const COMPANY_URL = "https://launchpadfinancialliteracy.com";

/**
 * Public, indexable author page for Edward Foxworth III — creator of LaunchPad
 * Financial Literacy and the author of the blog. Gives search engines a stable,
 * canonical `Person`/`ProfilePage` entity that blog `BlogPosting` authors can be
 * associated with, and gives readers a place to learn about the author.
 *
 * @returns The rendered author page.
 */
export default function Author() {
  const author = EDWARD_FOXWORTH;
  const posts = getAllPosts();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${SITE_URL}/author#profile`,
    mainEntity: {
      "@type": "Person",
      "@id": `${SITE_URL}/author#person`,
      name: author.name,
      jobTitle: author.title,
      description: author.bio[0],
      image: `${SITE_URL}${author.photo}`,
      url: `${SITE_URL}/author`,
      sameAs: [COMPANY_URL],
      worksFor: {
        "@type": "Organization",
        name: "APEX Leadership Academy",
      },
      knowsAbout: [
        "Financial literacy",
        "Personal finance education",
        "Youth leadership development",
        "Entrepreneurship",
        "Workforce readiness",
      ],
    },
  };

  return (
    <div className="min-h-screen bg-background font-sans">
      <Seo
        title="About the Author: Edward Foxworth III | LaunchPad"
        titleFull
        description="Meet Edward Foxworth III, MBA, MAET — founder of APEX Leadership Academy and creator of LaunchPad Financial Literacy, empowering students with real-world money skills."
        path="/author"
        type="article"
        image={`${SITE_URL}${author.photo}`}
        imageAlt={author.photoAlt}
        jsonLd={jsonLd}
      />

      <MarketingHeader />

      <main>
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <header className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              About the Author
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-foreground font-display leading-tight">
              {author.name}, {author.credentials}
            </h1>
            <p className="mt-3 text-lg text-muted-foreground">{author.title}</p>
          </header>

          <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-soft">
            <AuthorBio author={author} variant="page" eyebrow={null} headingLevel="h2" />
          </section>

          {/* Posts by this author */}
          {posts.length > 0 && (
            <section aria-label="Articles by the author" className="mt-12">
              <h2 className="text-2xl font-bold text-foreground font-display">
                Articles by {author.name}
              </h2>
              <ul className="mt-6 space-y-4">
                {posts.map((post) => (
                  <li key={post.slug}>
                    <Link
                      to={getPostPath(post)}
                      className="group block rounded-xl border border-border bg-card p-5 shadow-soft transition-shadow hover:shadow-card"
                    >
                      <span className="text-xs text-muted-foreground">
                        {formatPostDate(post.datePublished)}
                      </span>
                      <h3 className="mt-1 font-semibold text-foreground group-hover:text-primary">
                        {post.h1}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">{post.excerpt}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* CTA into the product */}
          <div className="mt-12 rounded-2xl border border-primary/20 bg-primary/5 p-8 text-center">
            <h2 className="text-2xl font-bold text-foreground">Bring LaunchPad to your school</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Explore the interactive, standards-aligned financial literacy curriculum Edward
              created to help students build real-world money skills.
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
                  Read the blog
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
