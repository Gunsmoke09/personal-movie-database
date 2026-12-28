const mongoose = require("mongoose");

/**
 * Middleware to validate MongoDB ObjectId in route parameters
 * Example: validateMongoId("id")
 */
const validateMongoId = (paramName) => {
  return (req, res, next) => {
    const id = req.params[paramName];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid MongoDB ObjectId" });
    }

    next();
  };
};

module.exports = validateMongoId;