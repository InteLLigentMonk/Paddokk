import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/shared/coming-soon";

export const Route = createFileRoute("/_app/stores")({
  component: StoresPage,
});

function StoresPage() {
  return (
    <ComingSoon
      heading="Stores"
      description="Discover and follow automotive stores and workshops. Coming soon."
    />
  );
}
