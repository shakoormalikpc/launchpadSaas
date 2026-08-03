import { Fragment } from "react";
import type { Author } from "@/data/blog";

/** Marketing URL rendered as a link inside bio copy. */
const COMPANY_LINK_TOKEN = "www.LaunchPadFinancialLiteracy.com";
const COMPANY_LINK_HREF = "https://launchpadfinancialliteracy.com";

/**
 * Renders a bio paragraph, turning any inline reference to the company website
 * into a real link. Keeps author copy as plain data while still producing a
 * clickable link in the final paragraph.
 *
 * @param text - The paragraph text.
 * @returns The paragraph content with the company URL linkified.
 */
function renderBioParagraph(text: string) {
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

/** Props for the {@link AuthorBio} component. */
export interface AuthorBioProps {
  /** The author to render. */
  author: Author;
  /**
   * `"card"` — compact "About the Author" block for the end of a blog post.
   * `"page"` — larger layout for the dedicated author page.
   */
  variant?: "card" | "page";
  /** Heading element used for the author's name (page hero should use `h1`). */
  headingLevel?: "h1" | "h2";
  /** Small eyebrow label above the name (pass `null` to hide it). */
  eyebrow?: string | null;
}

/**
 * Presentational author bio (headshot, name, credentials, role, and paragraphs)
 * shared by the blog post "About the Author" card and the dedicated `/author`
 * page so the copy lives in one place.
 *
 * @param props - {@link AuthorBioProps}.
 * @returns The rendered author bio.
 */
export function AuthorBio({
  author,
  variant = "card",
  headingLevel = "h2",
  eyebrow = "About the Author",
}: AuthorBioProps) {
  const Heading = headingLevel;
  const isPage = variant === "page";

  return (
    <div
      className={
        isPage
          ? "flex flex-col gap-8 sm:flex-row sm:items-start"
          : "flex flex-col gap-6 sm:flex-row sm:items-start"
      }
    >
      <img
        src={author.photo}
        alt={author.photoAlt}
        width={800}
        height={930}
        loading="lazy"
        className={
          isPage
            ? "h-40 w-40 shrink-0 rounded-2xl border border-border object-cover object-top shadow-card"
            : "h-24 w-24 shrink-0 rounded-full border border-border object-cover object-top shadow-soft"
        }
      />
      <div>
        {eyebrow && (
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            {eyebrow}
          </p>
        )}
        <Heading
          className={
            isPage
              ? "mt-1 text-2xl font-bold text-foreground sm:text-3xl font-display"
              : "mt-1 text-xl font-bold text-foreground"
          }
        >
          {author.name}
          <span className="ml-1 font-medium text-muted-foreground">
            {author.credentials}
          </span>
        </Heading>
        <p className="mt-1 text-sm text-muted-foreground">{author.title}</p>
        <div className="mt-4 space-y-3">
          {author.bio.map((paragraph, i) => (
            <p
              key={i}
              className={
                isPage
                  ? "leading-relaxed text-foreground/90"
                  : "text-sm leading-relaxed text-foreground/90"
              }
            >
              {renderBioParagraph(paragraph)}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AuthorBio;
