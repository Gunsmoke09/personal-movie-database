import { Link } from "react-router-dom";
import { Card, Group, Image, Stack, Text, Button, NumberInput, Textarea } from "@mantine/core";
import { DateInput } from "@mantine/dates";


export default function WatchedListItem({
  item,
  isEditing,
  editRating,
  editReviewText,
  editWatchedOn,
  onEditRatingChange,
  onEditReviewTextChange,
  onEditWatchedOnChange,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onRemove
}) {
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
          <Text size="sm">Your Rating: {item.rating}/5</Text>
          <Text size="sm">
            Watched on:{" "}
            {item.watchedOn ? new Date(item.watchedOn).toLocaleDateString() : "Unknown"}
          </Text>
          <Text size="sm">
            Review: {item.reviewText?.trim() ? item.reviewText : "No review added"}
          </Text>

          {isEditing && (
            <Card withBorder radius="md" p="sm" mt="xs">
              <Stack>
                <NumberInput
                  label="Your Rating"
                  min={1}
                  max={5}
                  value={editRating}
                  onChange={(v) => onEditRatingChange(Number(v) || 1)}
                />
                <DateInput
                  label="Watched Date"
                  value={editWatchedOn}
                  onChange={onEditWatchedOnChange}
                />
                <Textarea
                  label="Your Review"
                  value={editReviewText}
                  onChange={(e) => onEditReviewTextChange(e.currentTarget.value)}
                  minRows={3}
                />
                <Group>
                  <Button onClick={onSaveEdit}>Save</Button>
                  <Button variant="subtle" onClick={onCancelEdit}>Cancel</Button>
                </Group>
              </Stack>
            </Card>
          )}

          <Group mt="sm">
            <Button variant="light" onClick={onStartEdit}>
              Edit Review / Rating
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
