import { ScrollArea, Text } from "@mantine/core";
import { Spotlight, spotlight } from "@mantine/spotlight";
import { Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { SpotlightResultsTable } from "./spotlight-actions";
import type { SpotlightNavigation } from "./spotlight-actions";
import {
  SPOTLIGHT_MINIMUM_TERM_LENGTH,
  useSpotlightSearch,
} from "@/lib/api/search.queries";

const iconProps = { size: 18, strokeWidth: 1.5 } as const;

export function AppSpotlight() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { cars, journeys, users, isFetching } = useSpotlightSearch(query);

  const hasResults = cars.length + journeys.length + users.length > 0;
  const showNothingFound =
    !hasResults &&
    !isFetching &&
    query.trim().length >= SPOTLIGHT_MINIMUM_TERM_LENGTH;

  function handleNavigate(navigation: SpotlightNavigation) {
    spotlight.close();
    void navigate(navigation);
  }

  return (
    <Spotlight.Root shortcut="mod+k" query={query} onQueryChange={setQuery}>
      <Spotlight.Search
        leftSection={<Search {...iconProps} />}
        placeholder="Search cars, journeys and users..."
      />
      {(hasResults || showNothingFound) && (
        <ScrollArea.Autosize mah={480} type="auto">
          <SpotlightResultsTable
            results={{ cars, journeys, users }}
            onNavigate={handleNavigate}
          />
          {showNothingFound && (
            <Text c="dimmed" ta="center" py="lg">
              Nothing found...
            </Text>
          )}
        </ScrollArea.Autosize>
      )}
    </Spotlight.Root>
  );
}
