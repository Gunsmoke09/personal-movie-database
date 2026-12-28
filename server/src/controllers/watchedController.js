const mongoose = require("mongoose");
const asyncHandler = require("express-async-handler");
const { body, query, validationResult } = require("express-validator");

const WatchedItem = require("../models/WatchedItem");
const Movie = require("../models/Movie");

const watchedCreateValidator = () => {
  return [
    body("movie")
      .notEmpty()
      .withMessage("Movie is required")
      .custom((value) => mongoose.Types.ObjectId.isValid(value))
      .withMessage("Movie must be a valid MongoDB ObjectId"),

    body("rating")
      .notEmpty()
      .withMessage("Rating is required")
      .isInt({ min: 1, max: 5 })
      .withMessage("Rating must be an integer between 1 and 5"),

    body("reviewText")
      .optional()
      .isLength({ max: 1000 })
      .withMessage("Review text cannot exceed 1000 characters"),

    body("watchedOn")
      .optional()
      .custom((value) => !isNaN(Date.parse(value)))
      .withMessage("Watched date must be a valid date")
  ];
};

const watchedUpdateValidator = () => {
  return [
    body().custom((value) => {
      if (!value || Object.keys(value).length === 0) {
        throw new Error("No update data provided");
      }
      return true;
    }),

    body("rating")
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage("Rating must be an integer between 1 and 5"),

    body("reviewText")
      .optional()
      .isLength({ max: 1000 })
      .withMessage("Review text cannot exceed 1000 characters"),

    body("watchedOn")
      .optional()
      .custom((value) => !isNaN(Date.parse(value)))
      .withMessage("Watched date must be a valid date")
  ];
};

exports.getAllWatchedItems = [
  query("search").optional().trim(),
  query("sortBy").optional().trim(),
  query("order").optional().isIn(["asc", "desc"]).withMessage("Order must be asc or desc"),
  query("movieId").optional().custom((value) => mongoose.Types.ObjectId.isValid(value)).withMessage("movieId must be a valid MongoDB ObjectId"),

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

    const allowedSortFields = ["rating", "watchedOn", "createdAt"];
    const finalSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";

    const filter = {
      user: req.user.id
    };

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

    const total = await WatchedItem.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    const items = await WatchedItem.find(filter)
      .populate("movie")
      .populate("user", "username")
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
      links.push(`</watched?page=${page - 1}&${queryString}>; rel="prev"`);
    }

    if (page < totalPages) {
      links.push(`</watched?page=${page + 1}&${queryString}>; rel="next"`);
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

exports.getWatchedItemById = asyncHandler(async (req, res) => {
  const item = await WatchedItem.findOne({
    _id: req.params.id,
    user: req.user.id
  })
    .populate("movie")
    .populate("user", "username");

  if (!item) {
    return res.status(404).json({
      error: "Watched item not found"
    });
  }

  res.status(200).json(item);
});

exports.createWatchedItem = [
  watchedCreateValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const item = new WatchedItem({
      user: req.user.id,
      movie: req.body.movie,
      rating: req.body.rating,
      reviewText: req.body.reviewText || "",
      watchedOn: req.body.watchedOn || new Date()
    });

    const savedItem = await item.save();
    res.status(201).json(savedItem);
  })
];

exports.updateWatchedItem = [
  watchedUpdateValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const updatedItem = await WatchedItem.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      {
        rating: req.body.rating,
        reviewText: req.body.reviewText,
        watchedOn: req.body.watchedOn
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedItem) {
      return res.status(404).json({
        error: "Watched item not found"
      });
    }

    res.status(200).json(updatedItem);
  })
];

exports.deleteWatchedItem = asyncHandler(async (req, res) => {
  const deletedItem = await WatchedItem.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id
  });

  if (!deletedItem) {
    return res.status(404).json({
      error: "Watched item not found"
    });
  }

  res.status(200).json({
    message: "Watched item deleted successfully"
  });
});