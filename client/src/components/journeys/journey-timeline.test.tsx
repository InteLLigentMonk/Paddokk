import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { JourneyTimeline } from "./journey-timeline";
import type { JourneyDto, JourneyPostDto } from "@/generated/api/schemas";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

const journey = {
  id: 7,
  ownerUsername: "vinther",
  userDisplayName: "Vinther",
  createdAt: "2026-11-18T09:00:00",
} as unknown as JourneyDto;

function post(
  id: number,
  createdAt: string,
  overrides: Partial<JourneyPostDto> = {},
): JourneyPostDto {
  return {
    id,
    createdAt,
    textContent: `<p>Post ${id}</p>`,
    images: [],
    commentCount: 0,
    isOwner: false,
    isEdited: false,
    userUsername: "vinther",
    userDisplayName: "Vinther",
    ...overrides,
  } as unknown as JourneyPostDto;
}

function renderTimeline(
  props: Partial<Parameters<typeof JourneyTimeline>[0]> = {},
) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MantineProvider>
        <JourneyTimeline
          journey={journey}
          posts={[
            post(2, "2026-12-14T18:42:00"),
            post(1, "2026-11-18T12:30:00"),
          ]}
          showJourneyStart={false}
          {...props}
        />
      </MantineProvider>
    </QueryClientProvider>,
  );
}

describe("JourneyTimeline", () => {
  it("shows a heading for each month", () => {
    renderTimeline();

    expect(screen.getByRole("heading", { name: "December 2026" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "November 2026" })).toBeTruthy();
  });

  it("shows which day of the journey each post was made", () => {
    renderTimeline();

    expect(screen.getByText(/Day 27/)).toBeTruthy();
    expect(screen.getByText(/Day 1\b/)).toBeTruthy();
  });

  it("renders every post's text", () => {
    renderTimeline();

    expect(screen.getByText("Post 2")).toBeTruthy();
    expect(screen.getByText("Post 1")).toBeTruthy();
  });

  it("names the author only when someone other than the owner posted", () => {
    renderTimeline({
      posts: [
        post(2, "2026-12-14T18:42:00", {
          userUsername: "sara",
          userDisplayName: "Sara L",
        }),
        post(1, "2026-11-18T12:30:00"),
      ],
    });

    expect(screen.getByText(/Sara L/)).toBeTruthy();
    expect(screen.queryByText(/Vinther/)).toBeNull();
  });

  it("marks where the journey started once the oldest post is loaded", () => {
    renderTimeline({ showJourneyStart: true });

    expect(screen.getByText(/Journey started/)).toBeTruthy();
  });

  it("renders the composer at the top of the timeline when given one", () => {
    renderTimeline({ composer: <div>composer slot</div> });

    expect(screen.getByText("composer slot")).toBeTruthy();
  });
});
