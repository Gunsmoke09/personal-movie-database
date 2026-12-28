import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Title,
  Stack,
  Card,
  Text,
  Button,
  Loader,
  Center,
  Alert,
  Group,
  TextInput,
  Select,
  Pagination,
  Image,
  Textarea,
  NumberInput
} from "@mantine/core";
import { DateInput } from "@mantine/dates";

// Change 5: safely convert to ISO date string with a readable error
const toIsoDate = (value) => {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error("Please enter a valid watched date.");
  }
  return date.toISOString();
};

export default function Watched() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const [editingId, setEditingId] = useState("");
  // Change 7: unclamped string state for rating; validate on save
  const [editRating, setEditRating] = useState("");
  const [editReviewText, setEditReviewText] = useState("");
  const [editWatchedOn, setEditWatchedOn] = useState(null);
  // Change 1: fixed on-screen form error instead of disappearing notification
  const [formError, setFormError] = useState("");

  const token = localStorage.getItem("jwt");
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

  const fetchWatchedItems = async () => {
    if (!token) {
      setError("Please login to view your watched movies.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
        sortBy,
        order
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(
        `${apiBaseUrl}/watched?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to fetch watched movies");
      }

      setItems(data.results || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWatchedItems();
  }, [page, sortBy, order]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    fetchWatchedItems();
  };

  const handleDelete = async (id) => {
    try {
      const response = await fetch(`${apiBaseUrl}/watched/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to delete watched movie");
      }

      fetchWatchedItems();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEditing = (item) => {
    setEditingId(item._id);
    setEditRating(item.rating ?? "");  // Change 7
    setEditReviewText(item.reviewText || "");
    setEditWatchedOn(item.watchedOn ? new Date(item.watchedOn) : null);
    setFormError("");
  };

  const cancelEditing = () => {
    setEditingId("");
    setEditRating("");
    setEditReviewText("");
    setEditWatchedOn(null);
    setFormError("");
  };

  const handleSaveEdit = async () => {
    // Change 7: validate rating instead of auto-clamping
    const numericRating = Number(editRating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      setFormError("Rating must be a whole number between 1 and 5.");
      return;
    }

    // Change 5: validate date before submitting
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

    setFormError("");

    try {
      const response = await fetch(`${apiBaseUrl}/watched/${editingId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          rating: numericRating,
          reviewText: editReviewText,
          watchedOn: toIsoDate(editWatchedOn)  // Change 5
        })
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to update watched movie");
      }

      setEditingId("");
      fetchWatchedItems();
    } catch (err) {
      setFormError(err.message);  // Change 1
    }
  };

  return (
    <Stack mt="md">
      <Title order={2}>Watched Movies</Title>

      <form onSubmit={handleSearchSubmit}>
        <Group align="end">
          <TextInput
            label="Search by title"
            placeholder="Search watched movies..."
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            style={{ flex: 1 }}
          />
          <Select
            label="Sort by"
            value={sortBy}
            onChange={(value) => setSortBy(value || "createdAt")}
            data={[
              { value: "createdAt", label: "Date Added" },
              { value: "watchedOn", label: "Watched Date" },
              { value: "rating", label: "Rating" }
            ]}
          />
          <Select
            label="Order"
            value={order}
            onChange={(value) => setOrder(value || "desc")}
            data={[
              { value: "asc", label: "Ascending" },
              { value: "desc", label: "Descending" }
            ]}
          />
          <Button type="submit">Apply</Button>
        </Group>
      </form>

      {loading && (
        <Center>
          <Loader />
        </Center>
      )}

      {error && (
        <Alert color="red" title="Error">
          {error}
        </Alert>
      )}

      {!loading && !error && items.length === 0 && (
        <Alert color="blue" title="No watched movies yet">
          You have not added any watched movies yet.
        </Alert>
      )}

      {!loading &&
        !error &&
        items.map((item) => (
          <Card key={item._id} withBorder shadow="sm" radius="md" padding="lg">
            <Group align="flex-start" wrap="nowrap">
              <Link to={`/movies/${item.movie?._id}`} style={{ display: "inline-block" }}>
                <Image
                  src={item.movie?.posterURL || "https://placehold.co/120x180?text=No+Poster"}
                  alt={
                    item.movie?.posterURL
                      ? `${item.movie?.title} poster`
                      : `No poster available for ${item.movie?.title || "movie"}`
                  }
                  w={120}
                  radius="md"
                />
              </Link>

              <Stack gap="xs" style={{ flex: 1 }}>
                <Title order={4} component={Link} to={`/movies/${item.movie?._id}`}>
                  {item.movie?.title || "Unknown title"}
                </Title>

                {/* Change 4: bold labels stand out visually */}
                <Text size="sm">
                  <Text component="span" fw={700}>Year:</Text> {item.movie?.year || "Unknown"}
                </Text>
                <Text size="sm">
                  <Text component="span" fw={700}>Your Rating:</Text> {item.rating}/5
                </Text>
                <Text size="sm">
                  <Text component="span" fw={700}>Watched On:</Text>{" "}
                  {item.watchedOn ? new Date(item.watchedOn).toLocaleDateString() : "Unknown"}
                </Text>
                <Text size="sm">
                  <Text component="span" fw={700}>Review:</Text>{" "}
                  {item.reviewText?.trim() ? item.reviewText : "No review added"}
                </Text>

                {editingId === item._id && (
                  <Card withBorder radius="md" p="sm" mt="xs">
                    <Stack>
                      {/* Change 1: fixed on-screen error */}
                      {formError && (
                        <Alert color="red" title="Error">
                          {formError}
                        </Alert>
                      )}

                      {/* Change 7: unclamped NumberInput; validates on save */}
                      <NumberInput
                        label="Your Rating (1–5)"
                        value={editRating}
                        onChange={setEditRating}
                        clampBehavior="none"
                        placeholder="Enter a number from 1 to 5"
                      />
                      <DateInput
                        label="Watched Date"
                        value={editWatchedOn}
                        onChange={setEditWatchedOn}
                      />
                      <Textarea
                        label="Your Review"
                        value={editReviewText}
                        onChange={(event) => setEditReviewText(event.currentTarget.value)}
                        minRows={3}
                      />
                      <Group>
                        <Button onClick={handleSaveEdit}>Save</Button>
                        <Button variant="subtle" onClick={cancelEditing}>Cancel</Button>
                      </Group>
                    </Stack>
                  </Card>
                )}

                <Group mt="sm">
                  <Button variant="light" onClick={() => startEditing(item)}>
                    Edit Review/Rating
                  </Button>
                  <Button
                    color="red"
                    variant="light"
                    onClick={() => handleDelete(item._id)}
                  >
                    Remove
                  </Button>
                </Group>
              </Stack>
            </Group>
          </Card>
        ))}

      {!loading && !error && items.length > 0 && (
        <Group justify="center" mt="md">
          <Pagination value={page} onChange={setPage} total={totalPages} />
        </Group>
      )}
    </Stack>
  );
}
