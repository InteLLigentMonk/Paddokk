import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { Spotlight, spotlight } from "@mantine/spotlight";
import { act } from "react";
import { SpotlightResultsList } from "./spotlight-actions";
import type { JourneyDto, UserCarDto, UserDto } from "@/generated/api/schemas";

function car(overrides: Partial<UserCarDto> = {}): UserCarDto {
  return {
    id: 1,
    ownerUsername: "alice",
    slug: "m3-e30",
    carMakeName: "BMW",
    carModelName: "M3",
    year: 1990,
    subscriberCount: 4,
    likeCount: 9,
    ...overrides,
  } as UserCarDto;
}

function journey(overrides: Partial<JourneyDto> = {}): JourneyDto {
  return {
    id: 1,
    title: "E30 restoration",
    ownerUsername: "alice",
    slug: "e30-restoration",
    subscriberCount: 2,
    likeCount: 7,
    ...overrides,
  } as JourneyDto;
}

function user(overrides: Partial<UserDto> = {}): UserDto {
  return {
    id: "u1",
    username: "bob",
    displayName: "Bob Builder",
    followerCount: 3,
    ...overrides,
  } as UserDto;
}

function categoryTitles(): Array<string> {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".mantine-Spotlight-actionsGroup"),
  ).map((group) =>
    group.style.getPropertyValue("--spotlight-label").replace(/'/g, ""),
  );
}

function renderList(
  results: Partial<{
    cars: Array<UserCarDto>;
    journeys: Array<JourneyDto>;
    users: Array<UserDto>;
  }>,
  onNavigate = vi.fn(),
) {
  render(
    <MantineProvider>
      <Spotlight.Root
        query=""
        onQueryChange={() => {}}
        transitionProps={{ duration: 0 }}
      >
        <Spotlight.ActionsList>
          <SpotlightResultsList
            results={{ cars: [], journeys: [], users: [], ...results }}
            onNavigate={onNavigate}
          />
        </Spotlight.ActionsList>
      </Spotlight.Root>
    </MantineProvider>,
  );
  act(() => spotlight.open());
  return onNavigate;
}

describe("SpotlightResultsList", () => {
  it("renders nothing when every result list is empty", () => {
    renderList({});
    expect(screen.queryByTestId("spotlight-category")).toBeNull();
  });

  it("shows categories ordered Journeys, Cars, Users and omits empty ones", () => {
    renderList({ cars: [car()], users: [user()] });
    expect(categoryTitles()).toEqual(["Cars", "Users"]);
  });

  it("puts Journeys above Cars above Users", () => {
    renderList({ cars: [car()], journeys: [journey()], users: [user()] });
    expect(categoryTitles()).toEqual(["Journeys", "Cars", "Users"]);
  });

  it("shows owner username under journey and car names", () => {
    renderList({ cars: [car()], journeys: [journey()] });
    expect(screen.getAllByText("@alice")).toHaveLength(2);
    expect(screen.getByText("1990 BMW M3")).toBeTruthy();
  });

  it("shows follower and like counts", () => {
    renderList({ journeys: [journey()] });
    expect(screen.getByLabelText("2 followers")).toBeTruthy();
    expect(screen.getByLabelText("7 likes")).toBeTruthy();
  });

  it("shows only follower count for users", () => {
    renderList({ users: [user()] });
    expect(screen.getByLabelText("3 followers")).toBeTruthy();
    expect(screen.queryByLabelText(/likes/)).toBeNull();
  });

  it("deep-links a car", () => {
    const onNavigate = renderList({ cars: [car()] });
    fireEvent.click(screen.getByText("1990 BMW M3"));
    expect(onNavigate).toHaveBeenCalledWith({
      to: "/users/$username/cars/$slug",
      params: { username: "alice", slug: "m3-e30" },
    });
  });

  it("deep-links a journey", () => {
    const onNavigate = renderList({ journeys: [journey()] });
    fireEvent.click(screen.getByText("E30 restoration"));
    expect(onNavigate).toHaveBeenCalledWith({
      to: "/users/$username/journeys/$slug",
      params: { username: "alice", slug: "e30-restoration" },
    });
  });

  it("deep-links a user", () => {
    const onNavigate = renderList({ users: [user()] });
    fireEvent.click(screen.getByText("Bob Builder"));
    expect(onNavigate).toHaveBeenCalledWith({
      to: "/users/$username",
      params: { username: "bob" },
    });
  });

  it("limits each category to 8 results", () => {
    const cars = Array.from({ length: 12 }, (_, index) =>
      car({ id: index, slug: `car-${index}`, year: 2000 + index }),
    );
    renderList({ cars });
    expect(screen.getAllByText("@alice")).toHaveLength(8);
  });
});
