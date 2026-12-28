require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const fs = require("fs");
const morgan = require("morgan");
const path = require("path");
const rateLimit = require("express-rate-limit");

const apiRoutes = require("./src/routes");

const app = express();

const accessLogStream = fs.createWriteStream(
  path.join(__dirname, "access.log"),
  { flags: "a" }
);

app.use(morgan("combined", { stream: accessLogStream }));

const mongoDB =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/personalMDB";

async function main() {
  try {
    await mongoose.connect(mongoDB);
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection error:", err);
  }
}

main();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use(
  cors({
    exposedHeaders: ["Authorization", "Link"],
    origin: "*"
  })
);

const authenticatedLimiter = rateLimit({
  windowMs: 1000,
  max: 10,
  message: "Too many requests, please try again later."
});

const nonAuthenticatedLimiter = rateLimit({
  windowMs: 1000,
  max: 5,
  message: "Too many requests, please try again later."
});

app.use((req, res, next) => {
  const authHeader = req.headers.authorization;
  const hasBearerToken =
    typeof authHeader === "string" &&
    authHeader.toLowerCase().startsWith("bearer ");

  if (hasBearerToken) {
    return authenticatedLimiter(req, res, next);
  }

  return nonAuthenticatedLimiter(req, res, next);
});

app.use((req, res, next) => {
  console.log(`Received request for route: ${req.originalUrl}`);
  next();
});

app.get("/", (req, res) => {
  res.json({ message: "API is running" });
});

app.get("/api", (req, res) => {
  res.json({ message: "API is running" });
});


app.use("/", apiRoutes);
app.use("/api", apiRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: "Route not found"
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

module.exports = app;