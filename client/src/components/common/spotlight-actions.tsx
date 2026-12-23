import { Car, Map as MapIcon, User } from "lucide-react";
import type {
  SpotlightActionData,
  SpotlightActionGroupData,
} from "@mantine/spotlight";
import type { useNavigate } from "@tanstack/react-router";
import type { JourneyDto, UserCarDto, UserDto } from "@/generated/api/schemas";

const iconProps = { size: 18, strokeWidth: 1.5 } as const;

type Navigate = ReturnType<typeof useNavigate>;

interface SpotlightResults {
  cars: ReadonlyArray<UserCarDto>;
  journeys: ReadonlyArray<JourneyDto>;
  users: ReadonlyArray<UserDto>;
}

function carLabel(car: UserCarDto): string {
  const label = [car.year, car.carMakeName, car.carModelName]
    .filter((part) => part !== null && part !== undefined && part !== "")
    .join(" ");
  return label || car.customBuildName || car.nickname || car.slug;
}

/**
 * Maps search results to grouped Mantine Spotlight actions. Empty groups are
 * omitted. Result order within a group is preserved (the API already puts an
 * exact username match first for users).
 */
export function buildSpotlightActions(
  results: SpotlightResults,
  navigate: Navigate,
): Array<SpotlightActionGroupData> {
  const carActions: Array<SpotlightActionData> = results.cars.map((car) => ({
    id: `car-${car.id}`,
    label: carLabel(car),
    description: `by ${car.ownerUsername}`,
    leftSection: <Car {...iconProps} />,
    onClick: () =>
      void navigate({
        to: "/users/$username/cars/$slug",
        params: { username: car.ownerUsername, slug: car.slug },
      }),
  }));

  const journeyActions: Array<SpotlightActionData> = results.journeys.map(
    (journey) => ({
      id: `journey-${journey.id}`,
      label: journey.title,
      description: `by ${journey.ownerUsername}`,
      leftSection: <MapIcon {...iconProps} />,
      onClick: () =>
        void navigate({
          to: "/users/$username/journeys/$slug",
          params: { username: journey.ownerUsername, slug: journey.slug },
        }),
    }),
  );

  const userActions: Array<SpotlightActionData> = results.users.map((user) => ({
    id: `user-${user.id}`,
    label: user.displayName,
    description: `@${user.username}`,
    leftSection: <User {...iconProps} />,
    onClick: () =>
      void navigate({
        to: "/users/$username",
        params: { username: user.username },
      }),
  }));

  return [
    { group: "Cars", actions: carActions },
    { group: "Journeys", actions: journeyActions },
    { group: "Users", actions: userActions },
  ].filter((group) => group.actions.length > 0);
}
