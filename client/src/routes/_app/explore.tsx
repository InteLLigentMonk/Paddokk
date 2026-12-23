import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/shared/coming-soon";

export const Route = createFileRoute("/_app/explore")({
  component: ExplorePage,
});

function ExplorePage() {
  return (
    <ComingSoon
      heading="Explore"
      description="Discover public journeys and car builds from the community. Coming soon."
    />
  );
}
