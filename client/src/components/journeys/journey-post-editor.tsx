import { useEffect, useRef, useState } from "react";
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Image,
  Loader,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { Dropzone, IMAGE_MIME_TYPE } from "@mantine/dropzone";
import { Image as ImageIcon, Upload, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { JourneyDto } from "@/generated/api/schemas";
import { useNotifications } from "@/integrations/mantine";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { useCreateJourneyPost } from "@/hooks/use-journey-detail";
import { getImageLimitsFn } from "@/lib/api/limits";
import { carKeys } from "@/lib/api/cars.keys";
import { handleUploadError } from "@/lib/api/upload-error";
import {
  journeysDeleteJourneyPostImage,
  journeysUploadJourneyPostImage,
} from "@/generated/api/journeys/journeys";

const SUBSCRIPTION_TIER_LABELS: Record<number, string> = {
  0: "Free",
  1: "Silver",
  2: "Gold",
  3: "Platinum",
  4: "Diamond",
};

interface UploadedImage {
  temporaryId: string;
  imageUrl: string;
  caption: string;
  sortOrder: number;
  previewUrl: string;
  isUploading: boolean;
}

interface JourneyPostEditorProps {
  journey: JourneyDto;
  /** HTML to start from, e.g. what was typed in the quick composer. */
  initialContent?: string;
  /** Open the file picker straight away (the composer's photo button). */
  openFilePickerOnMount?: boolean;
  /** Called after a cancel or a successful publish. */
  onClose: () => void;
}

// The full post editor: rich text, photo uploads with captions and the
// subscription image limit. Rendered in place by the composer, not in a modal.
export function JourneyPostEditor({
  journey,
  initialContent = "",
  openFilePickerOnMount = false,
  onClose,
}: JourneyPostEditorProps) {
  const notifications = useNotifications();
  const [content, setContent] = useState(initialContent);
  const [images, setImages] = useState<Array<UploadedImage>>([]);
  const openFilePickerRef = useRef<() => void>(null);

  const journeyId = Number(journey.id);

  useEffect(() => {
    if (openFilePickerOnMount) openFilePickerRef.current?.();
  }, [openFilePickerOnMount]);

  const { data: imageLimits } = useQuery({
    queryKey: carKeys.imageLimits,
    queryFn: () => getImageLimitsFn(),
  });

  const maxImages = Number(imageLimits?.maxImagesPerPost ?? 1);
  const uploadedCount = images.filter((image) => !image.isUploading).length;
  const canAddMoreImages = images.length < maxImages;
  const tierLabel =
    SUBSCRIPTION_TIER_LABELS[Number(imageLimits?.subscriptionTier ?? 0)] ??
    "Free";

  const { mutate: createPost, isPending } = useCreateJourneyPost(journeyId);

  const cleanupImages = async (imagesToClean: Array<UploadedImage>) => {
    const uploaded = imagesToClean.filter(
      (image) => image.imageUrl && !image.isUploading,
    );
    await Promise.all(
      uploaded.map((image) =>
        journeysDeleteJourneyPostImage(journeyId, {
          journeyId,
          imageUrl: image.imageUrl,
        }).catch(() => {}),
      ),
    );
    imagesToClean.forEach((image) => URL.revokeObjectURL(image.previewUrl));
  };

  const handleCancel = async () => {
    await cleanupImages(images);
    onClose();
  };

  // Uploads a single file as its own optimistic preview entry. Standalone and
  // idempotent, so a connection failure can offer a Retry that simply re-runs it.
  const uploadImage = (file: File) => {
    const temporaryId = crypto.randomUUID();
    const previewUrl = URL.createObjectURL(file);

    setImages((previous) => [
      ...previous,
      {
        temporaryId,
        imageUrl: "",
        caption: "",
        sortOrder: previous.length,
        previewUrl,
        isUploading: true,
      },
    ]);

    journeysUploadJourneyPostImage(journeyId, { file })
      .then((result) => {
        setImages((previous) =>
          previous.map((image) =>
            image.temporaryId === temporaryId
              ? { ...image, imageUrl: result.imageUrl, isUploading: false }
              : image,
          ),
        );
      })
      .catch((error) => {
        setImages((previous) =>
          previous.filter((image) => image.temporaryId !== temporaryId),
        );
        URL.revokeObjectURL(previewUrl);
        handleUploadError(error, () => uploadImage(file));
      });
  };

  const handleDrop = (files: Array<File>) => {
    const remaining = maxImages - images.length;
    for (const file of files.slice(0, remaining)) {
      uploadImage(file);
    }
  };

  const handleRemoveImage = (temporaryId: string) => {
    const image = images.find((item) => item.temporaryId === temporaryId);
    setImages((previous) =>
      previous
        .filter((item) => item.temporaryId !== temporaryId)
        .map((item, index) => ({ ...item, sortOrder: index })),
    );
    if (image) {
      URL.revokeObjectURL(image.previewUrl);
      if (image.imageUrl) {
        journeysDeleteJourneyPostImage(journeyId, {
          journeyId,
          imageUrl: image.imageUrl,
        }).catch(() => {});
      }
    }
  };

  const handleCaptionChange = (temporaryId: string, caption: string) => {
    setImages((previous) =>
      previous.map((image) =>
        image.temporaryId === temporaryId ? { ...image, caption } : image,
      ),
    );
  };

  const hasText = content.replace(/<[^>]*>/g, "").trim().length > 0;
  const hasImages = images.some(
    (image) => image.imageUrl && !image.isUploading,
  );
  const isUploading = images.some((image) => image.isUploading);
  const isSubmitDisabled = (!hasText && !hasImages) || isPending || isUploading;

  const handleSubmit = () => {
    const uploadedImages = images
      .filter((image) => image.imageUrl && !image.isUploading)
      .map((image) => ({
        imageUrl: image.imageUrl,
        caption: image.caption || null,
        sortOrder: image.sortOrder,
      }));

    createPost(
      { textContent: hasText ? content : null, images: uploadedImages },
      {
        onSuccess: () => {
          images.forEach((image) => URL.revokeObjectURL(image.previewUrl));
          onClose();
        },
        onError: () => {
          notifications.error({
            message: "Failed to create post. Please try again.",
          });
        },
      },
    );
  };

  return (
    <Stack gap="md">
      <RichTextEditor content={content} onChange={setContent} />

      {images.length > 0 && (
        <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm">
          {images.map((image) => (
            <Box key={image.temporaryId} pos="relative">
              <Image
                src={image.previewUrl}
                h={120}
                radius="sm"
                fit="cover"
                alt={image.caption || "Post image"}
              />
              {image.isUploading && (
                <Box
                  pos="absolute"
                  inset={0}
                  display="flex"
                  bdrs="sm"
                  style={{
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "rgba(0, 0, 0, 0.4)",
                  }}
                >
                  <Loader size="sm" color="white" />
                </Box>
              )}
              {!image.isUploading && (
                <ActionIcon
                  size="sm"
                  radius="xl"
                  onClick={() => handleRemoveImage(image.temporaryId)}
                  pos="absolute"
                  top={4}
                  right={4}
                  aria-label="Remove image"
                >
                  <X size={12} />
                </ActionIcon>
              )}
              <TextInput
                placeholder="Caption..."
                aria-label="Image caption"
                size="xs"
                mt={4}
                value={image.caption}
                onChange={(event) =>
                  handleCaptionChange(
                    image.temporaryId,
                    event.currentTarget.value,
                  )
                }
                disabled={image.isUploading}
                maxLength={500}
              />
            </Box>
          ))}
        </SimpleGrid>
      )}

      {canAddMoreImages && (
        <Dropzone
          openRef={openFilePickerRef}
          onDrop={handleDrop}
          onReject={() =>
            notifications.error({
              message: "Invalid file. Max 10MB, images only.",
            })
          }
          maxSize={10 * 1024 * 1024}
          accept={IMAGE_MIME_TYPE}
          disabled={isPending}
        >
          <Group
            justify="center"
            gap="sm"
            py="sm"
            style={{ pointerEvents: "none" }}
          >
            <Dropzone.Accept>
              <Upload size={24} color="var(--mantine-primary-color-filled)" />
            </Dropzone.Accept>
            <Dropzone.Reject>
              <X size={24} color="var(--mantine-color-red-filled)" />
            </Dropzone.Reject>
            <Dropzone.Idle>
              <ImageIcon size={24} color="var(--mantine-color-dimmed)" />
            </Dropzone.Idle>
            <Text size="sm" c="dimmed">
              Drop photos here or click to choose
            </Text>
          </Group>
        </Dropzone>
      )}

      <Group justify="space-between" align="center" gap="sm">
        <Group gap="xs">
          <Badge variant="light" size="sm">
            {uploadedCount} / {maxImages} images
          </Badge>
          <Badge variant="outline" size="sm" color="gray">
            {tierLabel}
          </Badge>
        </Group>

        <Group gap="sm">
          <Button variant="default" onClick={handleCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitDisabled}
            loading={isPending}
          >
            Publish
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}
