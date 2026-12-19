import { useState } from "react";
import {
  ActionIcon,
  Box,
  Group,
  Modal,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { Carousel } from "@mantine/carousel";
import { X } from "lucide-react";
import classes from "./journey-post-image-modal.module.css";
import type { EmblaCarouselType } from "embla-carousel";
import type { JourneyPostImageDto } from "@/generated/api/schemas";
import { CdnImage } from "@/components/shared/cdn-image";

interface PostImageModalProps {
  images: Array<JourneyPostImageDto>;
  initialIndex: number;
  /** Shown beside the counter, e.g. "14 Dec · Day 27". */
  title?: string;
  onClose: () => void;
}

// Full-screen image viewer: swipe or use the arrows on the carousel, jump
// with the thumbnails, and read each image's caption underneath.
export function PostImageModal({
  images,
  initialIndex,
  title,
  onClose,
}: PostImageModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [embla, setEmbla] = useState<EmblaCarouselType | null>(null);
  const hasMany = images.length > 1;
  const caption = images[currentIndex]?.caption;

  const showImage = (index: number) => {
    setCurrentIndex(index);
    embla?.scrollTo(index);
  };

  return (
    <Modal
      opened
      onClose={onClose}
      fullScreen
      withCloseButton={false}
      padding={0}
      aria-label="Image viewer"
      classNames={{ content: classes.content, body: classes.body }}
      transitionProps={{ transition: "fade", duration: 150 }}
    >
      <Group gap="sm" wrap="nowrap" px="md" py="xs" className={classes.bar}>
        {hasMany && (
          <Text fw={700} size="sm">
            {currentIndex + 1} / {images.length}
          </Text>
        )}
        <Text size="sm" className={classes.dimmed} truncate flex={1}>
          {title}
        </Text>
        <ActionIcon
          variant="subtle"
          color="gray"
          size={44}
          onClick={onClose}
          aria-label="Close image viewer"
          className={classes.close}
        >
          <X size={22} />
        </ActionIcon>
      </Group>

      <Box className={classes.stage}>
        <Carousel
          initialSlide={initialIndex}
          withControls={hasMany}
          withIndicators={false}
          height="100%"
          getEmblaApi={setEmbla}
          onSlideChange={setCurrentIndex}
          classNames={{ root: classes.carousel, control: classes.control }}
        >
          {images.map((image, index) => (
            <Carousel.Slide key={String(image.id)}>
              <Box className={classes.slide}>
                <CdnImage
                  src={image.imageUrl}
                  width={1600}
                  alt={
                    image.caption ?? `Image ${index + 1} of ${images.length}`
                  }
                  fit="contain"
                  h="100%"
                  w="100%"
                />
              </Box>
            </Carousel.Slide>
          ))}
        </Carousel>
      </Box>

      <Stack gap="sm" align="center" px="md" pt="sm" pb="lg">
        {caption && (
          <Text ta="center" maw={720} data-testid="image-viewer-caption">
            {caption}
          </Text>
        )}
        {hasMany && (
          <Group gap={6} justify="center">
            {images.map((image, index) => (
              <UnstyledButton
                key={String(image.id)}
                className={classes.thumbnail}
                data-active={index === currentIndex || undefined}
                aria-current={index === currentIndex}
                aria-label={`Show image ${index + 1}`}
                onClick={() => showImage(index)}
              >
                <CdnImage
                  src={image.imageUrl}
                  width={160}
                  alt=""
                  fit="cover"
                  h="100%"
                  w="100%"
                />
              </UnstyledButton>
            ))}
          </Group>
        )}
      </Stack>
    </Modal>
  );
}
