import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/shared/coming-soon";

export const Route = createFileRoute("/_app/marketplace")({
  component: MarketplacePage,
});

function MarketplacePage() {
  return (
    <ComingSoon
      heading="Marketplace"
      description="Buy and sell parts, cars, and accessories. Coming soon."
    />
  );
}
