import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MantineProvider } from "@mantine/core";
import { PostImageModal } from "./journey-post-image-modal";
import type { JourneyPostImageDto } from "@/generated/api/schemas";

// jsdom can't lay out embla's slides; the viewer keeps its own index, so a
// passthrough carousel is enough to test what it shows.
vi.mock("@mantine/carousel", () => ({
  Carousel: Object.assign(
    ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    {
      Slide: ({ children }: { children: React.ReactNode }) => (
        <div>{children}</div>
      ),
    },
  ),
}));

function image(id: number, caption: string | null): JourneyPostImageDto {
  return {
    id,
    imageUrl: `https://cdn.example.com/${id}.jpg`,
    caption,
    sortOrder: id,
  } as unknown as JourneyPostImageDto;
}

const images = [
  image(1, "Front coilover"),
  image(2, "Rear before corner weights"),
  image(3, null),
];

function renderViewer(
  props: Partial<Parameters<typeof PostImageModal>[0]> = {},
) {
  const onClose = vi.fn();
  render(
    <MantineProvider>
      <PostImageModal
        images={images}
        initialIndex={1}
        title="14 Dec · Day 27"
        onClose={onClose}
        {...props}
      />
    </MantineProvider>,
  );
  return { onClose };
}

describe("PostImageModal", () => {
  it("opens on the image that was tapped, with a counter and the post date", () => {
    renderViewer();

    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("2 / 3");
    expect(dialog.textContent).toContain("14 Dec · Day 27");
  });

  it("shows the caption of the current image", () => {
    renderViewer();

    expect(screen.getByTestId("image-viewer-caption").textContent).toBe(
      "Rear before corner weights",
    );
  });

  it("jumps to an image from its thumbnail", async () => {
    const user = userEvent.setup();
    renderViewer();

    await user.click(screen.getByRole("button", { name: "Show image 1" }));

    expect(screen.getByRole("dialog").textContent).toContain("1 / 3");
    expect(screen.getByTestId("image-viewer-caption").textContent).toBe(
      "Front coilover",
    );
  });

  it("leaves out the counter and thumbnails for a single image", () => {
    renderViewer({ images: [images[0]], initialIndex: 0 });

    expect(screen.getByRole("dialog").textContent).not.toContain("1 / 1");
    expect(screen.queryByRole("button", { name: "Show image 1" })).toBeNull();
  });

  it("closes from the close button", async () => {
    const user = userEvent.setup();
    const { onClose } = renderViewer();

    await user.click(
      screen.getByRole("button", { name: "Close image viewer" }),
    );

    expect(onClose).toHaveBeenCalled();
  });
});
