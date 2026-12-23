import { Center, Loader } from "@mantine/core";
import { Spotlight, spotlight } from "@mantine/spotlight";
import { Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import classes from "./app-spotlight.module.css";
import { SpotlightResultsList } from "./spotlight-actions";
import type { SpotlightNavigation } from "./spotlight-actions";
import {
  SPOTLIGHT_MINIMUM_TERM_LENGTH,
  useSpotlightSearch,
} from "@/lib/api/search.queries";

const iconProps = { size: 18, strokeWidth: 1.5 } as const;

export function AppSpotlight() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { cars, journeys, users, isSearching } = useSpotlightSearch(query);

  const hasResults = cars.length + journeys.length + users.length > 0;
  const hasTerm = query.trim().length >= SPOTLIGHT_MINIMUM_TERM_LENGTH;
  const showLoader = hasTerm && isSearching && !hasResults;
  const showNothingFound = hasTerm && !isSearching && !hasResults;
  const showList = hasResults || showLoader || showNothingFound;

  function handleNavigate(navigation: SpotlightNavigation) {
    spotlight.close();
    void navigate(navigation);
  }

  return (
    <Spotlight.Root
      shortcut="mod+k"
      query={query}
      onQueryChange={setQuery}
      classNames={{ content: classes.content }}
    >
      <Spotlight.Search
        leftSection={<Search {...iconProps} />}
        placeholder="Search cars, journeys and users..."
        classNames={{
          search: showList
            ? classes.search
            : `${classes.search} ${classes.searchWithoutResults}`,
        }}
      />
      {showList && (
        <Spotlight.ActionsList>
          {showLoader && (
            <Center py="lg">
              <Loader size="sm" />
            </Center>
          )}
          <SpotlightResultsList
            results={{ cars, journeys, users }}
            onNavigate={handleNavigate}
          />
          {showNothingFound && (
            <Spotlight.Empty className={classes.empty}>
              Nothing found...
            </Spotlight.Empty>
          )}
        </Spotlight.ActionsList>
      )}
    </Spotlight.Root>
  );
}
