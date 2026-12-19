const test = require("node:test");
const assert = require("node:assert");
const os = require("os");
const path = require("path");

process.env.STORAGE = "local";
process.env.LOCAL_DB_FILE = path.join(os.tmpdir(), `wq-test-${Date.now()}.json`);

const { createStore } = require("../src/db");
const { createApp } = require("../src/app");

let server, base;
test.before(async () => {
  server = createApp(createStore()).listen(0);
  base = `http://localhost:${server.address().port}`;
});
test.after(() => server.close());

const call = (p, opts = {}, auth) =>
  fetch(base + p, {
    ...opts,
    headers: {
      "content-type": "application/json",
      ...(auth ? { authorization: `Bearer ${auth.token}`, "x-player-id": auth.playerId } : {}),
    },
  });

const goodState = () => ({
  day: 2, coins: 40, st: { w: 50, h: 60, t: 70, e: 80 },
  inv: { snow: 0, wood: 3, water: 1, berries: 0 }, loc: "inside",
});

test("health", async () => {
  const r = await call("/api/health");
  assert.equal(r.status, 200);
  assert.equal((await r.json()).status, "ok");
});

test("create player, save, load, conflict, delete", async () => {
  let r = await call("/api/players", { method: "POST", body: JSON.stringify({ name: "Dhara" }) });
  assert.equal(r.status, 201);
  const auth = await r.json();
  assert.ok(auth.token && auth.playerId);

  r = await call("/api/saves/me", {}, auth);
  let body = await r.json();
  assert.equal(body.state, null);
  assert.equal(body.version, 0);

  r = await call("/api/saves/me", { method: "PUT", body: JSON.stringify({ state: goodState(), expectedVersion: 0 }) }, auth);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).version, 1);

  r = await call("/api/saves/me", {}, auth);
  body = await r.json();
  assert.equal(body.state.day, 2);

  r = await call("/api/saves/me", { method: "PUT", body: JSON.stringify({ state: goodState(), expectedVersion: 0 }) }, auth);
  assert.equal(r.status, 409);
  assert.equal((await r.json()).error.currentVersion, 1);

  r = await call("/api/players/me", { method: "DELETE" }, auth);
  assert.equal(r.status, 204);
  r = await call("/api/saves/me", {}, auth);
  assert.equal(r.status, 401);
});

test("rejects bad credentials and bad state", async () => {
  let r = await call("/api/saves/me");
  assert.equal(r.status, 401);
  r = await call("/api/players", { method: "POST", body: "{}" });
  const auth = await r.json();
  const bad = { ...goodState(), coins: -5 };
  r = await call("/api/saves/me", { method: "PUT", body: JSON.stringify({ state: bad }) }, auth);
  assert.equal(r.status, 400);
  r = await call("/api/saves/me", { method: "PUT", body: JSON.stringify({ state: { ...goodState(), st: { w: 500, h: 1, t: 1, e: 1 } } }) }, auth);
  assert.equal(r.status, 400);
  r = await call("/api/saves/me", { method: "PUT", body: "{nope" }, auth);
  assert.equal(r.status, 400);
});

test("accounts: sign up, log in, progress persists across logins", async () => {
  const post = (p, body, auth) => call(p, { method: "POST", body: JSON.stringify(body) }, auth);
  // validation
  assert.equal((await post("/api/auth/signup", { username: "a b", password: "longenough1" })).status, 400);
  assert.equal((await post("/api/auth/signup", { username: "Alice", password: "short" })).status, 400);
  // sign up
  let r = await post("/api/auth/signup", { username: "Alice_9", password: "correct horse", team: "Team <b>X" });
  assert.equal(r.status, 201);
  const s1 = await r.json();
  assert.ok(s1.token && s1.playerId);
  assert.equal(s1.username, "Alice_9");
  assert.equal(s1.team, "Team bX");
  assert.equal(s1.hasSave, false);
  // duplicate (case-insensitive)
  r = await post("/api/auth/signup", { username: "alice_9", password: "another pass1" });
  assert.equal(r.status, 409);
  assert.equal((await r.json()).error.code, "username_taken");
  // save progress
  r = await call("/api/saves/me", { method: "PUT", body: JSON.stringify({ state: goodState(), expectedVersion: 0 }) }, s1);
  assert.equal(r.status, 200);
  // wrong password / unknown user give the same answer
  r = await post("/api/auth/login", { username: "Alice_9", password: "wrong password" });
  assert.equal(r.status, 401);
  const m1 = (await r.json()).error.message;
  r = await post("/api/auth/login", { username: "nobody_here", password: "wrong password" });
  assert.equal(r.status, 401);
  assert.equal((await r.json()).error.message, m1);
  // log in again (different case) → same account, saved progress is there
  r = await post("/api/auth/login", { username: "ALICE_9", password: "correct horse" });
  assert.equal(r.status, 200);
  const s2 = await r.json();
  assert.equal(s2.playerId, s1.playerId);
  assert.equal(s2.hasSave, true);
  assert.notEqual(s2.token, s1.token);
  r = await call("/api/saves/me", {}, s2);
  const body = await r.json();
  assert.equal(body.state.day, 2);
  assert.equal(body.username, "Alice_9");
  // both devices stay logged in; logging out one ends only that session
  assert.equal((await call("/api/saves/me", {}, s1)).status, 200);
  assert.equal((await post("/api/auth/logout", {}, s1)).status, 204);
  assert.equal((await call("/api/saves/me", {}, s1)).status, 401);
  assert.equal((await call("/api/saves/me", {}, s2)).status, 200);
  // never leak password material
  assert.ok(!JSON.stringify(body).includes("scrypt"));
  // start over wipes progress, keeps the account
  r = await call("/api/saves/me", { method: "DELETE" }, s2);
  assert.equal(r.status, 200);
  r = await call("/api/saves/me", {}, s2);
  assert.equal((await r.json()).state, null);
  r = await post("/api/auth/login", { username: "alice_9", password: "correct horse" });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).hasSave, false);
});

test("login attempts are rate limited", async () => {
  let last;
  for (let i = 0; i < 12; i++)
    last = await call("/api/auth/login", { method: "POST", body: JSON.stringify({ username: "ghost", password: "bad password" }) });
  assert.equal(last.status, 429);
});
