import { useEffect, useRef, useState } from "react";
import {
  Anchor,
  Box,
  Button,
  Group,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
import { JourneyPostComments } from "./journey-post-comments";
import { PostImageModal } from "./journey-post-image-modal";
import classes from "./journey-post-card.module.css";
import type { JourneyTimelineEntry } from "./build-journey-timeline";
import type { JourneyPostImageDto } from "@/generated/api/schemas";
import { CdnImage } from "@/components/shared/cdn-image";

const MAX_VISIBLE_IMAGES = 3;

interface PostImagesProps {
  images: Array<JourneyPostImageDto>;
  onOpen: (index: number) => void;
}

function PostImages({ images, onOpen }: PostImagesProps) {
  const visible = images.slice(0, MAX_VISIBLE_IMAGES);
  const hiddenCount = images.length - visible.length;
  const layout =
    visible.length === 1
      ? classes.single
      : visible.length === 2
        ? classes.pair
        : classes.gallery;

  return (
    <Box className={`${classes.images} ${layout}`}>
      {visible.map((image, index) => {
        const isLastWithMore = hiddenCount > 0 && index === visible.length - 1;
        return (
          <UnstyledButton
            key={String(image.id)}
            className={classes.tile}
            onClick={() => onOpen(index)}
            aria-label={
              isLastWithMore
                ? `View image ${index + 1} of ${images.length} and ${hiddenCount} more`
                : `View image ${index + 1} of ${images.length}`
            }
          >
            <CdnImage
              src={image.imageUrl}
              width={index === 0 ? 1200 : 600}
              alt={image.caption ?? ""}
              fit="cover"
              w="100%"
              h="100%"
            />
            {isLastWithMore && (
              <Box className={classes.more} aria-hidden>
                +{hiddenCount}
              </Box>
            )}
          </UnstyledButton>
        );
      })}
    </Box>
  );
}

interface PostTextProps {
  html: string;
  /** Text-only posts get larger type, since the words are the whole post. */
  prominent: boolean;
}

function PostText({ html, prominent }: PostTextProps) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) {
      setOverflows(ref.current.scrollHeight > ref.current.clientHeight + 1);
    }
  }, [html]);

  return (
    <Stack gap="xs">
      {/* textContent is sanitized by the API before it is stored. */}
      <Text
        component="div"
        ref={ref}
        fz={prominent ? "lg" : "md"}
        fw={prominent ? 500 : undefined}
        className={
          expanded ? classes.text : `${classes.text} ${classes.clamped}`
        }
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {(overflows || expanded) && (
        <Anchor
          component="button"
          size="sm"
          onClick={() => setExpanded((value) => !value)}
        >
          <Group gap={4} align="center" wrap="nowrap">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {expanded ? "Show less" : "Show more"}
          </Group>
        </Anchor>
      )}
    </Stack>
  );
}

interface JourneyPostCardProps {
  entry: JourneyTimelineEntry;
  /** Posts by someone else (e.g. a team member) name their author. */
  journeyOwnerUsername: string;
}

export function JourneyPostCard({
  entry,
  journeyOwnerUsername,
}: JourneyPostCardProps) {
  const { post } = entry;
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const images = [...post.images].sort(
    (a, b) => Number(a.sortOrder) - Number(b.sortOrder),
  );
  const commentCount = Number(post.commentCount);
  const showAuthor = post.userUsername !== journeyOwnerUsername;

  return (
    <Box component="article">
      <Stack gap="sm">
        <Text size="sm" c="dimmed" fw={600}>
          <Text span hiddenFrom="sm" inherit>
            {entry.dayOfMonth} {entry.monthShort} ·{" "}
          </Text>
          Day {entry.dayNumber} · {entry.time}
          {showAuthor && ` · ${post.userDisplayName}`}
          {post.isEdited && " · edited"}
        </Text>

        {post.textContent && (
          <PostText html={post.textContent} prominent={images.length === 0} />
        )}

        {images.length > 0 && (
          <PostImages images={images} onOpen={setLightboxIndex} />
        )}

        <Group>
          <Button
            variant="subtle"
            color="gray"
            size="compact-sm"
            ml={-8}
            leftSection={<MessageSquare size={14} />}
            aria-expanded={commentsOpen}
            onClick={() => setCommentsOpen((open) => !open)}
          >
            {commentsOpen
              ? "Hide comments"
              : commentCount > 0
                ? `${commentCount} ${commentCount === 1 ? "comment" : "comments"}`
                : "Comment"}
          </Button>
        </Group>

        {commentsOpen && (
          <Box className={classes.comments}>
            <JourneyPostComments
              postId={Number(post.id)}
              isPostOwner={post.isOwner}
            />
          </Box>
        )}
      </Stack>

      {lightboxIndex !== null && (
        <PostImageModal
          images={images}
          initialIndex={lightboxIndex}
          title={`${entry.dayOfMonth} ${entry.monthShort} · Day ${entry.dayNumber}`}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </Box>
  );
}
