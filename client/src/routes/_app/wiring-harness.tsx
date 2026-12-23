import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/shared/coming-soon";

export const Route = createFileRoute("/_app/wiring-harness")({
  component: WiringHarnessPage,
});

function WiringHarnessPage() {
  return (
    <ComingSoon
      heading="Harness Designer"
      description="Design and document your wiring harness. Coming soon."
    />
  );
}
