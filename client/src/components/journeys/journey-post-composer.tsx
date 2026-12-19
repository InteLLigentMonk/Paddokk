import { useState } from "react";
import { ActionIcon, Group, Paper, Textarea, Tooltip } from "@mantine/core";
import { Image as ImageIcon, Maximize2, SendHorizonal } from "lucide-react";
import { JourneyPostEditor } from "./journey-post-editor";
import { plainTextToHtml } from "./plain-text-to-html";
import type { JourneyDto } from "@/generated/api/schemas";
import { useNotifications } from "@/integrations/mantine";
import { useCreateJourneyPost } from "@/hooks/use-journey-detail";

type ComposerMode =
  | { kind: "quick" }
  | { kind: "full"; openFilePickerOnMount: boolean };

interface JourneyPostComposerProps {
  journey: JourneyDto;
}

// One line that grows as you type. Only the photo and expand buttons turn it
// into the full editor, in place, carrying over what was already typed.
export function JourneyPostComposer({ journey }: JourneyPostComposerProps) {
  const notifications = useNotifications();
  const [mode, setMode] = useState<ComposerMode>({ kind: "quick" });
  const [quickText, setQuickText] = useState("");
  const { mutate: createPost, isPending } = useCreateJourneyPost(
    Number(journey.id),
  );

  const canPublish = quickText.trim().length > 0 && !isPending;

  const publishQuickText = () => {
    if (!canPublish) return;
    createPost(
      { textContent: plainTextToHtml(quickText), images: [] },
      {
        onSuccess: () => setQuickText(""),
        onError: () =>
          notifications.error({
            message: "Failed to create post. Please try again.",
          }),
      },
    );
  };

  const openFullEditor = (openFilePickerOnMount: boolean) =>
    setMode({ kind: "full", openFilePickerOnMount });

  if (mode.kind === "full") {
    return (
      <Paper
        withBorder
        radius="md"
        p="sm"
        style={{ borderColor: "var(--mantine-primary-color-filled)" }}
      >
        <JourneyPostEditor
          journey={journey}
          initialContent={plainTextToHtml(quickText)}
          openFilePickerOnMount={mode.openFilePickerOnMount}
          onClose={() => {
            setQuickText("");
            setMode({ kind: "quick" });
          }}
        />
      </Paper>
    );
  }

  return (
    <Paper withBorder radius="md" p={4}>
      <Group gap={2} wrap="nowrap" align="flex-end">
        <Textarea
          aria-label="New update"
          placeholder="What happened with the car?"
          variant="unstyled"
          autosize
          minRows={1}
          maxRows={10}
          flex={1}
          px="xs"
          value={quickText}
          onChange={(event) => setQuickText(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              publishQuickText();
            }
          }}
          disabled={isPending}
        />
        <Tooltip label="Add photos">
          <ActionIcon
            variant="subtle"
            color="gray"
            size={44}
            aria-label="Add photos"
            onClick={() => openFullEditor(true)}
          >
            <ImageIcon size={20} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Open full editor">
          <ActionIcon
            variant="subtle"
            color="gray"
            size={44}
            aria-label="Open full editor"
            onClick={() => openFullEditor(false)}
          >
            <Maximize2 size={18} />
          </ActionIcon>
        </Tooltip>
        <ActionIcon
          variant={canPublish ? "filled" : "default"}
          size={44}
          aria-label="Publish"
          onClick={publishQuickText}
          disabled={!canPublish}
          loading={isPending}
        >
          <SendHorizonal size={18} />
        </ActionIcon>
      </Group>
    </Paper>
  );
}
