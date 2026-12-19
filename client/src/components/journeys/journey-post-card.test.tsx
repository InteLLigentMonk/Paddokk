import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { JourneyPostCard } from "./journey-post-card";
import type { JourneyTimelineEntry } from "./build-journey-timeline";
import type { JourneyPostDto, PostCommentDto } from "@/generated/api/schemas";

const mocks = vi.hoisted(() => ({
  fetchComments: vi.fn(),
}));

const idleMutation = { mutate: vi.fn(), isPending: false };

vi.mock("@/hooks/use-journey-detail", () => ({
  postCommentsQueryOptions: (postId: number) => ({
    queryKey: ["post-comments", postId],
    queryFn: mocks.fetchComments,
  }),
  useCreateComment: () => idleMutation,
  useDeleteComment: () => idleMutation,
  useReplyToComment: () => idleMutation,
  useReportComment: () => idleMutation,
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

function comment(
  id: number,
  content: string,
  overrides: Partial<PostCommentDto> = {},
): PostCommentDto {
  return {
    id,
    content,
    userUsername: "sara",
    userDisplayName: "Sara L",
    createdAt: "2026-12-14T19:00:00",
    isEdited: false,
    isOwner: false,
    reply: null,
    ...overrides,
  } as unknown as PostCommentDto;
}

const post = {
  id: 1,
  createdAt: "2026-12-14T18:42:00",
  textContent: "<p>Coilovers fitted</p>",
  images: [],
  commentCount: 2,
  isOwner: true,
  isEdited: false,
  userUsername: "vinther",
  userDisplayName: "Vinther",
} as unknown as JourneyPostDto;

const entry: JourneyTimelineEntry = {
  post,
  dayNumber: 27,
  monthHeading: "December 2026",
  dayOfMonth: "14",
  monthShort: "Dec",
  time: "18:42",
};

function renderCard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <JourneyPostCard entry={entry} journeyOwnerUsername="vinther" />
      </MantineProvider>
    </QueryClientProvider>,
  );
}

describe("JourneyPostCard comments", () => {
  it("keeps comments folded away and unloaded until asked for", () => {
    mocks.fetchComments.mockReset();
    renderCard();

    expect(screen.getByRole("button", { name: "2 comments" })).toBeTruthy();
    expect(mocks.fetchComments).not.toHaveBeenCalled();
  });

  it("opens the comments inside the post, not in a dialog", async () => {
    const user = userEvent.setup();
    mocks.fetchComments.mockResolvedValue({
      items: [comment(1, "What spring rates?")],
    });
    renderCard();

    await user.click(screen.getByRole("button", { name: "2 comments" }));

    expect(await screen.findByText("What spring rates?")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(
      screen.getByRole("textbox", { name: "Write a comment" }),
    ).toBeTruthy();
  });

  it("shows the owner's reply as a flat line under the comment", async () => {
    const user = userEvent.setup();
    mocks.fetchComments.mockResolvedValue({
      items: [
        comment(1, "What spring rates?", {
          reply: comment(2, "Stock KW rates for now", {
            userUsername: "vinther",
            userDisplayName: "Vinther",
          }),
        }),
      ],
    });
    renderCard();

    await user.click(screen.getByRole("button", { name: "2 comments" }));

    const reply = await screen.findByRole("group", {
      name: "Reply from Vinther",
    });
    expect(reply.textContent).toContain("Stock KW rates for now");
  });

  it("folds the comments away again", async () => {
    const user = userEvent.setup();
    mocks.fetchComments.mockResolvedValue({
      items: [comment(1, "What spring rates?")],
    });
    renderCard();

    await user.click(screen.getByRole("button", { name: "2 comments" }));
    await screen.findByText("What spring rates?");
    await user.click(screen.getByRole("button", { name: "Hide comments" }));

    expect(screen.queryByText("What spring rates?")).toBeNull();
  });
});
