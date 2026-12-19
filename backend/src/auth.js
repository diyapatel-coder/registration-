// Lightweight auth for a game: each player gets a random secret token when
// created. Only a SHA-256 hash of it is stored. No emails or passwords.
const crypto = require("crypto");
const { ApiError } = require("./errors");

const hash = (t) => crypto.createHash("sha256").update(t).digest();
const newToken = () => crypto.randomBytes(32).toString("base64url");
const hashHex = (t) => hash(t).toString("hex");

// Passwords: scrypt with a per-user random salt. Format: scrypt$<salt hex>$<hash hex>
const hashPassword = (pw) => {
  const salt = crypto.randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${crypto.scryptSync(pw, salt, 64).toString("hex")}`;
};
const DUMMY = hashPassword("dummy-password-for-timing");
const verifyPassword = (pw, stored) => {
  const [alg, saltHex, hashHexStr] = String(stored || DUMMY).split("$");
  if (alg !== "scrypt") return false;
  const want = Buffer.from(hashHexStr, "hex");
  const got = crypto.scryptSync(pw, Buffer.from(saltHex, "hex"), want.length);
  return crypto.timingSafeEqual(got, want) && !!stored;   // unknown users still pay the scrypt cost
};
const MAX_SESSIONS = 5;   // devices/browsers logged in at once

function requirePlayer(db) {
  return async (req, res, next) => {
    try {
      const m = /^Bearer (.+)$/.exec(req.get("authorization") || "");
      const id = req.get("x-player-id");
      if (!m || !id || id.length > 64) throw new ApiError(401, "unauthorized", "Missing player credentials");
      const player = await db.getPlayer(id);
      const mine = hash(m[1]);
      const known = player ? [player.tokenHash, ...(player.tokenHashes || [])].filter(Boolean) : [];
      const ok = known.some((h) => crypto.timingSafeEqual(mine, Buffer.from(h, "hex")));
      if (!ok) throw new ApiError(401, "unauthorized", "Invalid player credentials");
      req.player = player;
      next();
    } catch (e) { next(e); }
  };
}

module.exports = { newToken, hashHex, hashPassword, verifyPassword, requirePlayer, MAX_SESSIONS };
