import { useDebouncedValue } from "@mantine/hooks";
import { useQuery } from "@tanstack/react-query";
import { searchCarsFn } from "./cars";
import { searchJourneysFn } from "./journeys";
import { searchUsersFn } from "./search";
import { searchKeys } from "./search.keys";

export const SPOTLIGHT_DEBOUNCE_MILLISECONDS = 300;
export const SPOTLIGHT_MINIMUM_TERM_LENGTH = 2;
const SPOTLIGHT_RESULTS_PER_GROUP = 5;

/**
 * Debounces the raw spotlight input and runs the cars, journeys and users
 * searches in parallel. Nothing is fetched until the trimmed term reaches
 * the minimum length.
 */
export function useSpotlightSearch(rawQuery: string) {
  const [debouncedQuery] = useDebouncedValue(
    rawQuery,
    SPOTLIGHT_DEBOUNCE_MILLISECONDS,
  );
  const term = debouncedQuery.trim();
  const enabled = term.length >= SPOTLIGHT_MINIMUM_TERM_LENGTH;

  const carsQuery = useQuery({
    queryKey: searchKeys.cars(term),
    queryFn: () =>
      searchCarsFn({
        data: {
          terms: [term],
          isPublic: true,
          pageSize: SPOTLIGHT_RESULTS_PER_GROUP,
        },
      }),
    enabled,
  });
  const journeysQuery = useQuery({
    queryKey: searchKeys.journeys(term),
    queryFn: () =>
      searchJourneysFn({
        data: { Terms: [term], PageSize: SPOTLIGHT_RESULTS_PER_GROUP },
      }),
    enabled,
  });
  const usersQuery = useQuery({
    queryKey: searchKeys.users(term),
    queryFn: () =>
      searchUsersFn({ data: { term, pageSize: SPOTLIGHT_RESULTS_PER_GROUP } }),
    enabled,
  });

  const rawTerm = rawQuery.trim();
  const isDebouncing =
    rawTerm !== term && rawTerm.length >= SPOTLIGHT_MINIMUM_TERM_LENGTH;

  return {
    cars: enabled ? (carsQuery.data?.cars ?? []) : [],
    journeys: enabled ? (journeysQuery.data?.journeys ?? []) : [],
    users: enabled ? (usersQuery.data?.items ?? []) : [],
    // True while waiting for the debounce or for any of the searches.
    isSearching:
      isDebouncing ||
      (enabled &&
        (carsQuery.isFetching ||
          journeysQuery.isFetching ||
          usersQuery.isFetching)),
    isFetching:
      enabled &&
      (carsQuery.isFetching ||
        journeysQuery.isFetching ||
        usersQuery.isFetching),
  };
}
