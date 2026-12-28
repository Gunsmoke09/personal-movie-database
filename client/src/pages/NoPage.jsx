import { Title, Text, Stack } from "@mantine/core";

export default function NoPage() {
  return (
    <Stack mt="md">
      <Title order={2}>404</Title>
      <Text>Page not found.</Text>
    </Stack>
  );
}