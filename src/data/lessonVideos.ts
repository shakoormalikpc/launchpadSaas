// Lesson intro videos. Each entry maps a lesson id (see `src/data/lessons.ts`)
// to a self-hosted MP4 in `public/videos/`. When a lesson has an entry here,
// its intro video is shown on the pre-lesson screen, in front of the lesson.
//
// NOTE: Only the first four lessons have videos so far. The clips were
// delivered as "Video 1"–"Video 4" and mapped to lessons 1–4 in order. If a
// clip is actually meant for a different lesson, change the key below — nothing
// else needs to change.

/** Public URL of a lesson's intro video, keyed by lesson id. */
export const LESSON_INTRO_VIDEOS: Record<string, string> = {
  "earning-money": "/videos/lesson-1-earning-money.mp4",
  "living-on-your-own": "/videos/lesson-2-living-on-your-own.mp4",
  "understanding-wants-needs": "/videos/lesson-3-understanding-wants-needs.mp4",
  "saving-investing": "/videos/lesson-4-saving-investing.mp4",
};

/**
 * Resolve the intro video URL for a lesson, if one exists.
 * @param lessonId - The lesson id (e.g. `"earning-money"`).
 * @returns The public video URL, or `undefined` when the lesson has no video.
 */
export const getLessonIntroVideo = (lessonId: string): string | undefined => {
  return LESSON_INTRO_VIDEOS[lessonId];
};
