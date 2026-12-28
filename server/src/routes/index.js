const express = require("express");

const authRoutes = require("./authRoutes");
const movieRoutes = require("./movieRoutes");
const watchLaterRoutes = require("./watchLaterRoutes");
const watchedRoutes = require("./watchedRoutes");
const userMovieRoutes = require("./userMovieRoutes");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/movies", movieRoutes);
router.use("/watchlater", watchLaterRoutes);
router.use("/watched", watchedRoutes);
router.use("/usermovies", userMovieRoutes);

module.exports = router;
