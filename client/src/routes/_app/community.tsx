import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/shared/coming-soon";

export const Route = createFileRoute("/_app/community")({
  component: CommunityPage,
});

function CommunityPage() {
  return (
    <ComingSoon
      heading="Community"
      description="Connect with other car enthusiasts. Coming soon."
    />
  );
}
