const express = require("express");
const { requirePlayer } = require("../auth");
const { validateState } = require("../validate");
const { ApiError, NotFoundError, VersionConflictError } = require("../errors");

module.exports = function savesRoutes(db) {
  const r = express.Router();
  r.use(requirePlayer(db));

  r.get("/me", (req, res) => {
    const p = req.player;
    res.json({
      playerId: p.playerId, name: p.name, username: p.username || null, team: p.team || "", version: p.version,
      updatedAt: p.updatedAt, state: p.state || null,
    });
  });

  // Body: { state: {...}, expectedVersion?: number }
  // If expectedVersion is sent and doesn't match, we answer 409 so one tab
  // can't silently overwrite progress made in another.
  r.put("/me", async (req, res, next) => {
    try {
      const { state, expectedVersion } = req.body || {};
      const summary = validateState(state);
      if (expectedVersion !== undefined && !Number.isInteger(expectedVersion))
        throw new ApiError(400, "bad_version", "expectedVersion must be an integer");
      const saved = await db.saveState(req.player.playerId, { state, summary, expectedVersion });
      res.json({ version: saved.version, updatedAt: saved.updatedAt });
    } catch (e) {
      if (e instanceof VersionConflictError)
        return next(new ApiError(409, "version_conflict", "Save was changed elsewhere", { currentVersion: e.currentVersion }));
      if (e instanceof NotFoundError) return next(new ApiError(404, "not_found", "Player not found"));
      next(e);
    }
  });

  // Start over: wipes saved progress but keeps the account.
  r.delete("/me", async (req, res, next) => {
    try {
      const cur = await db.resetState(req.player.playerId);
      res.json({ version: cur.version });
    } catch (e) {
      if (e instanceof NotFoundError) return next(new ApiError(404, "not_found", "Player not found"));
      next(e);
    }
  });

  return r;
};
