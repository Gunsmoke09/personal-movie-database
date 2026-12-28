const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
  {
    externalID: {
      type: String,
      unique: true,
      sparse: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    year: {
      type: Number,
      required: true
    },
    rated: {
      type: String,
      default: ""
    },
    released: {
      type: String,
      default: ""
    },
    runtime: {
      type: String,
      default: ""
    },
    genre: {
      type: [String],
      default: []
    },
    director: {
      type: String,
      default: ""
    },
    writer: {
      type: String,
      default: ""
    },
    actors: {
      type: [String],
      default: []
    },
    plot: {
      type: String,
      default: ""
    },
    language: {
      type: [String],
      default: []
    },
    country: {
      type: String,
      default: ""
    },
    awards: {
      type: String,
      default: ""
    },
    posterURL: {
      type: String,
      default: ""
    },
    imdbRating: {
      type: Number,
      default: null
    },
    imdbVotes: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Movie", movieSchema);