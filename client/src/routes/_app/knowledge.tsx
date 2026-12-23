import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/components/shared/coming-soon";

export const Route = createFileRoute("/_app/knowledge")({
  component: KnowledgePage,
});

function KnowledgePage() {
  return (
    <ComingSoon
      heading="Knowledge Base"
      description="Learn about car maintenance, modifications, and best practices. Coming soon."
    />
  );
}
