import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/shared/coming-soon";

export const Route = createFileRoute("/_app/me/inventory")({
  staticData: { breadcrumb: "Inventory" },
  component: InventoryPage,
});

function InventoryPage() {
  return (
    <ComingSoon
      heading="Inventory List"
      description="Track parts and components for your builds. Coming soon."
    />
  );
}
