/**
 * Single source of truth for every TanStack Query key in the global search
 * (spotlight) feature. See `cars.keys.ts` for the key-factory convention.
 */
export const searchKeys = {
  cars: (term: string) => ["search", "cars", term] as const,
  journeys: (term: string) => ["search", "journeys", term] as const,
  users: (term: string) => ["search", "users", term] as const,
};
