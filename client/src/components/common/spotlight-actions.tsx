import { Avatar, Group, Stack, Text } from "@mantine/core";
import { Spotlight } from "@mantine/spotlight";
import { Car, Heart, Map as MapIcon, Users } from "lucide-react";
import classes from "./app-spotlight.module.css";
import type { ReactNode } from "react";
import type { LinkProps } from "@tanstack/react-router";
import type { JourneyDto, UserCarDto, UserDto } from "@/generated/api/schemas";

const iconProps = { size: 16, strokeWidth: 1.5 } as const;

export interface SpotlightResults {
  cars: ReadonlyArray<UserCarDto>;
  journeys: ReadonlyArray<JourneyDto>;
  users: ReadonlyArray<UserDto>;
}

export type SpotlightNavigation = Pick<LinkProps, "to" | "params">;

interface ResultRow {
  key: string;
  imageUrl: string | null | undefined;
  fallbackIcon: ReactNode;
  isUser: boolean;
  name: string;
  ownerUsername?: string;
  followerCount: number;
  likeCount?: number;
  navigation: SpotlightNavigation;
}

function carLabel(car: UserCarDto): string {
  const label = [car.year, car.carMakeName, car.carModelName]
    .filter((part) => part !== null && part !== undefined && part !== "")
    .join(" ");
  return label || car.customBuildName || car.nickname || car.slug;
}

function Counts({
  followerCount,
  likeCount,
}: {
  followerCount: number;
  likeCount?: number;
}) {
  return (
    <Group gap="md" wrap="nowrap" justify="flex-end">
      <Group
        gap={4}
        wrap="nowrap"
        aria-label={`${followerCount} followers`}
        c="dimmed"
      >
        <Users {...iconProps} aria-hidden />
        <Text size="md">{followerCount}</Text>
      </Group>
      {likeCount !== undefined && (
        <Group
          gap={4}
          wrap="nowrap"
          aria-label={`${likeCount} likes`}
          c="dimmed"
        >
          <Heart {...iconProps} aria-hidden />
          <Text size="md">{likeCount}</Text>
        </Group>
      )}
    </Group>
  );
}

function CategorySection({
  title,
  rows,
  onNavigate,
}: {
  title: string;
  rows: ReadonlyArray<ResultRow>;
  onNavigate: (navigation: SpotlightNavigation) => void;
}) {
  return (
    <Spotlight.ActionsGroup label={title}>
      {rows.map((row) => (
        <Spotlight.Action
          key={row.key}
          className={classes.action}
          closeSpotlightOnTrigger={false}
          onClick={() => onNavigate(row.navigation)}
        >
          <Group wrap="nowrap" gap="md" w="100%">
            <Avatar
              src={row.imageUrl}
              radius={row.isUser ? "xl" : "sm"}
              size="md"
            >
              {row.fallbackIcon}
            </Avatar>
            <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
              <Text size="md" fw={500} lineClamp={1}>
                {row.name}
              </Text>
              {row.ownerUsername && (
                <Text size="md" c="dimmed" lineClamp={1}>
                  @{row.ownerUsername}
                </Text>
              )}
            </Stack>
            <Counts
              followerCount={row.followerCount}
              likeCount={row.likeCount}
            />
          </Group>
        </Spotlight.Action>
      ))}
    </Spotlight.ActionsGroup>
  );
}

export const SPOTLIGHT_MAXIMUM_RESULTS_PER_CATEGORY = 8;

/**
 * Spotlight results as one Spotlight action group per category, max 8 rows each
 * (image | name + owner | counts). Order: Journeys, Cars, Users. Categories
 * without results are omitted.
 */
export function SpotlightResultsList({
  results,
  onNavigate,
}: {
  results: SpotlightResults;
  onNavigate: (navigation: SpotlightNavigation) => void;
}) {
  const journeyRows: Array<ResultRow> = results.journeys
    .slice(0, SPOTLIGHT_MAXIMUM_RESULTS_PER_CATEGORY)
    .map((journey) => ({
      key: `journey-${journey.id}`,
      imageUrl: journey.primaryImageUrl ?? journey.carPrimaryImageUrl,
      fallbackIcon: <MapIcon size={18} strokeWidth={1.5} />,
      isUser: false,
      name: journey.title,
      ownerUsername: journey.ownerUsername,
      followerCount: journey.subscriberCount,
      likeCount: journey.likeCount,
      navigation: {
        to: "/users/$username/journeys/$slug",
        params: { username: journey.ownerUsername, slug: journey.slug },
      },
    }));
  const carRows: Array<ResultRow> = results.cars
    .slice(0, SPOTLIGHT_MAXIMUM_RESULTS_PER_CATEGORY)
    .map((car) => ({
      key: `car-${car.id}`,
      imageUrl: car.primaryImageUrl,
      fallbackIcon: <Car size={18} strokeWidth={1.5} />,
      isUser: false,
      name: carLabel(car),
      ownerUsername: car.ownerUsername,
      followerCount: car.subscriberCount,
      likeCount: car.likeCount,
      navigation: {
        to: "/users/$username/cars/$slug",
        params: { username: car.ownerUsername, slug: car.slug },
      },
    }));
  const userRows: Array<ResultRow> = results.users
    .slice(0, SPOTLIGHT_MAXIMUM_RESULTS_PER_CATEGORY)
    .map((user) => ({
      key: `user-${user.id}`,
      imageUrl: user.avatarUrl,
      fallbackIcon: user.displayName.charAt(0).toUpperCase(),
      isUser: true,
      name: user.displayName,
      followerCount: user.followerCount,
      navigation: {
        to: "/users/$username",
        params: { username: user.username },
      },
    }));

  const sections = [
    { title: "Journeys", rows: journeyRows },
    { title: "Cars", rows: carRows },
    { title: "Users", rows: userRows },
  ].filter((section) => section.rows.length > 0);

  if (sections.length === 0) return null;

  return (
    <>
      {sections.map((section) => (
        <CategorySection
          key={section.title}
          title={section.title}
          rows={section.rows}
          onNavigate={onNavigate}
        />
      ))}
    </>
  );
}
