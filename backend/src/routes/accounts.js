// Sign up / log in / log out. Progress is saved against the account via /api/saves.
const crypto = require("crypto");
const express = require("express");
const rateLimit = require("express-rate-limit");
const { newToken, hashHex, hashPassword, verifyPassword, requirePlayer, MAX_SESSIONS } = require("../auth");
const { cleanUsername, cleanPassword, cleanTeam } = require("../validate");
const { ApiError, UsernameTakenError } = require("../errors");

const limiter = (limit, windowMin, message, extra = {}) => rateLimit({
  windowMs: windowMin * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false,
  message: { error: { code: "rate_limited", message } }, ...extra,
});

module.exports = function accountRoutes(db) {
  const r = express.Router();
  const signupLimit = limiter(20, 60, "Too many sign-ups from this address. Try again later.");
  const loginLimit = limiter(10, 15, "Too many failed log-in attempts. Wait a few minutes and try again.", { skipSuccessfulRequests: true });

  const session = async (player) => {
    const token = newToken();
    const hashes = [...(player.tokenHashes || []), hashHex(token)].slice(-MAX_SESSIONS);
    await db.setTokenHashes(player.playerId, hashes);
    return {
      playerId: player.playerId, token, username: player.username, name: player.username, team: player.team || "",
      hasSave: !!player.state, day: player.day || 0,
    };
  };

  r.post("/signup", signupLimit, async (req, res, next) => {
    try {
      const b = req.body || {};
      const u = cleanUsername(b.username), password = cleanPassword(b.password), team = cleanTeam(b.team);
      const now = new Date().toISOString();
      const player = {
        playerId: crypto.randomUUID(), username: u.display, usernameKey: u.key, name: u.display, team,
        passwordHash: hashPassword(password), tokenHash: null, tokenHashes: [],
        state: null, day: 0, coins: 0, version: 0, createdAt: now, updatedAt: now,
      };
      try { await db.createAccount(player); }
      catch (e) { if (e instanceof UsernameTakenError) throw new ApiError(409, "username_taken", "That username is already taken."); throw e; }
      res.status(201).json(await session(player));
    } catch (e) { next(e); }
  });

  r.post("/login", loginLimit, async (req, res, next) => {
    try {
      const b = req.body || {};
      if (typeof b.username !== "string" || typeof b.password !== "string" || b.password.length > 72)
        throw new ApiError(400, "bad_credentials", "Enter your username and password.");
      const player = await db.getPlayerByUsername(b.username.trim().toLowerCase());
      const good = verifyPassword(b.password, player && player.passwordHash);
      if (!player || !good) throw new ApiError(401, "bad_credentials", "Wrong username or password.");
      res.json(await session(player));
    } catch (e) { next(e); }
  });

  // End this device's session only.
  r.post("/logout", requirePlayer(db), async (req, res, next) => {
    try {
      const mine = hashHex(req.get("authorization").slice(7));
      await db.setTokenHashes(req.player.playerId, (req.player.tokenHashes || []).filter((h) => h !== mine));
      res.status(204).end();
    } catch (e) { next(e); }
  });

  return r;
};
