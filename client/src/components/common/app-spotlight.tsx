import { Spotlight } from "@mantine/spotlight";
import { Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { buildSpotlightActions } from "./spotlight-actions";
import { useSpotlightSearch } from "@/lib/api/search.queries";

const iconProps = { size: 18, strokeWidth: 1.5 } as const;

export function AppSpotlight() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { cars, journeys, users } = useSpotlightSearch(query);

  const actions = buildSpotlightActions({ cars, journeys, users }, navigate);

  return (
    <Spotlight
      actions={actions}
      // Results are already filtered server-side; skip Mantine's client-side filtering.
      filter={(_query, spotlightActions) => spotlightActions}
      nothingFound="Nothing found..."
      highlightQuery
      searchProps={{
        leftSection: <Search {...iconProps} />,
        placeholder: "Search cars, journeys and users...",
      }}
      shortcut="mod+k"
      query={query}
      onQueryChange={setQuery}
    />
  );
}
