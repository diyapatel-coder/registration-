// Server-side checks for what the client sends. Never trust the browser.
const { ApiError } = require("./errors");
const { maxSaveBytes } = require("./config");

const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

function cleanName(raw) {
  if (raw === undefined || raw === null || raw === "") return "Survivor";
  if (typeof raw !== "string") throw new ApiError(400, "bad_name", "name must be a string");
  const name = raw.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 24);
  return name || "Survivor";
}

// Accounts -------------------------------------------------------------
function cleanUsername(raw) {
  if (typeof raw !== "string") throw new ApiError(400, "bad_username", "Choose a username.");
  const u = raw.trim();
  if (!/^[A-Za-z0-9_.-]{3,20}$/.test(u))
    throw new ApiError(400, "bad_username", "Username must be 3-20 characters: letters, numbers, _ . -");
  return { display: u, key: u.toLowerCase() };
}
function cleanPassword(raw) {
  if (typeof raw !== "string" || raw.length < 8 || raw.length > 72)
    throw new ApiError(400, "bad_password", "Password must be 8-72 characters.");
  return raw;
}
function cleanTeam(raw) {
  if (raw === undefined || raw === null) return "";
  if (typeof raw !== "string") throw new ApiError(400, "bad_team", "team must be a string");
  return raw.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 24);
}

// Validates the game state sent by the frontend (the `S` object in game.js)
// and returns a small summary we keep as top-level attributes.
function validateState(state) {
  if (!isObj(state)) throw new ApiError(400, "bad_state", "state must be an object");
  if (Buffer.byteLength(JSON.stringify(state)) > maxSaveBytes)
    throw new ApiError(413, "state_too_large", `state is larger than ${maxSaveBytes} bytes`);
  if (!isInt(state.day, 0, 6)) throw new ApiError(400, "bad_state", "day must be an integer 0-6");
  if (!isInt(state.coins, 0, 1_000_000)) throw new ApiError(400, "bad_state", "coins must be an integer >= 0");
  if (!isObj(state.st)) throw new ApiError(400, "bad_state", "st (stats) must be an object");
  for (const k of ["w", "h", "t", "e"])
    if (!isInt(state.st[k], 0, 100)) throw new ApiError(400, "bad_state", `st.${k} must be 0-100`);
  if (!isObj(state.inv)) throw new ApiError(400, "bad_state", "inv must be an object");
  for (const [k, v] of Object.entries(state.inv))
    if (!isInt(v, 0, 9999)) throw new ApiError(400, "bad_state", `inv.${k} must be a non-negative integer`);
  return { day: state.day, coins: state.coins };
}

module.exports = { cleanName, cleanUsername, cleanPassword, cleanTeam, validateState };
