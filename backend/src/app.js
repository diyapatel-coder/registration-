const path = require("path");
const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const config = require("./config");
const { ApiError } = require("./errors");

const FRONTEND_DIR = path.join(__dirname, "..", "..", "frontend");

function createApp(db) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));
  // Same-origin needs no CORS. In development, also allow the page being opened from another local port
  // (e.g. VS Code Live Server on :5500) unless CORS_ORIGINS is set explicitly.
  const localDev = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
  app.use("/api", cors({ origin: config.corsOrigins.length ? config.corsOrigins : (o, cb) => cb(null, !o || o === "null" || localDev.test(o)) }));

  app.use("/api", rateLimit({
    windowMs: 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false,
    message: { error: { code: "rate_limited", message: "Slow down a little." } },
  }));

  app.get("/api/health", (req, res) =>
    res.json({ status: "ok", game: config.gameName, storage: db.kind }));

  app.use("/api/auth", require("./routes/accounts")(db));
  app.use("/api/players", require("./routes/players")(db));
  app.use("/api/saves", require("./routes/saves")(db));
  app.use("/api", (req, res, next) => next(new ApiError(404, "not_found", "No such endpoint")));

  app.use(express.static(FRONTEND_DIR));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ApiError)
      return res.status(err.status).json({ error: { code: err.code, message: err.message, ...err.extra } });
    if (err.type === "entity.parse.failed")
      return res.status(400).json({ error: { code: "bad_json", message: "Invalid JSON body" } });
    if (err.type === "entity.too.large")
      return res.status(413).json({ error: { code: "too_large", message: "Request body too large" } });
    console.error(err);
    res.status(500).json({ error: { code: "server_error", message: "Something went wrong" } });
  });

  return app;
}

module.exports = { createApp };
