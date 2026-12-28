const express = require("express");
const router = express.Router();

const userMovieController = require("../controllers/userMovieController");
const authenticateWithJwt = require("../middleware/authenticateWithJwt");
const validateMongoId = require("../middleware/validateMongoId");
const validatePaginateQueryParams = require("../middleware/validatePaginateQueryParams");

router.get("/", authenticateWithJwt, validatePaginateQueryParams, userMovieController.getAllUserMovies);
router.get("/:id", authenticateWithJwt, validateMongoId("id"), userMovieController.getUserMovieById);
router.post("/", authenticateWithJwt, userMovieController.createUserMovie);
router.put("/:id", authenticateWithJwt, validateMongoId("id"), userMovieController.updateUserMovie);
router.delete("/:id", authenticateWithJwt, validateMongoId("id"), userMovieController.deleteUserMovie);

module.exports = router;
