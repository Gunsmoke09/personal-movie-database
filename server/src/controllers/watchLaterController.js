const mongoose = require("mongoose");
const asyncHandler = require("express-async-handler");
const { body, query, validationResult } = require("express-validator");

const WatchLaterItem = require("../models/WatchLaterItem");
const Movie = require("../models/Movie");

const watchLaterCreateValidator = () => {
  return [
    body("movie")
      .notEmpty()
      .withMessage("Movie is required")
      .custom((value) => mongoose.Types.ObjectId.isValid(value))
      .withMessage("Movie must be a valid MongoDB ObjectId"),

    body("notes")
      .optional()
      .isLength({ max: 300 })
      .withMessage("Notes cannot exceed 300 characters")
  ];
};

const watchLaterUpdateValidator = () => {
  return [
    body().custom((value) => {
      if (!value || Object.keys(value).length === 0) {
        throw new Error("No update data provided");
      }
      return true;
    }),

    body("notes")
      .optional()
      .isLength({ max: 300 })
      .withMessage("Notes cannot exceed 300 characters")
  ];
};

exports.getAllWatchLaterItems = [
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

    const allowedSortFields = ["createdAt", "notes", "year"];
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

    const total = await WatchLaterItem.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    let items = await WatchLaterItem.find(filter)
      .populate("movie")
      .populate("user", "username")
      .sort({ [finalSortBy]: order })
      .skip(skip)
      .limit(limit);

    if (sortBy === "title" || sortBy === "year") {
      items = items.sort((a, b) => {
        if (sortBy === "title") {
          const titleA = a.movie?.title?.toLowerCase() || "";
          const titleB = b.movie?.title?.toLowerCase() || "";

          if (order === 1) {
            return titleA.localeCompare(titleB);
          }

          return titleB.localeCompare(titleA);
        }

        const yearA = Number(a.movie?.year) || 0;
        const yearB = Number(b.movie?.year) || 0;

        if (order === 1) {
          return yearA - yearB;
        }

        return yearB - yearA;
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
      links.push(`</watchlater?page=${page - 1}&${queryString}>; rel="prev"`);
    }

    if (page < totalPages) {
      links.push(`</watchlater?page=${page + 1}&${queryString}>; rel="next"`);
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

exports.getWatchLaterItemById = asyncHandler(async (req, res) => {
  const item = await WatchLaterItem.findOne({
    _id: req.params.id,
    user: req.user.id
  })
    .populate("movie")
    .populate("user", "username");

  if (!item) {
    return res.status(404).json({
      error: "Watch later item not found"
    });
  }

  res.status(200).json(item);
});

exports.createWatchLaterItem = [
  watchLaterCreateValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const item = new WatchLaterItem({
      user: req.user.id,
      movie: req.body.movie,
      notes: req.body.notes || ""
    });

    const savedItem = await item.save();
    res.status(201).json(savedItem);
  })
];

exports.updateWatchLaterItem = [
  watchLaterUpdateValidator(),
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const updatedItem = await WatchLaterItem.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { notes: req.body.notes },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedItem) {
      return res.status(404).json({
        error: "Watch later item not found"
      });
    }

    res.status(200).json(updatedItem);
  })
];

exports.deleteWatchLaterItem = asyncHandler(async (req, res) => {
  const deletedItem = await WatchLaterItem.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id
  });

  if (!deletedItem) {
    return res.status(404).json({
      error: "Watch later item not found"
    });
  }

  res.status(200).json({
    message: "Watch later item deleted successfully"
  });
});