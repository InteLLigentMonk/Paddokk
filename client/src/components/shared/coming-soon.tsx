import { Button, Container, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import { Construction } from "lucide-react";

interface ComingSoonProps {
  heading: string;
  description: string;
}

export function ComingSoon({ heading, description }: ComingSoonProps) {
  return (
    <Container size="sm" py="xl">
      <Stack align="center" gap="md" ta="center" py="xl">
        <ThemeIcon
          size={96}
          radius="100%"
          variant="light"
          aria-hidden
          data-testid="coming-soon-illustration"
        >
          <Construction size={48} />
        </ThemeIcon>
        <Title order={1}>{heading}</Title>
        <Text c="dimmed" maw={480}>
          {description}
        </Text>
        <Button component={Link} to="/feed" variant="light">
          Back to feed
        </Button>
      </Stack>
    </Container>
  );
}
