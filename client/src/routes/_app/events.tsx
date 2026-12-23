import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/shared/coming-soon";

export const Route = createFileRoute("/_app/events")({
  component: EventsPage,
});

function EventsPage() {
  return (
    <ComingSoon
      heading="Events"
      description="Upcoming meets, shows, and track days. Coming soon."
    />
  );
}
