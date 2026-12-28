const asyncHandler = require("express-async-handler");
const { body, query, validationResult } = require("express-validator");
const OMDB_BASE_URL = process.env.OMDB_BASE_URL || "https://www.omdbapi.com/";
const OMDB_API_KEY = process.env.OMDB_API_KEY;

async function searchOmdbByTitle(title, page = 1) {
  if (!OMDB_API_KEY) {
    const error = new Error("OMDB_API_KEY is not configured");
    error.statusCode = 500;
    throw error;
  }

  const url = new URL(OMDB_BASE_URL);
  url.searchParams.set("apikey", OMDB_API_KEY);
  url.searchParams.set("s", title);
  url.searchParams.set("type", "movie");
  url.searchParams.set("page", String(page));

  const response = await fetch(url);

  if (!response.ok) {
    const error = new Error("Failed to reach OMDb");
    error.statusCode = 502;
    throw error;
  }

  const data = await response.json();

  if (data.Response === "False") {
    return {
      results: [],
      totalResults: 0,
      error: data.Error || "No results found"
    };
  }

  return {
    results: data.Search || [],
    totalResults: Number(data.totalResults || 0),
    error: null
  };
}

async function getOmdbMovieById(imdbID) {
  if (!OMDB_API_KEY) {
    const error = new Error("OMDB_API_KEY is not configured");
    error.statusCode = 500;
    throw error;
  }

  const url = new URL(OMDB_BASE_URL);
  url.searchParams.set("apikey", OMDB_API_KEY);
  url.searchParams.set("i", imdbID);
  url.searchParams.set("plot", "full");

  const response = await fetch(url);

  if (!response.ok) {
    const error = new Error("Failed to reach OMDb");
    error.statusCode = 502;
    throw error;
  }

  const data = await response.json();

  if (data.Response === "False") {
    const error = new Error(data.Error || "Movie not found in OMDb");
    error.statusCode = 404;
    throw error;
  }

  return data;
}

function mapOmdbMovieToMongo(omdbMovie) {
  return {
    externalID: omdbMovie.imdbID,
    title: omdbMovie.Title,
    year: Number.parseInt(omdbMovie.Year, 10) || 0,
    rated: omdbMovie.Rated || "",
    released: omdbMovie.Released || "",
    runtime: omdbMovie.Runtime || "",
    genre: omdbMovie.Genre ? omdbMovie.Genre.split(",").map((g) => g.trim()) : [],
    director: omdbMovie.Director || "",
    writer: omdbMovie.Writer || "",
    actors: omdbMovie.Actors ? omdbMovie.Actors.split(",").map((a) => a.trim()) : [],
    plot: omdbMovie.Plot || "",
    language: omdbMovie.Language ? omdbMovie.Language.split(",").map((l) => l.trim()) : [],
    country: omdbMovie.Country || "",
    awards: omdbMovie.Awards || "",
    posterURL: omdbMovie.Poster && omdbMovie.Poster !== "N/A" ? omdbMovie.Poster : "",
    imdbRating:
      omdbMovie.imdbRating && omdbMovie.imdbRating !== "N/A"
        ? Number.parseFloat(omdbMovie.imdbRating)
        : null,
    imdbVotes: omdbMovie.imdbVotes && omdbMovie.imdbVotes !== "N/A" ? omdbMovie.imdbVotes : ""
  };
}

const Movie = require("../models/Movie");
const UserMovie = require("../models/UserMovie");

const movieCreateValidator = () => {
  return [
    body("title")
      .trim()
      .notEmpty()
      .withMessage("Title is required")
      .isString()
      .withMessage("Title must be a string"),

    body("year")
      .notEmpty()
      .withMessage("Year is required")
      .isInt({ min: 1888 })
      .withMessage("Year must be a valid number"),

    body("imdbRating")
      .optional({ nullable: true, checkFalsy: true })
      .isFloat({ min: 0, max: 10 })
      .withMessage("IMDb rating must be between 0 and 10"),

    body("posterURL")
      .optional({ nullable: true, checkFalsy: true })
      .isURL()
      .withMessage("Poster URL must be a valid URL")
  ];
};

const movieUpdateValidator = () => {
  return [
    body().custom((value) => {
      if (!value || Object.keys(value).length === 0) {
        throw new Error("No update data provided");
      }
      return true;
    }),

    body("title")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Title cannot be empty")
      .isString()
      .withMessage("Title must be a string"),

    body("year")
      .optional()
      .isInt({ min: 1888 })
      .withMessage("Year must be a valid number"),

    body("imdbRating")
      .optional({ nullable: true, checkFalsy: true })
      .isFloat({ min: 0, max: 10 })
      .withMessage("IMDb rating must be between 0 and 10"),

    body("posterURL")
      .optional({ nullable: true, checkFalsy: true })
      .isURL()
      .withMessage("Poster URL must be a valid URL")
  ];
};

