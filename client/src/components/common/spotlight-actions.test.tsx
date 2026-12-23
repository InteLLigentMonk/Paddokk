import { describe, expect, it, vi } from "vitest";
import { buildSpotlightActions } from "./spotlight-actions";
import type { SpotlightActionGroupData } from "@mantine/spotlight";
import type { JourneyDto, UserCarDto, UserDto } from "@/generated/api/schemas";

function car(overrides: Partial<UserCarDto> = {}): UserCarDto {
  return {
    id: 1,
    ownerUsername: "alice",
    slug: "m3-e30",
    carMakeName: "BMW",
    carModelName: "M3",
    year: 1990,
    ...overrides,
  } as UserCarDto;
}

function journey(overrides: Partial<JourneyDto> = {}): JourneyDto {
  return {
    id: 1,
    title: "E30 restoration",
    ownerUsername: "alice",
    slug: "e30-restoration",
    ...overrides,
  } as JourneyDto;
}

function user(overrides: Partial<UserDto> = {}): UserDto {
  return {
    id: "u1",
    username: "bob",
    displayName: "Bob Builder",
    ...overrides,
  } as UserDto;
}

function groupsOf(actions: ReturnType<typeof buildSpotlightActions>) {
  return actions as Array<SpotlightActionGroupData>;
}

describe("buildSpotlightActions", () => {
  it("returns no groups when every result list is empty", () => {
    const actions = buildSpotlightActions(
      { cars: [], journeys: [], users: [] },
      vi.fn(),
    );

    expect(actions).toEqual([]);
  });

  it("groups results as Cars, Journeys and Users and omits empty groups", () => {
    const actions = groupsOf(
      buildSpotlightActions(
        { cars: [car()], journeys: [], users: [user()] },
        vi.fn(),
      ),
    );

    expect(actions.map((group) => group.group)).toEqual(["Cars", "Users"]);
  });

  it("gives every action a leftSection icon", () => {
    const actions = groupsOf(
      buildSpotlightActions(
        { cars: [car()], journeys: [journey()], users: [user()] },
        vi.fn(),
      ),
    );

    for (const group of actions) {
      for (const action of group.actions) {
        expect(action.leftSection).toBeTruthy();
      }
    }
  });

  it("deep-links a car to its detail route", () => {
    const navigate = vi.fn();
    const [group] = groupsOf(
      buildSpotlightActions(
        { cars: [car()], journeys: [], users: [] },
        navigate,
      ),
    );

    group.actions[0].onClick?.({} as never);

    expect(navigate).toHaveBeenCalledWith({
      to: "/users/$username/cars/$slug",
      params: { username: "alice", slug: "m3-e30" },
    });
  });

  it("deep-links a journey to its detail route", () => {
    const navigate = vi.fn();
    const [group] = groupsOf(
      buildSpotlightActions(
        { cars: [], journeys: [journey()], users: [] },
        navigate,
      ),
    );

    group.actions[0].onClick?.({} as never);

    expect(navigate).toHaveBeenCalledWith({
      to: "/users/$username/journeys/$slug",
      params: { username: "alice", slug: "e30-restoration" },
    });
  });

  it("deep-links a user to their profile", () => {
    const navigate = vi.fn();
    const [group] = groupsOf(
      buildSpotlightActions(
        { cars: [], journeys: [], users: [user()] },
        navigate,
      ),
    );

    group.actions[0].onClick?.({} as never);

    expect(navigate).toHaveBeenCalledWith({
      to: "/users/$username",
      params: { username: "bob" },
    });
  });

  it("labels a car with year, make and model and keeps API order for users", () => {
    const actions = groupsOf(
      buildSpotlightActions(
        {
          cars: [car()],
          journeys: [],
          users: [
            user({ id: "1", username: "exact" }),
            user({ id: "2", username: "exact2" }),
          ],
        },
        vi.fn(),
      ),
    );

    expect(actions[0].actions[0].label).toBe("1990 BMW M3");
    expect(actions[1].actions.map((action) => action.id)).toEqual([
      "user-1",
      "user-2",
    ]);
  });
});
