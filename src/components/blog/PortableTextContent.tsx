import { PortableText, type PortableTextComponents, type PortableTextBlock } from "@portabletext/react";
import { urlForImage } from "@/lib/sanity";
import { VideoEmbed } from "@/components/marketing/VideoEmbed";
import type { SanityImage, SanityYouTube } from "@/types/sanity";

/**
 * Rendering map for Portable Text from Sanity. Styles blocks with the app's
 * Tailwind design tokens and resolves inline images through the Sanity CDN.
 */
const components: PortableTextComponents = {
  block: {
    h2: ({ children }) => (
      <h2 className="pt-2 text-2xl font-bold text-foreground font-display">{children}</h2>
    ),
    h3: ({ children }) => (
      <h3 className="pt-2 text-xl font-bold text-foreground font-display">{children}</h3>
    ),
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-primary/40 pl-4 italic text-muted-foreground">
        {children}
      </blockquote>
    ),
    normal: ({ children }) => (
      <p className="text-lg leading-relaxed text-foreground/90">{children}</p>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="list-disc space-y-2 pl-6 text-lg text-foreground/90">{children}</ul>
    ),
    number: ({ children }) => (
      <ol className="list-decimal space-y-2 pl-6 text-lg text-foreground/90">{children}</ol>
    ),
  },
  marks: {
    link: ({ value, children }) => {
      const href = (value?.href as string) ?? "#";
      const external = /^https?:\/\//i.test(href);
      return (
        <a
          href={href}
          className="font-medium text-primary underline underline-offset-2 hover:no-underline break-words"
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {children}
        </a>
      );
    },
  },
  types: {
    image: ({ value }: { value: SanityImage }) => {
      if (!value?.asset?._ref) return null;
      const url = urlForImage(value).width(1376).fit("max").auto("format").url();
      return (
        <img
          src={url}
          alt={value.alt ?? ""}
          loading="lazy"
          className="my-2 w-full h-auto rounded-2xl border border-border shadow-soft"
        />
      );
    },
    youtube: ({ value }: { value: SanityYouTube }) => {
      if (!value?.videoId) return null;
      return (
        <div className="my-2">
          <VideoEmbed
            youTubeId={value.videoId}
            title={value.title ?? "Video"}
            label={value.label ?? undefined}
          />
        </div>
      );
    },
  },
};

/**
 * Renders a Sanity Portable Text body with the app's blog styling.
 *
 * @param props.value - The Portable Text blocks from a post's `body` field.
 * @returns The rendered rich-text content.
 */
export function PortableTextContent({ value }: { value: PortableTextBlock[] }) {
  return <PortableText value={value} components={components} />;
}
