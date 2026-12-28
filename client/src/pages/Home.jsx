import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Title,
  Stack,
  Card,
  Text,
  SimpleGrid,
  Loader,
  Center,
  Alert,
  TextInput,
  Select,
  Button,
  Group,
  Image,
  Pagination,
  Divider
} from "@mantine/core";
import { notifications } from "@mantine/notifications";

const hasRealPoster = (poster) => poster && poster !== "N/A";

function BrowseSection() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [collectionMessage, setCollectionMessage] = useState("");
  const [collectionError, setCollectionError] = useState("");

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  const token = localStorage.getItem("jwt");

  const fetchMovies = async (targetPage = page) => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "9",
        sortBy,
        order
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const moviesResponse = await fetch(`${apiBaseUrl}/movies?${params.toString()}`);
      const moviesData = await moviesResponse.json();

      if (!moviesResponse.ok) {
        const firstError = moviesData.errors?.[0]?.msg;
        throw new Error(firstError || moviesData.error || "Failed to fetch movies");
      }

      let addedMovieIds = new Set();

      if (token) {
        const userMoviesResponse = await fetch(`${apiBaseUrl}/usermovies?limit=20&page=1`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const userMoviesData = await userMoviesResponse.json();

        if (userMoviesResponse.ok) {
          addedMovieIds = new Set(
            (userMoviesData.results || [])
              .map((item) => item.movie?._id)
              .filter(Boolean)
          );
        }
      }

      setMovies(
        (moviesData.results || []).map((movie) => ({
          ...movie,
          addedToMyMovies: addedMovieIds.has(movie._id)
        }))
      );

      setTotalPages(moviesData.totalPages || 1);
    } catch (err) {
      setError(err.message);
      setMovies([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovies(page);
  }, [page, sortBy, order]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    setPage(1);
    fetchMovies(1);
  };

  const handleAddToCollection = async (movieId) => {
    if (!token) {
      notifications.show({
        color: "red",
        title: "Login required",
        message: "Please login to add movies to My Movies"
      });
      return;
    }

    setCollectionMessage("");
    setCollectionError("");

    try {
      const response = await fetch(`${apiBaseUrl}/usermovies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ movie: movieId })
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to add to My Movies");
      }

      setCollectionMessage("Movie added to My Movies.");

      setMovies((prevMovies) =>
        prevMovies.map((movie) =>
          movie._id === movieId
            ? { ...movie, addedToMyMovies: true }
            : movie
        )
      );
    } catch (err) {
      if (err.message.toLowerCase().includes("already")) {
        setCollectionError("This movie is already in My Movies.");

        setMovies((prevMovies) =>
          prevMovies.map((movie) =>
            movie._id === movieId
              ? { ...movie, addedToMyMovies: true }
              : movie
          )
        );
      } else {
        setCollectionError(err.message);
      }
    }
  };

  return (
    <Stack>
      <Title order={2}>Browse Our Database</Title>
      <Text c="dimmed">
        Search and explore movies already available in personal-MDB. Add movies you like to My Movies.
      </Text>

      <form onSubmit={handleSearchSubmit}>
        <Group align="end">
          <TextInput
            label="Search by title"
            placeholder="Search movies..."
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

      {error && !loading && (
        <Alert color="red" title="Error">
          {error}
        </Alert>
      )}

      {collectionMessage && !loading && (
        <Alert color="blue" title="Added">
          {collectionMessage}
        </Alert>
      )}

      {collectionError && !loading && (
        <Alert color="red" title="Notice">
          {collectionError}
        </Alert>
      )}

      {!loading && !error && movies.length === 0 && (
        <Alert color="blue" title="No movies yet">
          The database is empty. Import movies using the external search below.
        </Alert>
      )}

      {!loading && !error && movies.length > 0 && (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
          {movies.map((movie) => {
            const hasPoster = movie.posterURL && movie.posterURL.trim() !== "";

            return (
              <Card key={movie._id} withBorder shadow="sm" radius="md" padding="md">
                <Stack gap="sm">
                  <Link to={`/movies/${movie._id}`}>
                    <Image
                      src={hasPoster ? movie.posterURL : "https://placehold.co/300x450?text=No+Poster"}
                      alt={movie.title}
                      radius="md"
                      h={280}
                      fit="cover"
                    />
                  </Link>

                  <Text
                    fw={600}
                    component={Link}
                    to={`/movies/${movie._id}`}
                    style={{ textDecoration: "none", color: "inherit" }}
                  >
                    {movie.title}
                  </Text>

                  <Text size="sm" c="dimmed">
                    {movie.year}
                    {movie.imdbRating != null ? ` · ★ ${movie.imdbRating}` : ""}
                  </Text>

                  <Button
                    variant={movie.addedToMyMovies ? "light" : "filled"}
                    onClick={() => handleAddToCollection(movie._id)}
                    disabled={movie.addedToMyMovies}
                  >
                    {movie.addedToMyMovies ? "Added to My Movies" : "Add to My Movies"}
                  </Button>
                </Stack>
              </Card>
            );
          })}
        </SimpleGrid>
      )}

      {!loading && !error && movies.length > 0 && (
        <Group justify="center" mt="md">
          <Pagination value={page} onChange={setPage} total={totalPages} />
        </Group>
      )}
    </Stack>
  );
}

function ExternalSearchSection() {
  const [searchTitle, setSearchTitle] = useState("");
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);

  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
  const token = localStorage.getItem("jwt");
  const navigate = useNavigate();

  const totalPages = Math.max(1, Math.ceil(totalResults / 10));

  const sortedMovies = useMemo(
    () =>
      [...movies].sort((a, b) => {
        const titleCompare = (a.Title || "").localeCompare(b.Title || "");
        if (titleCompare !== 0) return titleCompare;
        const aHas = hasRealPoster(a.Poster);
        const bHas = hasRealPoster(b.Poster);
        if (aHas === bHas) return 0;
        return aHas ? -1 : 1;
      }),
    [movies]
  );

  const fetchExternalMovies = async (targetPage = 1) => {
    if (!searchTitle.trim()) {
      setMovies([]);
      setTotalResults(0);
      setError("Please enter a movie title to search.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        title: searchTitle.trim(),
        page: String(targetPage)
      });

      const response = await fetch(`${apiBaseUrl}/movies/search/external?${params.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to search external movies");
      }

      setMovies(data.results || []);
      setTotalResults(Number(data.totalResults || 0));
      setPage(targetPage);
    } catch (err) {
      setError(err.message);
      setMovies([]);
      setTotalResults(0);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = async (event) => {
    event.preventDefault();
    fetchExternalMovies(1);
  };

  const handleImportMovie = async (imdbID) => {
    if (!token) {
      notifications.show({
        color: "red",
        title: "Login required",
        message: "Please login to import a movie"
      });
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(`${apiBaseUrl}/movies/import`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ imdbID })
      });

      const data = await response.json();

      if (!response.ok) {
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Failed to import movie");
      }

      notifications.show({
        title: "Import complete",
        message: data.message || "Movie imported successfully"
      });

      setMovies((prev) =>
        prev.map((movie) =>
          movie.imdbID === imdbID
            ? { ...movie, imported: true, importedMovieId: data.movie?._id || movie.importedMovieId }
            : movie
        )
      );
    } catch (err) {
      notifications.show({
        color: "red",
        title: "Import failed",
        message: err.message
      });
    }
  };

  return (
    <Stack mt="xl">
      <Title order={2}>Search External Movies (OMDb)</Title>
      <Text c="dimmed">
        Search OMDb and import movies into your app database.
      </Text>

      <form onSubmit={handleSearchSubmit}>
        <Group align="end">
          <TextInput
            label="Movie title"
            placeholder="e.g. Interstellar"
            value={searchTitle}
            onChange={(event) => setSearchTitle(event.currentTarget.value)}
            style={{ flex: 1 }}
          />

          <Button type="submit" loading={loading}>
            Search OMDb
          </Button>
        </Group>
      </form>

      {error && !loading && (
        <Alert color="red" title="Error">
          {error}
        </Alert>
      )}

      {loading && (
        <Center>
          <Loader />
        </Center>
      )}

      {!loading && !error && movies.length > 0 && (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }}>
            {sortedMovies.map((movie) => {
              const imported = Boolean(movie.imported);
              const canOpenImported = imported && movie.importedMovieId;

              return (
                <Card key={`${movie.imdbID}-${movie.Title}`} withBorder shadow="sm" radius="md" padding="md">
                  <Stack gap="sm">
                    {canOpenImported ? (
                      <Link to={`/movies/${movie.importedMovieId}`}>
                        <Image
                          src={hasRealPoster(movie.Poster) ? movie.Poster : "https://placehold.co/300x450?text=No+Poster"}
                          alt={movie.Title}
                          radius="md"
                          h={280}
                          fit="cover"
                        />
                      </Link>
                    ) : (
                      <Image
                        src={hasRealPoster(movie.Poster) ? movie.Poster : "https://placehold.co/300x450?text=No+Poster"}
                        alt={movie.Title}
                        radius="md"
                        h={280}
                        fit="cover"
                      />
                    )}

                    {canOpenImported ? (
                      <Text
                        fw={600}
                        component={Link}
                        to={`/movies/${movie.importedMovieId}`}
                        style={{ textDecoration: "none", color: "inherit" }}
                      >
                        {movie.Title}
                      </Text>
                    ) : (
                      <Text fw={600}>{movie.Title}</Text>
                    )}

                    <Text size="sm" c="dimmed">
                      {movie.Year}
                    </Text>

                    <Button
                      onClick={() => handleImportMovie(movie.imdbID)}
                      disabled={imported}
                      variant={imported ? "light" : "filled"}
                    >
                      {imported ? "Imported" : "Import"}
                    </Button>
                  </Stack>
                </Card>
              );
            })}
          </SimpleGrid>

          <Group justify="center" mt="md">
            <Pagination value={page} onChange={fetchExternalMovies} total={totalPages} />
          </Group>
        </>
      )}
    </Stack>
  );
}

export default function Home() {
  return (
    <Stack mt="md">
      <BrowseSection />
      <Divider my="xl" />
      <ExternalSearchSection />
    </Stack>
  );
}