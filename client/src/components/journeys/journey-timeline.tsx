import { Avatar, Box, Text, Title } from "@mantine/core";
import { buildJourneyTimeline } from "./build-journey-timeline";
import { JourneyPostCard } from "./journey-post-card";
import classes from "./journey-timeline.module.css";
import type { ReactNode } from "react";
import type { JourneyDto, JourneyPostDto } from "@/generated/api/schemas";
import { optimizeImageUrl } from "@/lib/utils/optimize-image-url";

function RailLine({ ends = false }: { ends?: boolean }) {
  return (
    <Box
      aria-hidden
      className={ends ? `${classes.line} ${classes.lineEnd}` : classes.line}
    />
  );
}

interface JourneyTimelineProps {
  journey: JourneyDto;
  posts: Array<JourneyPostDto>;
  /** Shown at the top of the timeline, e.g. the owner's post composer. */
  composer?: ReactNode;
  /** True once the oldest post is loaded, so the start can be marked. */
  showJourneyStart: boolean;
}

// The journey thread as a vertical timeline: a rail with the date of each post
// (a dot on phones), a heading where a new month starts and "Day N" counted
// from when the journey was created.
export function JourneyTimeline({
  journey,
  posts,
  composer,
  showJourneyStart,
}: JourneyTimelineProps) {
  const entries = buildJourneyTimeline(posts, journey.createdAt);
  const journeyStartedOn = new Date(journey.createdAt).toLocaleDateString(
    "en-GB",
    { day: "numeric", month: "short", year: "numeric" },
  );

  return (
    <Box component="ol" p={0} m={0} style={{ listStyle: "none" }}>
      {composer && (
        <Box component="li" className={classes.row} pb="xl">
          <Box className={classes.rail} visibleFrom="sm" pt={4}>
            <Avatar
              src={optimizeImageUrl(journey.userAvatarUrl, 200) ?? null}
              alt={journey.userDisplayName}
              radius="xl"
            />
          </Box>
          <Box hiddenFrom="sm" />
          <Box miw={0}>{composer}</Box>
        </Box>
      )}

      {entries.map((entry) => (
        <Box component="li" key={String(entry.post.id)}>
          {entry.monthHeading && (
            <Box className={classes.row}>
              <Box className={classes.rail}>
                <RailLine />
              </Box>
              <Title
                order={2}
                size="xs"
                c="dimmed"
                tt="uppercase"
                className={classes.monthHeading}
              >
                {entry.monthHeading}
              </Title>
            </Box>
          )}
          <Box className={classes.row}>
            <Box className={classes.rail}>
              <RailLine />
              <Box className={classes.date} visibleFrom="sm" aria-hidden>
                <Text fz={26} fw={700} lh={1}>
                  {entry.dayOfMonth}
                </Text>
                <Text fz="xs" fw={700} c="dimmed" tt="uppercase" mt={4}>
                  {entry.monthShort}
                </Text>
              </Box>
              <Box className={classes.dot} hiddenFrom="sm" />
            </Box>
            <Box className={classes.content}>
              <JourneyPostCard
                entry={entry}
                journeyOwnerUsername={journey.ownerUsername}
              />
            </Box>
          </Box>
        </Box>
      ))}

      {showJourneyStart && (
        <Box component="li" className={classes.row}>
          <Box className={classes.rail}>
            <RailLine ends />
            <Box className={`${classes.dot} ${classes.dotStart}`} />
          </Box>
          <Text size="sm" c="dimmed" fw={600} pt={6} pb="md">
            Journey started · {journeyStartedOn}
          </Text>
        </Box>
      )}
    </Box>
  );
}
