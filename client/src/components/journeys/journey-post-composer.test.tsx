import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { JourneyPostComposer } from "./journey-post-composer";
import type { JourneyDto } from "@/generated/api/schemas";

const mocks = vi.hoisted(() => ({
  createPost: vi.fn(),
}));

vi.mock("@/hooks/use-journey-detail", () => ({
  useCreateJourneyPost: () => ({ mutate: mocks.createPost, isPending: false }),
}));

vi.mock("@/lib/api/limits", () => ({
  getImageLimitsFn: vi.fn().mockResolvedValue({
    maxImagesPerPost: 5,
    subscriptionTier: 0,
  }),
}));

vi.mock("@/integrations/mantine", () => ({
  useNotifications: () => ({ error: vi.fn(), success: vi.fn() }),
}));

vi.mock("@/lib/api/upload-error", () => ({
  handleUploadError: vi.fn(),
}));

vi.mock("@/generated/api/journeys/journeys", () => ({
  journeysUploadJourneyPostImage: vi.fn(),
  journeysDeleteJourneyPostImage: vi.fn().mockResolvedValue(undefined),
}));

// @mantine/dropzone resolves a second React copy under Vitest ("invalid hook
// call"), like embla in the feed test. The composer never drops files here.
vi.mock("@mantine/dropzone", () => {
  const Passthrough = ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  );
  return {
    IMAGE_MIME_TYPE: ["image/png", "image/jpeg"],
    Dropzone: Object.assign(Passthrough, {
      Accept: Passthrough,
      Reject: Passthrough,
      Idle: Passthrough,
    }),
  };
});

// Tiptap needs a real DOM layout engine; the composer only cares that the
// full editor receives the text that was typed before expanding.
vi.mock("@/components/shared/rich-text-editor", () => ({
  RichTextEditor: ({ content }: { content: string }) => (
    <div data-testid="rich-text-editor">{content}</div>
  ),
}));

const journey = { id: 7 } as unknown as JourneyDto;

function renderComposer() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <JourneyPostComposer journey={journey} />
      </MantineProvider>
    </QueryClientProvider>,
  );
}

describe("JourneyPostComposer", () => {
  beforeEach(() => {
    mocks.createPost.mockReset();
  });

  it("starts as an empty quick field with publishing disabled", () => {
    renderComposer();

    const input = screen.getByRole<HTMLTextAreaElement>("textbox", {
      name: "New update",
    });
    expect(input.value).toBe("");
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: "Publish" })
        .disabled,
    ).toBe(true);
    expect(screen.queryByTestId("rich-text-editor")).toBeNull();
  });

  it("publishes a quick update as escaped HTML without images", async () => {
    const user = userEvent.setup();
    mocks.createPost.mockImplementation((_input, options) =>
      options?.onSuccess?.(),
    );
    renderComposer();

    const input = screen.getByRole<HTMLTextAreaElement>("textbox", {
      name: "New update",
    });
    await user.type(input, "Brakes <done>");
    await user.click(screen.getByRole("button", { name: "Publish" }));

    expect(mocks.createPost).toHaveBeenCalledWith(
      { textContent: "<p>Brakes &lt;done&gt;</p>", images: [] },
      expect.any(Object),
    );
    expect(input.value).toBe("");
  });

  it("stays a quick field while typing several lines", async () => {
    const user = userEvent.setup();
    renderComposer();

    await user.type(
      screen.getByRole("textbox", { name: "New update" }),
      "One{Shift>}{Enter}{/Shift}Two",
    );

    expect(screen.queryByTestId("rich-text-editor")).toBeNull();
  });

  it("grows into the full editor, keeping the text, from the expand button", async () => {
    const user = userEvent.setup();
    renderComposer();

    await user.type(
      screen.getByRole("textbox", { name: "New update" }),
      "Corner weights booked",
    );
    await user.click(screen.getByRole("button", { name: "Open full editor" }));

    expect(screen.getByTestId("rich-text-editor").textContent).toBe(
      "<p>Corner weights booked</p>",
    );
    expect(screen.queryByRole("textbox", { name: "New update" })).toBeNull();
  });

  it("grows into the full editor from the photo button", async () => {
    const user = userEvent.setup();
    renderComposer();

    await user.click(screen.getByRole("button", { name: "Add photos" }));

    expect(screen.getByTestId("rich-text-editor")).toBeTruthy();
  });

  it("goes back to the quick field when the full editor is cancelled", async () => {
    const user = userEvent.setup();
    renderComposer();

    await user.click(screen.getByRole("button", { name: "Open full editor" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByRole("textbox", { name: "New update" })).toBeTruthy();
    expect(screen.queryByTestId("rich-text-editor")).toBeNull();
  });
});
