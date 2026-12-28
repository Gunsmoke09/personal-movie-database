import { Link } from "react-router-dom";
import { Card, Group, Image, Stack, Text, Button } from "@mantine/core";


export default function MovieListItem({ item, onRemove }) {
  const movie = item.movie;
  const hasPoster = movie?.posterURL && movie.posterURL.trim() !== "";

  return (
    <Card withBorder shadow="sm" radius="md" padding="lg">
      <Group align="flex-start" wrap="nowrap">
        <Link to={`/movies/${movie?._id}`} style={{ display: "inline-block", flexShrink: 0 }}>
          <Image
            src={hasPoster ? movie.posterURL : "https://placehold.co/120x180?text=No+Poster"}
            alt={hasPoster ? `${movie?.title} poster` : "No poster available"}
            w={120}
            radius="md"
          />
        </Link>

        <Stack gap="xs" style={{ flex: 1 }}>
          <Text
            fw={600}
            size="lg"
            component={Link}
            to={`/movies/${movie?._id}`}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            {movie?.title || "Unknown title"}
          </Text>

          <Text size="sm">Year: {movie?.year || "Unknown"}</Text>
          <Text size="sm">Director: {movie?.director || "Unknown"}</Text>
          <Text size="sm">IMDb Rating: {movie?.imdbRating ?? "N/A"}</Text>
          <Text size="sm">
            Added:{" "}
            {item.addedAt ? new Date(item.addedAt).toLocaleDateString() : "Unknown"}
          </Text>

          <Group mt="sm">
            <Button variant="light" component={Link} to={`/movies/${movie?._id}`}>
              Open
            </Button>
            <Button color="red" variant="light" onClick={() => onRemove(item._id)}>
              Remove
            </Button>
          </Group>
        </Stack>
      </Group>
    </Card>
  );
}
