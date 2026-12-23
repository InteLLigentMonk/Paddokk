import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSpotlightSearch } from "./search.queries";
import type { ReactNode } from "react";

const mocks = vi.hoisted(() => ({
  searchCarsFn: vi.fn(),
  searchJourneysFn: vi.fn(),
  searchUsersFn: vi.fn(),
}));

vi.mock("@/lib/api/cars", () => ({
  CAR_SEARCH_SORT: { Relevance: 0, Newest: 1, MostLiked: 2, MostJourneys: 3 },
  searchCarsFn: mocks.searchCarsFn,
  getCarsBrowseStatsFn: vi.fn(),
}));
vi.mock("@/lib/api/journeys", () => ({
  JOURNEY_SEARCH_SORT: { RecentActivity: 1, Newest: 2 },
  searchJourneysFn: mocks.searchJourneysFn,
}));
vi.mock("@/lib/api/search", () => ({ searchUsersFn: mocks.searchUsersFn }));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe("useSpotlightSearch", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    mocks.searchCarsFn.mockResolvedValue({ cars: [{ id: 1 }] });
    mocks.searchJourneysFn.mockResolvedValue({ journeys: [{ id: 2 }] });
    mocks.searchUsersFn.mockResolvedValue({ items: [{ id: "u" }] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("does not query for fewer than 2 characters", async () => {
    renderHook(() => useSpotlightSearch("a"), { wrapper });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(mocks.searchCarsFn).not.toHaveBeenCalled();
    expect(mocks.searchJourneysFn).not.toHaveBeenCalled();
    expect(mocks.searchUsersFn).not.toHaveBeenCalled();
  });

  it("waits 300ms before firing the three queries", async () => {
    const { rerender } = renderHook(({ query }) => useSpotlightSearch(query), {
      wrapper,
      initialProps: { query: "" },
    });
    rerender({ query: "bmw" });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(299);
    });
    expect(mocks.searchCarsFn).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });

    await waitFor(() => {
      expect(mocks.searchCarsFn).toHaveBeenCalledTimes(1);
      expect(mocks.searchJourneysFn).toHaveBeenCalledTimes(1);
      expect(mocks.searchUsersFn).toHaveBeenCalledTimes(1);
    });
  });

  it("only queries once for rapid keystrokes", async () => {
    const { rerender } = renderHook(({ query }) => useSpotlightSearch(query), {
      wrapper,
      initialProps: { query: "" },
    });

    rerender({ query: "bm" });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    rerender({ query: "bmw" });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    rerender({ query: "bmw e30" });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    await waitFor(() => {
      expect(mocks.searchUsersFn).toHaveBeenCalledTimes(1);
    });
    expect(mocks.searchUsersFn).toHaveBeenCalledWith({
      data: { term: "bmw e30", pageSize: 5 },
    });
  });

  it("returns results from all three sources", async () => {
    const { result, rerender } = renderHook(
      ({ query }) => useSpotlightSearch(query),
      { wrapper, initialProps: { query: "" } },
    );
    rerender({ query: "bmw" });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    await waitFor(() => {
      expect(result.current.cars).toHaveLength(1);
      expect(result.current.journeys).toHaveLength(1);
      expect(result.current.users).toHaveLength(1);
    });
  });
});
