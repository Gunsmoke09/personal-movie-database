import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Title,
  Stack,
  Card,
  Text,
  Image,
  Loader,
  Center,
  Alert,
  Group,
  Button,
  Badge,
  NumberInput,
  Textarea,
  Modal
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";

const toIsoDate = (value) => {
  if (!value) return undefined;

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Please enter a valid watched date.");
  }

  return date.toISOString();
};

export default function MovieDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [watchLaterItem, setWatchLaterItem] = useState(null);
  const [watchedItem, setWatchedItem] = useState(null);

  const [watchLaterNotes, setWatchLaterNotes] = useState("");

  const [rating, setRating] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [watchedOn, setWatchedOn] = useState(null);

  const [editWatchLaterOpen, setEditWatchLaterOpen] = useState(false);
  const [editWatchLaterNotes, setEditWatchLaterNotes] = useState("");

  const [editWatchedOpen, setEditWatchedOpen] = useState(false);
  const [editRating, setEditRating] = useState("");
  const [editReviewText, setEditReviewText] = useState("");
  const [editWatchedOn, setEditWatchedOn] = useState(null);

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  const token = localStorage.getItem("jwt");

  const fetchMovieAndState = async () => {
    try {
      setLoading(true);
      setError("");
      setFormError("");

      const movieResponse = await fetch(`${apiBaseUrl}/movies/${id}`);
      const movieData = await movieResponse.json();

      if (!movieResponse.ok) {
        const firstError = movieData.errors?.[0]?.msg;
        throw new Error(firstError || movieData.error || "Failed to fetch movie");
      }

      setMovie(movieData);

      if (!token) {
        setWatchLaterItem(null);
        setWatchedItem(null);
        return;
      }

      const [watchLaterResponse, watchedResponse] = await Promise.all([
        fetch(`${apiBaseUrl}/watchlater?movieId=${id}&limit=1&page=1`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }),
        fetch(`${apiBaseUrl}/watched?movieId=${id}&limit=1&page=1`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })
      ]);

      const watchLaterData = await watchLaterResponse.json();
      const watchedData = await watchedResponse.json();

      if (watchLaterResponse.ok) {
        const existingWatchLater = watchLaterData.results?.[0] || null;
        setWatchLaterItem(existingWatchLater);
        setWatchLaterNotes(existingWatchLater?.notes || "");
        setEditWatchLaterNotes(existingWatchLater?.notes || "");
      } else {
        setWatchLaterItem(null);
      }

      if (watchedResponse.ok) {
        const existingWatched = watchedData.results?.[0] || null;
        setWatchedItem(existingWatched);

        if (existingWatched) {
          setEditRating(existingWatched.rating ?? "");
          setEditReviewText(existingWatched.reviewText || "");
          setEditWatchedOn(existingWatched.watchedOn ? new Date(existingWatched.watchedOn) : null);
        }
      } else {
        setWatchedItem(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovieAndState();
  }, [id, token]);

  const handleAddToWatchLater = async () => {
    if (!token) {
      notifications.show({
        color: "red",
        title: "Login required",
        message: "Please login to use Watch Later"
      });
      navigate("/login");
      return;
    }

    try {
      setFormError("");

      const response = await fetch(`${apiBaseUrl}/watchlater`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          movie: id,
          notes: watchLaterNotes
        })
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to add to Watch Later");
      }

      await fetchMovieAndState();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleUpdateWatchLater = async () => {
    if (!token || !watchLaterItem) return;

    try {
      setFormError("");

      const response = await fetch(`${apiBaseUrl}/watchlater/${watchLaterItem._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          notes: editWatchLaterNotes
        })
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to update Watch Later");
      }

      setEditWatchLaterOpen(false);
      await fetchMovieAndState();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleRemoveFromWatchLater = async () => {
    if (!token || !watchLaterItem) return;

    try {
      setFormError("");

      const response = await fetch(`${apiBaseUrl}/watchlater/${watchLaterItem._id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to remove from Watch Later");
      }

      await fetchMovieAndState();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleMarkAsWatched = async () => {
    if (!token) {
      notifications.show({
        color: "red",
        title: "Login required",
        message: "Please login to mark movies as watched"
      });
      navigate("/login");
      return;
    }

    try {
      setFormError("");

      const numericRating = Number(rating);

      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        setFormError("Rating must be a whole number between 1 and 5.");
        return;
      }

      if (watchedOn) {
        const parsedDate = watchedOn instanceof Date ? watchedOn : new Date(watchedOn);

        if (Number.isNaN(parsedDate.getTime())) {
          setFormError("Please choose a valid watched date.");
          return;
        }

        if (parsedDate > new Date()) {
          setFormError("Watched date cannot be later than today.");
          return;
        }
      }

      const response = await fetch(`${apiBaseUrl}/watched`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          movie: id,
          rating: numericRating,
          reviewText,
          watchedOn: toIsoDate(watchedOn)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to mark as watched");
      }

      setRating("");
      setReviewText("");
      setWatchedOn(null);

      await fetchMovieAndState();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleUpdateWatched = async () => {
    if (!token || !watchedItem) return;

    try {
      setFormError("");

      const numericRating = Number(editRating);

      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        setFormError("Rating must be a whole number between 1 and 5.");
        return;
      }

      if (editWatchedOn) {
        const parsedDate = editWatchedOn instanceof Date ? editWatchedOn : new Date(editWatchedOn);

        if (Number.isNaN(parsedDate.getTime())) {
          setFormError("Please choose a valid watched date.");
          return;
        }

        if (parsedDate > new Date()) {
          setFormError("Watched date cannot be later than today.");
          return;
        }
      }

      const response = await fetch(`${apiBaseUrl}/watched/${watchedItem._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          rating: numericRating,
          reviewText: editReviewText,
          watchedOn: toIsoDate(editWatchedOn)
        })
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to update watched movie");
      }

      setEditWatchedOpen(false);
      await fetchMovieAndState();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleRemoveWatched = async () => {
    if (!token || !watchedItem) return;

    try {
      setFormError("");

      const response = await fetch(`${apiBaseUrl}/watched/${watchedItem._id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to remove watched movie");
      }

      setEditWatchedOpen(false);
      await fetchMovieAndState();
    } catch (err) {
      setFormError(err.message);
    }
  };

  if (loading) {
    return (
      <Center mt="xl">
        <Loader />
      </Center>
    );
  }

  if (error) {
    return (
      <Alert color="red" title="Error" mt="md">
        {error}
      </Alert>
    );
  }

  if (!movie) {
    return (
      <Alert color="red" title="Not found" mt="md">
        Movie not found.
      </Alert>
    );
  }

  const hasPoster = movie.posterURL && movie.posterURL.trim() !== "";

  return (
    <Stack mt="md">
      <Group align="flex-start" wrap="nowrap">
        <Image
          src={hasPoster ? movie.posterURL : "https://placehold.co/300x450?text=No+Poster"}
          alt={movie.title}
          w={260}
          radius="md"
        />

        <Stack gap="sm" style={{ flex: 1 }}>
          <Title order={2}>{movie.title}</Title>

          <Group gap="xs">
            {watchLaterItem && <Badge color="blue">Watch Later</Badge>}
            {watchedItem && <Badge color="green">Watched</Badge>}
          </Group>

          <Text>
            <Text component="span" fw={700}>Year:</Text> {movie.year || "Unknown"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Rated:</Text> {movie.rated || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Released:</Text> {movie.released || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Runtime:</Text> {movie.runtime || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Genre:</Text>{" "}
            {Array.isArray(movie.genre) ? movie.genre.join(", ") : movie.genre || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Director:</Text> {movie.director || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Writer:</Text> {movie.writer || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Actors:</Text>{" "}
            {Array.isArray(movie.actors) ? movie.actors.join(", ") : movie.actors || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Language:</Text>{" "}
            {Array.isArray(movie.language) ? movie.language.join(", ") : movie.language || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Country:</Text> {movie.country || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Awards:</Text> {movie.awards || "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>IMDb Rating:</Text> {movie.imdbRating ?? "N/A"}
          </Text>
          <Text>
            <Text component="span" fw={700}>Plot:</Text> {movie.plot || "N/A"}
          </Text>
        </Stack>
      </Group>

      {formError && (
        <Alert color="red" title="Error">
          {formError}
        </Alert>
      )}

      <Card withBorder shadow="sm" radius="md" padding="md">
        <Stack>
          <Title order={4}>Watch Later</Title>

          {watchLaterItem ? (
            <>
              <Text size="sm">
                <Text component="span" fw={700}>Notes:</Text>{" "}
                {watchLaterItem.notes?.trim() ? watchLaterItem.notes : "No notes added"}
              </Text>

              <Group>
                <Button variant="light" onClick={() => setEditWatchLaterOpen(true)}>
                  Edit Watch Later
                </Button>

                <Button color="red" variant="light" onClick={handleRemoveFromWatchLater}>
                  Remove from Watch Later
                </Button>
              </Group>
            </>
          ) : (
            <>
              <Textarea
                label="Notes"
                placeholder="Add a note..."
                value={watchLaterNotes}
                onChange={(event) => setWatchLaterNotes(event.currentTarget.value)}
                autosize
                minRows={3}
              />

              <Group>
                <Button onClick={handleAddToWatchLater}>Add to Watch Later</Button>
              </Group>
            </>
          )}
        </Stack>
      </Card>

      {!watchedItem ? (
        <Card withBorder shadow="sm" radius="md" padding="md">
          <Stack>
            <Title order={4}>Mark as Watched</Title>

            <NumberInput
              label="Your Rating"
              placeholder="1 to 5"
              value={rating}
              onChange={setRating}
              clampBehavior="none"
            />

            <Textarea
              label="Your Review"
              placeholder="Write your review..."
              value={reviewText}
              onChange={(event) => setReviewText(event.currentTarget.value)}
              autosize
              minRows={3}
            />

            <DateInput
              label="Watched On"
              placeholder="Select date"
              value={watchedOn}
              onChange={setWatchedOn}
              clearable
            />

            <Group>
              <Button onClick={handleMarkAsWatched}>Save Watched Status</Button>
            </Group>
          </Stack>
        </Card>
      ) : (
        <Card withBorder shadow="md" radius="lg" padding="lg" mt="md">
          <Stack gap="sm">
            <Title order={3}>Your Watched Status</Title>

            <Text size="md">
              <Text component="span" fw={700}>Your Rating:</Text> {watchedItem.rating}/5
            </Text>

            <Text size="md">
              <Text component="span" fw={700}>Watched On:</Text>{" "}
              {watchedItem.watchedOn
                ? new Date(watchedItem.watchedOn).toLocaleDateString()
                : "Unknown"}
            </Text>

            <Text size="md">
              <Text component="span" fw={700}>Your Review:</Text>{" "}
              {watchedItem.reviewText?.trim() ? watchedItem.reviewText : "No review added"}
            </Text>

            <Group mt="xs">
              <Button variant="light" onClick={() => setEditWatchedOpen(true)}>
                Edit Review
              </Button>

              <Button color="red" variant="light" onClick={handleRemoveWatched}>
                Remove Watched
              </Button>
            </Group>
          </Stack>
        </Card>
      )}

      <Modal
        opened={editWatchLaterOpen}
        onClose={() => setEditWatchLaterOpen(false)}
        title="Edit Watch Later"
        centered
      >
        <Stack>
          <Textarea
            label="Notes"
            placeholder="Add a note..."
            value={editWatchLaterNotes}
            onChange={(event) => setEditWatchLaterNotes(event.currentTarget.value)}
            autosize
            minRows={3}
          />

          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setEditWatchLaterOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateWatchLater}>Save</Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={editWatchedOpen}
        onClose={() => setEditWatchedOpen(false)}
        title="Edit Watched Review"
        centered
      >
        <Stack>
          <NumberInput
            label="Your Rating"
            placeholder="1 to 5"
            value={editRating}
            onChange={setEditRating}
            clampBehavior="none"
          />

          <Textarea
            label="Your Review"
            placeholder="Write your review..."
            value={editReviewText}
            onChange={(event) => setEditReviewText(event.currentTarget.value)}
            autosize
            minRows={3}
          />

          <DateInput
            label="Watched On"
            placeholder="Select date"
            value={editWatchedOn}
            onChange={setEditWatchedOn}
            clearable
          />

          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setEditWatchedOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateWatched}>Save</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}