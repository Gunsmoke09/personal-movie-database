const mongoose = require("mongoose");
const asyncHandler = require("express-async-handler");
const { body, query, validationResult } = require("express-validator");

const UserMovie = require("../models/UserMovie");
const Movie = require("../models/Movie");

const userMovieCreateValidator = () => {
  return [
    body("movie")
      .notEmpty()
      .withMessage("Movie is required")
      .custom((value) => mongoose.Types.ObjectId.isValid(value))
      .withMessage("Movie must be a valid MongoDB ObjectId")
  ];
};

const userMovieUpdateValidator = () => {
  return [
    body().custom((value) => {
      if (!value || Object.keys(value).length === 0) {
        throw new Error("No update data provided");
      }

      throw new Error("My movie items do not have editable fields");
    })
  ];
};

exports.getAllUserMovies = [
  query("search").optional().trim(),
  query("sortBy").optional().trim(),
  query("order").optional().isIn(["asc", "desc"]).withMessage("Order must be asc or desc"),
  // Change 6: support filtering by a single movieId
  query("movieId")
    .optional()
    .custom((value) => mongoose.Types.ObjectId.isValid(value))
    .withMessage("movieId must be a valid MongoDB ObjectId"),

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

    const allowedSortFields = ["createdAt", "addedAt"];
    const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";

    const filter = {
      user: req.user.id
    };

    // Change 6: filter by a specific movie if movieId is provided
    if (req.query.movieId) {
      filter.movie = req.query.movieId;
    }

    if (search) {
      const matchingMovies = await Movie.find({
        title: { $regex: search, $options: "i" }
      }).select("_id");

      const matchingMovieIds = matchingMovies.map((movie) => movie._id);
      filter.movie = { $in: matchingMovieIds };
    }

    const total = await UserMovie.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    let items = await UserMovie.find(filter)
      .populate("movie")
      .populate("user", "username")
      .sort({ [finalSortBy]: order })
      .skip(skip)
      .limit(limit);

    if (sortBy === "title" || sortBy === "year" || sortBy === "imdbRating") {
      items = items.sort((a, b) => {
        if (sortBy === "title") {
          const titleA = a.movie?.title?.toLowerCase() || "";
          const titleB = b.movie?.title?.toLowerCase() || "";
          return order === 1
            ? titleA.localeCompare(titleB)
            : titleB.localeCompare(titleA);
        }

        if (sortBy === "year") {
          const yearA = a.movie?.year || 0;
          const yearB = b.movie?.year || 0;
          return order === 1 ? yearA - yearB : yearB - yearA;
        }

        const ratingA = a.movie?.imdbRating ?? -1;
        const ratingB = b.movie?.imdbRating ?? -1;
        return order === 1 ? ratingA - ratingB : ratingB - ratingA;
      });
    }

    const queryParts = [];
    if (search) queryParts.push(`search=${encodeURIComponent(search)}`);
    if (req.query.sortBy) queryParts.push(`sortBy=${encodeURIComponent(req.query.sortBy)}`);
    if (req.query.order) queryParts.push(`order=${encodeURIComponent(req.query.order)}`);
    queryParts.push(`limit=${limit}`);

    const queryString = queryParts.join("&");
    const links = [];

    if (page > 1) {
      links.push(`</usermovies?page=${page - 1}&${queryString}>; rel="prev"`);
    }

    if (page < totalPages) {
      links.push(`</usermovies?page=${page + 1}&${queryString}>; rel="next"`);
    }

    if (links.length > 0) {
      res.set("Link", links.join(", "));
    }

    res.status(200).json({
      page,
      limit,
      total,
      totalPages,
      results: items
    });
  })
];

exports.getUserMovieById = asyncHandler(async (req, res) => {
  const item = await UserMovie.findOne({
    _id: req.params.id,
    user: req.user.id
  })
    .populate("movie")
    .populate("user", "username");

  if (!item) {
    return res.status(404).json({
      error: "My movie item not found"
    });
  }

  res.status(200).json(item);
});

exports.createUserMovie = [
  userMovieCreateValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const existingItem = await UserMovie.findOne({
      user: req.user.id,
      movie: req.body.movie
    });

    if (existingItem) {
      return res.status(409).json({
        error: "Movie already exists in your collection"
      });
    }

    const item = new UserMovie({
      user: req.user.id,
      movie: req.body.movie
    });

    const savedItem = await item.save();
    res.status(201).json(savedItem);
  })
];

exports.updateUserMovie = [
  userMovieUpdateValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const updatedItem = await UserMovie.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedItem) {
      return res.status(404).json({
        error: "My movie item not found"
      });
    }

    res.status(200).json(updatedItem);
  })
];

exports.deleteUserMovie = asyncHandler(async (req, res) => {
  const deletedItem = await UserMovie.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id
  });

  if (!deletedItem) {
    return res.status(404).json({
      error: "My movie item not found"
    });
  }

  res.status(200).json({
    message: "Movie removed from your collection"
  });
});
