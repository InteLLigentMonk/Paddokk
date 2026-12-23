import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/shared/coming-soon";

export const Route = createFileRoute("/_app/gallery")({
  component: GalleryPage,
});

function GalleryPage() {
  return (
    <ComingSoon
      heading="Photo Gallery"
      description="Browse and manage your car photos. Coming soon."
    />
  );
}
