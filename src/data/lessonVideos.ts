// Lesson intro videos. Each entry maps a lesson id (see `src/data/lessons.ts`)
// to a self-hosted MP4 in `public/videos/`. When a lesson has an entry here,
// its intro video is shown on the pre-lesson screen, in front of the lesson.
//
// NOTE: Lessons 1-4, 6, 8, 12 and 13 have videos so far. Each clip is matched to
// its lesson by what the mentor says in it, so check the script before
// remapping one.

/** Public URL of a lesson's intro video, keyed by lesson id. */
export const LESSON_INTRO_VIDEOS: Record<string, string> = {
  "earning-money": "/videos/lesson-1-earning-money.mp4",
  "living-on-your-own": "/videos/lesson-2-living-on-your-own.mp4",
  "understanding-wants-needs": "/videos/lesson-3-understanding-wants-needs.mp4",
  "saving-investing": "/videos/lesson-4-saving-investing.mp4",
  "cost-of-college": "/videos/lesson-6-cost-of-college.mp4",
  "art-of-budgeting": "/videos/lesson-8-art-of-budgeting.mp4",
  "credit-score": "/videos/lesson-12-credit-score.mp4",
  "consumer-privacy": "/videos/lesson-13-consumer-privacy.mp4",
};

/**
 * Resolve the intro video URL for a lesson, if one exists.
 * @param lessonId - The lesson id (e.g. `"earning-money"`).
 * @returns The public video URL, or `undefined` when the lesson has no video.
 */
export const getLessonIntroVideo = (lessonId: string): string | undefined => {
  return LESSON_INTRO_VIDEOS[lessonId];
};
