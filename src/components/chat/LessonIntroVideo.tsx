interface LessonIntroVideoProps {
  /** Public URL of the intro video (e.g. `/videos/lesson-1-earning-money.mp4`). */
  src: string;
  /** Lesson title, used for the accessible label. */
  lessonTitle: string;
}

/**
 * Inline player for a lesson's intro video, shown on the pre-lesson screen in
 * front of the lesson. Uses a native, self-hosted video with standard controls
 * so the student can watch (or replay) before starting. It does not autoplay.
 * @param src - Public URL of the MP4 to play.
 * @param lessonTitle - Lesson title for the accessible label.
 * @returns The rendered video player.
 */
export const LessonIntroVideo = ({ src, lessonTitle }: LessonIntroVideoProps) => {
  return (
    <div className="w-full max-w-sm lg:max-w-2xl mb-6">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-black shadow-card">
        <video
          key={src}
          src={src}
          controls
          playsInline
          preload="metadata"
          aria-label={`Intro video for ${lessonTitle}`}
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  );
};
