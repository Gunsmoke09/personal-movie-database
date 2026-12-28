const mongoose = require("mongoose");

const watchedItemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie",
      required: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    reviewText: {
      type: String,
      maxlength: 1000,
      default: ""
    },
    watchedOn: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

watchedItemSchema.index({ user: 1, movie: 1 }, { unique: true });

module.exports = mongoose.model("WatchedItem", watchedItemSchema);