exports.getAllMovies = [
  query("search").optional().trim(),
  query("sortBy").optional().trim(),
  query("order").optional().isIn(["asc", "desc"]).withMessage("Order must be asc or desc"),

  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const page = req.paginate?.page || 1;
    const limit = req.paginate?.limit || 10;
    const skip = (page - 1) * limit;

    const search = req.query.search || "";
    const sortBy = req.query.sortBy || "createdAt";
    const order = req.query.order === "asc" ? 1 : -1;

    const allowedSortFields = ["title", "year", "imdbRating", "createdAt"];
    const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";

    const filter = search
      ? { title: { $regex: search, $options: "i" } }
      : {};

    const total = await Movie.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    const movies = await Movie.find(filter)
      .sort({ [finalSortBy]: order })
      .skip(skip)
      .limit(limit);

    const queryParts = [];
    if (search) queryParts.push(`search=${encodeURIComponent(search)}`);
    if (req.query.sortBy) queryParts.push(`sortBy=${encodeURIComponent(req.query.sortBy)}`);
    if (req.query.order) queryParts.push(`order=${encodeURIComponent(req.query.order)}`);
    queryParts.push(`limit=${limit}`);

    const queryString = queryParts.join("&");
    const links = [];

    if (page > 1) {
      links.push(`</movies?page=${page - 1}&${queryString}>; rel="prev"`);
    }

    if (page < totalPages) {
      links.push(`</movies?page=${page + 1}&${queryString}>; rel="next"`);
    }

    if (links.length > 0) {
      res.set("Link", links.join(", "));
    }

    res.status(200).json({
      page,
      limit,
      total,
      totalPages,
      results: movies
    });
  })
];

exports.getMovieById = asyncHandler(async (req, res) => {
  const movie = await Movie.findById(req.params.id);

  if (!movie) {
    return res.status(404).json({
      error: "Movie not found"
    });
  }

  res.status(200).json(movie);
});

exports.createMovie = [
  movieCreateValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const movie = new Movie(req.body);
    const savedMovie = await movie.save();

    res.status(201).json(savedMovie);
  })
];

exports.updateMovie = [
  movieUpdateValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const updatedMovie = await Movie.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedMovie) {
      return res.status(404).json({
        error: "Movie not found"
      });
    }

    res.status(200).json(updatedMovie);
  })
];

exports.deleteMovie = asyncHandler(async (req, res) => {
  const deletedMovie = await Movie.findByIdAndDelete(req.params.id);

  if (!deletedMovie) {
    return res.status(404).json({
      error: "Movie not found"
    });
  }

  res.status(200).json({
    message: "Movie deleted successfully"
  });
});

exports.searchExternalMovies = [
  query("title")
    .trim()
    .notEmpty()
    .withMessage("title query parameter is required"),

  query("page")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("page must be between 1 and 100"),

  asyncHandler(async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const title = req.query.title;
    const page = Number.parseInt(req.query.page || "1", 10);

    const { results, totalResults, error } =
      await searchOmdbByTitle(title, page);

    const imdbIDs = results.map((movie) => movie.imdbID).filter(Boolean);
    const existingMovies = await Movie.find({ externalID: { $in: imdbIDs } }).select("externalID _id");
    const existingMoviesByExternalId = new Map(
      existingMovies.map((movie) => [movie.externalID, String(movie._id)])
    );

    const sortedResults = [...results]
      .sort((a, b) => {
        const titleCompare = a.Title.localeCompare(b.Title);
        if (titleCompare !== 0) {
          return titleCompare;
        }

        const aHasPoster = a.Poster && a.Poster !== "N/A";
        const bHasPoster = b.Poster && b.Poster !== "N/A";

        if (aHasPoster === bHasPoster) {
          return 0;
        }

        return aHasPoster ? -1 : 1;
      })
      .map((movie) => ({
        ...movie,
        imported: existingMoviesByExternalId.has(movie.imdbID),
        importedMovieId: existingMoviesByExternalId.get(movie.imdbID) || null
      }));

    return res.status(200).json({
      page,
      totalResults,
      results: sortedResults,
      error
    });
  })
];

exports.importMovieFromOmdb = [
  body("imdbID")
    .trim()
    .notEmpty()
    .withMessage("imdbID is required")
    .matches(/^tt\d{7,8}$/)
    .withMessage("imdbID must look like tt1234567 or tt12345678"),

  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { imdbID } = req.body;

    let movie = await Movie.findOne({ externalID: imdbID });

    if (!movie) {
      const omdbMovie = await getOmdbMovieById(imdbID);
      const mappedMovie = mapOmdbMovieToMongo(omdbMovie);
      movie = await Movie.create(mappedMovie);
    }

    const existingUserMovie = await UserMovie.findOne({
      user: req.user.id,
      movie: movie._id
    });

    if (!existingUserMovie) {
      await UserMovie.create({
        user: req.user.id,
        movie: movie._id
      });
    }

    return res.status(200).json({
      message: existingUserMovie
        ? "Movie already exists in your collection"
        : "Movie imported successfully",
      movie
    });
  })
];