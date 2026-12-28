const express = require("express");
const router = express.Router();

const movieController = require("../controllers/movieController");
const authenticateWithJwt = require("../middleware/authenticateWithJwt");
const validateMongoId = require("../middleware/validateMongoId");
const validatePaginateQueryParams = require("../middleware/validatePaginateQueryParams");

router.get("/", validatePaginateQueryParams, movieController.getAllMovies);
router.get("/search/external", movieController.searchExternalMovies);
router.get("/:id", validateMongoId("id"), movieController.getMovieById);
router.post("/", authenticateWithJwt, movieController.createMovie);
router.post("/import", authenticateWithJwt, movieController.importMovieFromOmdb);
router.put("/:id", authenticateWithJwt, validateMongoId("id"), movieController.updateMovie);
router.delete("/:id", authenticateWithJwt, validateMongoId("id"), movieController.deleteMovie);

module.exports = router;