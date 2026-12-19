import { useState } from "react";
import {
  ActionIcon,
  Box,
  Button,
  Group,
  Menu,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import {
  CornerDownRight,
  Flag,
  MoreVertical,
  Reply,
  Send,
  Trash2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { PostCommentDto } from "@/generated/api/schemas";
import {
  postCommentsQueryOptions,
  useCreateComment,
  useDeleteComment,
  useReplyToComment,
  useReportComment,
} from "@/hooks/use-journey-detail";
import { ExpandableText } from "@/components/common/expandable-text";
import { OwnerLink } from "@/components/common/owner-link";

const MAX_COMMENT_LENGTH = 500;

function formatRelativeDate(iso: string): string {
  const difference = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(difference / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

interface CommentInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isPending: boolean;
}

function CommentInput({
  label,
  value,
  onChange,
  onSubmit,
  isPending,
}: CommentInputProps) {
  const nearLimit = value.length >= MAX_COMMENT_LENGTH - 50;

  return (
    <Stack gap={2}>
      <Textarea
        aria-label={label}
        placeholder={`${label}...`}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            onSubmit();
          }
        }}
        autosize
        minRows={1}
        maxRows={6}
        maxLength={MAX_COMMENT_LENGTH}
        disabled={isPending}
        rightSectionPointerEvents="all"
        rightSection={
          <ActionIcon
            variant="subtle"
            onClick={onSubmit}
            disabled={!value.trim() || isPending}
            loading={isPending}
            aria-label="Send"
          >
            <Send size={16} />
          </ActionIcon>
        }
      />
      {nearLimit && (
        <Text
          size="xs"
          c={value.length >= MAX_COMMENT_LENGTH ? "red" : "dimmed"}
          ta="right"
        >
          {value.length}/{MAX_COMMENT_LENGTH}
        </Text>
      )}
    </Stack>
  );
}

interface CommentItemProps {
  comment: PostCommentDto;
  postId: number;
  isPostOwner: boolean;
}

function CommentItem({ comment, postId, isPostOwner }: CommentItemProps) {
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyText, setReplyText] = useState("");
  const { mutate: deleteComment, isPending: isDeleting } =
    useDeleteComment(postId);
  const { mutate: reply, isPending: isReplying } = useReplyToComment(postId);
  const { mutate: reportComment, isPending: isReporting } = useReportComment();
  const { reply: ownerReply } = comment;

  const handleReply = () => {
    const trimmed = replyText.trim();
    if (!trimmed) return;
    reply(
      { content: trimmed, parentCommentId: Number(comment.id) },
      {
        onSuccess: () => {
          setReplyText("");
          setShowReplyInput(false);
        },
      },
    );
  };

  return (
    <Box component="li">
      <Group align="flex-start" gap="xs" wrap="nowrap">
        <Stack gap={4} flex={1} miw={0}>
          <OwnerLink
            target={{ kind: "user", username: comment.userUsername }}
            avatarUrl={comment.userAvatarUrl}
            primaryText={comment.userDisplayName}
            secondaryText={
              comment.isEdited
                ? `${formatRelativeDate(comment.createdAt)} · edited`
                : formatRelativeDate(comment.createdAt)
            }
            avatarSize="sm"
            avatarRadius="xl"
            primaryTextSize="sm"
          />
          <Box pl={38}>
            <ExpandableText text={comment.content} maxLines={4} />

            {/* The post owner's single reply: one flat line, never a nested thread. */}
            {ownerReply && (
              <Group
                role="group"
                aria-label={`Reply from ${ownerReply.userDisplayName}`}
                gap="xs"
                wrap="nowrap"
                align="flex-start"
                mt="xs"
              >
                <Box c="var(--mantine-primary-color-filled)" pt={3} aria-hidden>
                  <CornerDownRight size={16} />
                </Box>
                <Stack gap={0} flex={1} miw={0}>
                  <Text size="sm">
                    <Text span fw={600} c="var(--mantine-primary-color-filled)">
                      {ownerReply.userDisplayName}
                    </Text>{" "}
                    <Text span c="dimmed" size="xs">
                      · {formatRelativeDate(ownerReply.createdAt)}
                    </Text>
                  </Text>
                  <Text size="sm" style={{ wordBreak: "break-word" }}>
                    {ownerReply.content}
                  </Text>
                </Stack>
                {ownerReply.isOwner && (
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="sm"
                    aria-label="Delete reply"
                    onClick={() => deleteComment(Number(ownerReply.id))}
                    loading={isDeleting}
                  >
                    <Trash2 size={14} />
                  </ActionIcon>
                )}
              </Group>
            )}

            {isPostOwner && !ownerReply && !showReplyInput && (
              <Button
                variant="subtle"
                color="gray"
                size="compact-xs"
                ml={-6}
                mt={2}
                leftSection={<Reply size={12} />}
                onClick={() => setShowReplyInput(true)}
              >
                Reply
              </Button>
            )}

            {showReplyInput && !ownerReply && (
              <Box mt="xs">
                <CommentInput
                  label="Write a reply"
                  value={replyText}
                  onChange={setReplyText}
                  onSubmit={handleReply}
                  isPending={isReplying}
                />
              </Box>
            )}
          </Box>
        </Stack>

        {comment.isOwner ? (
          <ActionIcon
            variant="subtle"
            color="gray"
            size="sm"
            aria-label="Delete comment"
            onClick={() => deleteComment(Number(comment.id))}
            loading={isDeleting}
          >
            <Trash2 size={14} />
          </ActionIcon>
        ) : (
          <Menu position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon
                variant="subtle"
                size="sm"
                color="gray"
                aria-label="Comment actions"
                loading={isReporting}
              >
                <MoreVertical size={14} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                color="red"
                leftSection={<Flag size={14} />}
                onClick={() =>
                  reportComment({
                    commentId: Number(comment.id),
                    reason: "user-reported",
                  })
                }
              >
                Report
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        )}
      </Group>
    </Box>
  );
}

interface JourneyPostCommentsProps {
  postId: number;
  isPostOwner?: boolean;
}

// Comments shown in place under a post. Loads them when it mounts, so the post
// card only renders it once the reader opens the comments.
export function JourneyPostComments({
  postId,
  isPostOwner = false,
}: JourneyPostCommentsProps) {
  const [text, setText] = useState("");
  const { data, isLoading } = useQuery(postCommentsQueryOptions(postId));
  const { mutate: createComment, isPending } = useCreateComment(postId);

  const comments = data?.items ?? [];

  const handleSubmit = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    createComment(trimmed, { onSuccess: () => setText("") });
  };

  return (
    <Stack gap="md" aria-busy={isLoading}>
      {!isLoading && comments.length === 0 && (
        <Text size="sm" c="dimmed">
          No comments yet. Be the first!
        </Text>
      )}
      {comments.length > 0 && (
        <Stack
          component="ul"
          gap="md"
          p={0}
          m={0}
          style={{ listStyle: "none" }}
        >
          {comments.map((comment) => (
            <CommentItem
              key={String(comment.id)}
              comment={comment}
              postId={postId}
              isPostOwner={isPostOwner}
            />
          ))}
        </Stack>
      )}
      <CommentInput
        label="Write a comment"
        value={text}
        onChange={setText}
        onSubmit={handleSubmit}
        isPending={isPending}
      />
    </Stack>
  );
}
