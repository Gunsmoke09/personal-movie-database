const express = require("express");
const router = express.Router();

const watchLaterController = require("../controllers/watchLaterController");
const authenticateWithJwt = require("../middleware/authenticateWithJwt");
const validateMongoId = require("../middleware/validateMongoId");
const validatePaginateQueryParams = require("../middleware/validatePaginateQueryParams");

router.get("/", authenticateWithJwt, validatePaginateQueryParams, watchLaterController.getAllWatchLaterItems);
router.get("/:id", authenticateWithJwt, validateMongoId("id"), watchLaterController.getWatchLaterItemById);
router.post("/", authenticateWithJwt, watchLaterController.createWatchLaterItem);
router.put("/:id", authenticateWithJwt, validateMongoId("id"), watchLaterController.updateWatchLaterItem);
router.delete("/:id", authenticateWithJwt, validateMongoId("id"), watchLaterController.deleteWatchLaterItem);

module.exports = router;