import { describe, expect, it } from "vitest";
import { buildJourneyTimeline } from "./build-journey-timeline";
import type { JourneyPostDto } from "@/generated/api/schemas";

function post(id: number, createdAt: string): JourneyPostDto {
  return { id, createdAt } as unknown as JourneyPostDto;
}

// Local times (no Z) so the assertions hold in any test timezone.
const journeyStartedAt = "2026-11-18T09:00:00";

describe("buildJourneyTimeline", () => {
  it("counts days from the journey start, starting at day 1", () => {
    const entries = buildJourneyTimeline(
      [post(2, "2026-12-14T18:42:00"), post(1, "2026-11-18T12:30:00")],
      journeyStartedAt,
    );

    expect(entries.map((entry) => entry.dayNumber)).toEqual([27, 1]);
  });

  it("counts calendar days, not 24-hour periods", () => {
    const [entry] = buildJourneyTimeline(
      [post(1, "2026-11-19T00:05:00")],
      "2026-11-18T23:55:00",
    );

    expect(entry.dayNumber).toBe(2);
  });

  it("never goes below day 1 for posts dated before the journey", () => {
    const [entry] = buildJourneyTimeline(
      [post(1, "2026-11-01T10:00:00")],
      journeyStartedAt,
    );

    expect(entry.dayNumber).toBe(1);
  });

  it("puts a month heading on the first post of each month only", () => {
    const entries = buildJourneyTimeline(
      [
        post(4, "2026-12-14T18:42:00"),
        post(3, "2026-12-09T21:10:00"),
        post(2, "2026-12-02T16:05:00"),
        post(1, "2026-11-18T12:30:00"),
      ],
      journeyStartedAt,
    );

    expect(entries.map((entry) => entry.monthHeading)).toEqual([
      "December 2026",
      null,
      null,
      "November 2026",
    ]);
  });

  it("splits the date into the parts the rail and the post meta line show", () => {
    const [entry] = buildJourneyTimeline(
      [post(1, "2026-12-09T21:10:00")],
      journeyStartedAt,
    );

    expect(entry).toMatchObject({
      dayOfMonth: "9",
      monthShort: "Dec",
      time: "21:10",
    });
  });

  it("keeps the posts in the order they were given", () => {
    const entries = buildJourneyTimeline(
      [post(2, "2026-12-14T18:42:00"), post(1, "2026-11-18T12:30:00")],
      journeyStartedAt,
    );

    expect(entries.map((entry) => entry.post.id)).toEqual([2, 1]);
  });
});
