const express = require("express");
const router = express.Router();

const watchedController = require("../controllers/watchedController");
const authenticateWithJwt = require("../middleware/authenticateWithJwt");
const validateMongoId = require("../middleware/validateMongoId");
const validatePaginateQueryParams = require("../middleware/validatePaginateQueryParams");

router.get("/", authenticateWithJwt, validatePaginateQueryParams, watchedController.getAllWatchedItems);
router.get("/:id", authenticateWithJwt, validateMongoId("id"), watchedController.getWatchedItemById);
router.post("/", authenticateWithJwt, watchedController.createWatchedItem);
router.put("/:id", authenticateWithJwt, validateMongoId("id"), watchedController.updateWatchedItem);
router.delete("/:id", authenticateWithJwt, validateMongoId("id"), watchedController.deleteWatchedItem);

module.exports = router;