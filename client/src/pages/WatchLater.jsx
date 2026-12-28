import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Title,
  Stack,
  Card,
  Text,
  Loader,
  Center,
  Alert,
  TextInput,
  Select,
  Button,
  Group,
  Image,
  Pagination,
  Modal,
  Textarea
} from "@mantine/core";

export default function WatchLater() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const [editOpen, setEditOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editNotes, setEditNotes] = useState("");

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  const token = localStorage.getItem("jwt");
  const navigate = useNavigate();

  const fetchWatchLater = async () => {
    if (!token) {
      setError("Please login to view your Watch Later list.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: "9",
        sortBy,
        order
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const response = await fetch(`${apiBaseUrl}/watchlater?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to fetch Watch Later");
      }

      setItems(data.results || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
      setItems([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWatchLater();
  }, [page, sortBy, order]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    fetchWatchLater();
  };

  const handleRemoveItem = async (watchLaterId) => {
    if (!token) return;

    try {
      setError("");
      setFormMessage("");

      const response = await fetch(`${apiBaseUrl}/watchlater/${watchLaterId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to remove movie");
      }

      setFormMessage("Movie removed from Watch Later.");
      fetchWatchLater();
    } catch (err) {
      setError(err.message);
    }
  };

  const openEditModal = (item) => {
    setError("");
    setFormMessage("");
    setEditingItem(item);
    setEditNotes(item.notes || "");
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingItem || !token) return;

    try {
      setError("");
      setFormMessage("");

      const response = await fetch(`${apiBaseUrl}/watchlater/${editingItem._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          notes: editNotes
        })
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to update Watch Later item");
      }

      setEditOpen(false);
      setEditingItem(null);
      setFormMessage("Watch Later item updated.");
      fetchWatchLater();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Stack mt="md">
      <Title order={2}>Watch Later</Title>
      <Text c="dimmed">
        These are the movies you want to watch later.
      </Text>

      <form onSubmit={handleSearchSubmit}>
        <Group align="end">
          <TextInput
            label="Search by title"
            placeholder="Search your Watch Later list..."
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            style={{ flex: 1 }}
          />

          <Select
            label="Sort by"
            value={sortBy}
            onChange={(value) => setSortBy(value || "createdAt")}
            data={[{ value: "createdAt", label: "Date Added" }]}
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

      {formMessage && !error && (
        <Alert color="blue" title="Updated">
          {formMessage}
        </Alert>
      )}

      {!loading && !error && items.length === 0 && (
        <Alert color="blue" title="No movies in Watch Later">
          You have not added any movies to Watch Later yet.
        </Alert>
      )}

      {!loading &&
        !error &&
        items.map((item) => {
          const movie = item.movie;
          const hasPoster = movie?.posterURL && movie.posterURL.trim() !== "";

          return (
            <Card key={item._id} withBorder shadow="sm" radius="md" padding="lg">
              <Group align="flex-start" wrap="nowrap">
                <Link to={`/movies/${movie?._id}`} style={{ display: "inline-block" }}>
                  <Image
                    src={
                      hasPoster
                        ? movie.posterURL
                        : "https://placehold.co/120x180?text=No+Poster"
                    }
                    alt={movie?.title || "Movie"}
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

                  <Text size="sm">
                    <Text component="span" fw={700}>Notes:</Text>{" "}
                    {item.notes?.trim() ? item.notes : "No notes added"}
                  </Text>

                  <Text size="sm">
                    <Text component="span" fw={700}>Added:</Text>{" "}
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "Unknown"}
                  </Text>

                  <Group mt="sm">
                    <Button variant="light" onClick={() => openEditModal(item)}>
                      Edit Watch Later
                    </Button>

                    <Button
                      color="red"
                      variant="light"
                      onClick={() => handleRemoveItem(item._id)}
                    >
                      Remove
                    </Button>
                  </Group>
                </Stack>
              </Group>
            </Card>
          );
        })}

      {!loading && !error && items.length > 0 && (
        <Group justify="center" mt="md">
          <Pagination value={page} onChange={setPage} total={totalPages} />
        </Group>
      )}

      <Modal
        opened={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Watch Later"
        centered
      >
        <Stack>
          <Textarea
            label="Notes"
            placeholder="Add a note..."
            value={editNotes}
            onChange={(event) => setEditNotes(event.currentTarget.value)}
            autosize
            minRows={3}
          />

          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>Save</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}