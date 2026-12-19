const crypto = require("crypto");
const express = require("express");
const rateLimit = require("express-rate-limit");
const { newToken, hashHex, requirePlayer } = require("../auth");
const { cleanName } = require("../validate");

module.exports = function playersRoutes(db) {
  const r = express.Router();
  const createLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
    message: { error: { code: "rate_limited", message: "Too many new players from this address. Try later." } },
  });

  // Create a player. The token is returned ONCE; the client keeps it.
  r.post("/", createLimiter, async (req, res, next) => {
    try {
      const token = newToken();
      const now = new Date().toISOString();
      const player = {
        playerId: crypto.randomUUID(),
        name: cleanName(req.body && req.body.name),
        tokenHash: hashHex(token),
        state: null, day: 0, coins: 0, version: 0,
        createdAt: now, updatedAt: now,
      };
      await db.createPlayer(player);
      res.status(201).json({ playerId: player.playerId, token, name: player.name });
    } catch (e) { next(e); }
  });

  // Delete my player and save.
  r.delete("/me", requirePlayer(db), async (req, res, next) => {
    try { await db.deletePlayer(req.player.playerId); res.status(204).end(); }
    catch (e) { next(e); }
  });

  return r;
};
