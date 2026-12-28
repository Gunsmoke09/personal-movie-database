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
  Pagination
} from "@mantine/core";

export default function MyMovies() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalPages, setTotalPages] = useState(1);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  const token = localStorage.getItem("jwt");
  const navigate = useNavigate();

  const fetchMyMovies = async () => {
    if (!token) {
      setError("Please login to view your movies.");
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

      const response = await fetch(`${apiBaseUrl}/usermovies?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to fetch your movies");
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
    fetchMyMovies();
  }, [page, sortBy, order]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    fetchMyMovies();
  };

  const handleRemoveMovie = async (userMovieId) => {
    if (!token) return;

    try {
      const response = await fetch(`${apiBaseUrl}/usermovies/${userMovieId}`, {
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

      fetchMyMovies();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Stack mt="md">
      <Title order={2}>My Movies</Title>
      <Text c="dimmed">
        These are the movies you have added to My Movies.
      </Text>

      <form onSubmit={handleSearchSubmit}>
        <Group align="end">
          <TextInput
            label="Search by title"
            placeholder="Search your movies..."
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            style={{ flex: 1 }}
          />

          <Select
            label="Sort by"
            value={sortBy}
            onChange={(value) => setSortBy(value || "createdAt")}
            data={[
              { value: "title", label: "Title" },
              { value: "year", label: "Year" },
              { value: "imdbRating", label: "IMDb Rating" },
              { value: "createdAt", label: "Date Added" }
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
        <Alert color="blue" title="No movies in My Movies">
          You have not added any movies to My Movies yet.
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
                <Link
                  to={`/movies/${movie?._id}`}
                  style={{ display: "inline-block" }}
                >
                  <Image
                    src={
                      hasPoster
                        ? movie.posterURL
                        : "https://placehold.co/120x180?text=No+Poster"
                    }
                    alt={
                      hasPoster
                        ? `${movie?.title} poster`
                        : `No poster available for ${movie?.title || "movie"}`
                    }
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
                    Added to My Movies:{" "}
                    {item.addedAt ? new Date(item.addedAt).toLocaleDateString() : "Unknown"}
                  </Text>

                  {!hasPoster && (
                    <Text size="xs" c="dimmed">
                      No poster available
                    </Text>
                  )}

                  <Group mt="sm">
                    <Button
                      variant="subtle"
                      onClick={() => navigate(`/movies/${movie?._id}`)}
                    >
                      Open
                    </Button>

                    <Button
                      color="red"
                      variant="light"
                      onClick={() => handleRemoveMovie(item._id)}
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
    </Stack>
  );
}