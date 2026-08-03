import { useState, type SyntheticEvent } from "react";
import { Play } from "lucide-react";

/** Props for the {@link VideoEmbed} click-to-play player. */
export interface VideoEmbedProps {
  /** The YouTube video ID (the part after `youtu.be/` or `watch?v=`). */
  youTubeId: string;
  /** Accessible title describing the video. */
  title: string;
  /** Short label shown on the play facade. */
  label?: string;
}

/**
 * Responsive, click-to-play YouTube embed. Renders the video's real YouTube
 * thumbnail as the facade first (no third-party iframe until the visitor
 * clicks), then swaps in the privacy-friendly `youtube-nocookie` player with
 * autoplay. Mirrors the homepage intro-video facade so blog videos feel native
 * to the site.
 *
 * @param props - {@link VideoEmbedProps}.
 * @returns The video embed element.
 */
export function VideoEmbed({ youTubeId, title, label = "Watch the overview" }: VideoEmbedProps) {
  const [playing, setPlaying] = useState(false);

  /**
   * Falls back from the (not-always-present) `maxresdefault` thumbnail to the
   * always-available `hqdefault` if the high-res image 404s.
   *
   * @param event - The image error event.
   * @returns Nothing; retargets the image source once.
   */
  const handleThumbError = (event: SyntheticEvent<HTMLImageElement>): void => {
    const img = event.currentTarget;
    if (!img.src.endsWith("hqdefault.jpg")) {
      img.src = `https://i.ytimg.com/vi/${youTubeId}/hqdefault.jpg`;
    }
  };

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-black shadow-card">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youTubeId}?autoplay=1&rel=0`}
          title={title}
          className="absolute inset-0 h-full w-full"
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 flex flex-col items-center justify-center"
          aria-label={`Play video: ${title}`}
        >
          <img
            src={`https://i.ytimg.com/vi/${youTubeId}/maxresdefault.jpg`}
            alt=""
            aria-hidden="true"
            width={1280}
            height={720}
            className="absolute inset-0 h-full w-full object-cover"
            onError={handleThumbError}
          />
          <span className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/35" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-primary shadow-lg transition-transform group-hover:scale-105">
            <Play className="h-7 w-7 translate-x-0.5" fill="currentColor" />
          </span>
          <span className="relative mt-4 text-sm font-medium text-white/90 drop-shadow">
            {label}
          </span>
        </button>
      )}
    </div>
  );
}

export default VideoEmbed;
