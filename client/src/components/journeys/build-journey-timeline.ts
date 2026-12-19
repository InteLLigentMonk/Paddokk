import type { JourneyPostDto } from "@/generated/api/schemas";

// English until i18n lands (see CLAUDE.md); en-GB gives "14 Dec" and 24h time.
const LOCALE = "en-GB";
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export interface JourneyTimelineEntry {
  post: JourneyPostDto;
  /** Calendar day of the journey the post was made on, starting at 1. */
  dayNumber: number;
  /** "December 2026" on the first post of a month, otherwise null. */
  monthHeading: string | null;
  dayOfMonth: string;
  monthShort: string;
  time: string;
}

function startOfLocalDay(date: Date): number {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}`;
}

// Turns a page of posts (newest first, as the API returns them) into what the
// timeline draws: which day of the journey each post is, and where a new
// month starts.
export function buildJourneyTimeline(
  posts: Array<JourneyPostDto>,
  journeyStartedAt: string,
): Array<JourneyTimelineEntry> {
  const journeyStartDay = startOfLocalDay(new Date(journeyStartedAt));

  return posts.map((post, index) => {
    const createdAt = new Date(post.createdAt);
    const previous = index > 0 ? new Date(posts[index - 1].createdAt) : null;
    const startsNewMonth =
      previous === null || monthKey(previous) !== monthKey(createdAt);

    // Math.round absorbs the hour gained or lost across a DST change.
    const daysSinceStart = Math.round(
      (startOfLocalDay(createdAt) - journeyStartDay) / MILLISECONDS_PER_DAY,
    );

    return {
      post,
      dayNumber: Math.max(1, daysSinceStart + 1),
      monthHeading: startsNewMonth
        ? createdAt.toLocaleDateString(LOCALE, {
            month: "long",
            year: "numeric",
          })
        : null,
      dayOfMonth: String(createdAt.getDate()),
      monthShort: createdAt.toLocaleDateString(LOCALE, { month: "short" }),
      time: createdAt.toLocaleTimeString(LOCALE, {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
  });
}
