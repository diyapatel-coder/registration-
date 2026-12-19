/* Snowed In: accounts + saved progress.
   Sign up / log in screen, session handling, autosave and "continue where you left off".
   Talks to the existing backend: /api/auth/*  and  /api/saves/me.
   game.js calls: Account.start({onNew, onResume}), Account.touch(), Account.finished().   */
const Account = (() => {
  const KEY = "snowedIn.session", LAST = "snowedIn.lastUsername";
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let session = null, version = 0, active = false, saving = false, pending = false, lastJson = "", lastSavedAt = 0, stopped = false, timer = 0;

  /* ── session storage ── */
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.token && s.playerId ? s : null; } catch (_) { return null; } };
  const keep = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); localStorage.setItem(LAST, s.username); } catch (_) {} };
  const drop = () => { try { localStorage.removeItem(KEY); } catch (_) {} };

  /* ── API ── */
  /* Find the backend. Normally the page is served by it (same origin). If the page was opened from somewhere
     else (a double-clicked file, VS Code Live Server...), fall back to the default dev server on port 3000. */
  let base = null;
  async function findBase() {
    if (base !== null) return base;
    const tries = [""];
    if (location.protocol === "file:" || location.port !== "3000") tries.push("http://localhost:3000", "http://127.0.0.1:3000");
    if (window.SNOWED_IN_API) tries.unshift(window.SNOWED_IN_API);
    for (const t of tries) {
      try {
        const c = new AbortController(), id = setTimeout(() => c.abort(), 2500);
        const r = await fetch(t + "/api/health", { signal: c.signal }); clearTimeout(id);
        if (r.ok && (await r.json()).status === "ok") return (base = t);
      } catch (_) {}
    }
    return null;
  }
  async function api(path, { method = "GET", body, auth, keepalive } = {}) {
    const headers = { "content-type": "application/json" };
    if (auth) { headers.authorization = "Bearer " + auth.token; headers["x-player-id"] = auth.playerId; }
    let res;
    const b = await findBase();
    if (b === null) { const e = new Error("Can't reach the game server. Start it with  npm start  and open http://localhost:3000 in your browser."); e.offline = true; throw e; }
    try { res = await fetch(b + "/api" + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), keepalive }); }
    catch (_) { base = null; const e = new Error("Lost connection to the game server. Check it is still running and try again."); e.offline = true; throw e; }
    let data = null; try { data = await res.json(); } catch (_) {}
    if (!res.ok) { const e = new Error((data && data.error && data.error.message) || "Something went wrong. Try again."); e.status = res.status; e.code = data && data.error && data.error.code; e.data = data; throw e; }
    return data;
  }

  /* ── auth screen ── */
  function shell(inner) { $("intro").innerHTML = `<div class="ibox auth">${inner}</div>`; }
  const head = `<div style="font-size:54px">❄️</div><h1>Snowed In</h1><p>A 7-day winter survival story</p>`;

  function start(h) {
    stopped = false; session = load();
    if (!session) return form(h, !localStorage.getItem(LAST) ? "signup" : "login");
    shell(`${head}<p class="auth-wait" role="status">Checking your save…</p>`);
    api("/saves/me", { auth: session }).then(me => { version = me.version; welcome(h, me); },
      err => { if (err.status === 401) { drop(); session = null; form(h, "login", "Your session ended. Please log in again."); } else form(h, "login", err.message); });
  }

  function welcome(h, me) {
    const has = !!me.state, day = has ? (me.state.day || 0) + 1 : 0;
    shell(`${head}<p class="auth-hello">Welcome back, <b>${esc(session.username)}</b>!</p>
      <button class="pb" id="au-go">${has ? `Continue: Day ${day}` : "Start the story"}</button>
      <button class="pb alt" id="au-out">Not you? Log out</button>`);
    $("au-go").onclick = () => enter(h, me);
    $("au-out").onclick = () => { logoutRemote(); drop(); session = null; form(h, "login"); };
    $("au-go").focus();
  }

  function form(h, mode, notice) {
    const su = mode === "signup", last = (() => { try { return localStorage.getItem(LAST) || ""; } catch (_) { return ""; } })();
    shell(`${head}
      <div class="tabs" role="tablist"><button type="button" role="tab" id="t-signup" aria-selected="${su}">Sign up</button><button type="button" role="tab" id="t-login" aria-selected="${!su}">Log in</button></div>
      <form id="au-form" novalidate>
        <label>Username<input id="au-user" name="username" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" value="${su ? "" : esc(last)}" placeholder="3-20 letters, numbers, _ . -"></label>
        <label>Password<span class="pw"><input id="au-pass" name="password" type="password" maxlength="72" autocomplete="${su ? "new-password" : "current-password"}" placeholder="${su ? "At least 8 characters" : "Your password"}"><button type="button" id="au-eye" aria-label="Show password" aria-pressed="false">👁</button></span></label>
        ${su ? `<label>Confirm password<input id="au-pass2" type="password" maxlength="72" autocomplete="new-password"></label>
        <label>College or team (optional)<input id="au-team" maxlength="24" autocomplete="off"></label>` : ""}
        <p class="auth-err" id="au-err" role="alert" aria-live="assertive">${notice ? esc(notice) : ""}</p>
        <button class="pb" id="au-submit" type="submit">${su ? "Create account" : "Log in"}</button>
      </form>
      <p class="sm">${su ? "Your progress is saved to your account, so you can log in again and carry on." : "Log in to carry on from your last save."}</p>`);
    $("t-signup").onclick = () => form(h, "signup"); $("t-login").onclick = () => form(h, "login");
    $("au-eye").onclick = () => { const p = $("au-pass"), show = p.type === "password"; p.type = show ? "text" : "password"; if ($("au-pass2")) $("au-pass2").type = p.type; $("au-eye").setAttribute("aria-pressed", String(show)); $("au-eye").setAttribute("aria-label", show ? "Hide password" : "Show password"); };
    const err = (m, id) => { $("au-err").textContent = m; document.querySelectorAll(".auth input").forEach(i => i.classList.remove("bad")); if (id && $(id)) { $(id).classList.add("bad"); $(id).focus(); } };
    $("au-form").onsubmit = async ev => {
      ev.preventDefault();
      const username = $("au-user").value.trim(), password = $("au-pass").value;
      if (!/^[A-Za-z0-9_.-]{3,20}$/.test(username)) return err("Username must be 3-20 characters: letters, numbers, _ . -", "au-user");
      if (su) {
        if (password.length < 8) return err("Password must be at least 8 characters.", "au-pass");
        if (password !== $("au-pass2").value) return err("The two passwords don't match.", "au-pass2");
      } else if (!password) return err("Enter your password.", "au-pass");
      const btn = $("au-submit"), label = btn.textContent; btn.disabled = true; btn.textContent = "Please wait…"; err("");
      try {
        const s = await api(su ? "/auth/signup" : "/auth/login", { method: "POST", body: su ? { username, password, team: $("au-team").value.trim() } : { username, password } });
        session = { playerId: s.playerId, token: s.token, username: s.username, team: s.team }; keep(session);
        const me = await api("/saves/me", { auth: session }); version = me.version;
        enter(h, me);
      } catch (e) {
        btn.disabled = false; btn.textContent = label;
        err(e.code === "username_taken" ? "That username is taken. Pick another, or log in if it's yours." : e.message, e.code === "username_taken" ? "au-user" : (e.status === 401 ? "au-pass" : null));
      }
    };
    (su || !last ? $("au-user") : $("au-pass")).focus();
  }

  /* ── hand over to the game ── */
  function enter(h, me) {
    lastJson = ""; stopped = false;
    if (me.state) {
      try { h.onResume(me.state, session); begin(); return; } catch (e) { console.error("Could not restore save, starting fresh", e); }
    }
    h.onNew(session); begin();
  }

  /* ── autosave ── */
  function snapshot() { return JSON.stringify(S); }
  function begin() {
    active = true; addAcctButton();
    clearInterval(timer); timer = setInterval(() => { if (snapshot() !== lastJson) save(); }, 10000);
    save();
  }
  let deb = 0;
  function touch() { if (!active || stopped || S.over) return; clearTimeout(deb); deb = setTimeout(save, 2000); }

  async function save(keep_alive) {
    if (!active || stopped || !session || S.over) return;
    if (saving) { pending = true; return; }
    const json = snapshot(); if (json === lastJson) return;
    saving = true;
    try {
      const r = await api("/saves/me", { method: "PUT", auth: session, body: { state: JSON.parse(json), expectedVersion: version }, keepalive: !!keep_alive });
      version = r.version; lastJson = json; lastSavedAt = Date.now(); flag("Saved");
    } catch (e) {
      if (e.status === 409) conflict();
      else if (e.status === 401) { stopped = true; sessionEnded(); }
      else flag("Offline: will retry");
    } finally { saving = false; if (pending) { pending = false; save(); } }
  }
  const flag = t => { const el = $("acct-status"); if (el) el.textContent = t; };

  function overlay(html) { const d = document.createElement("div"); d.className = "auth-overlay"; d.innerHTML = `<div class="ibox">${html}</div>`; document.body.appendChild(d); return d; }
  function conflict() {
    stopped = true;
    overlay(`<h2>Saved elsewhere</h2><p>This account was played on another device or tab, so your progress there is newer. Reload to continue from the latest save.</p><button class="pb" id="au-rl">Reload</button>`);
    $("au-rl").onclick = () => location.reload();
  }
  function sessionEnded() {
    drop(); overlay(`<h2>Logged out</h2><p>Your session has ended. Log in again to keep playing. Your saved progress is safe.</p><button class="pb" id="au-rl">Log in</button>`);
    $("au-rl").onclick = () => location.reload();
  }
  addEventListener("pagehide", () => { if (active) save(true); });
  document.addEventListener("visibilitychange", () => { if (document.hidden && active) save(); });

  /* game over / ending: wipe the save so the next visit starts a fresh run */
  async function finished() {
    if (!session || !active) return;
    stopped = true; clearTimeout(deb); clearInterval(timer);
    try { const r = await api("/saves/me", { method: "DELETE", auth: session }); version = r.version; } catch (_) {}
  }

  /* ── in-game account button + menu ── */
  function addAcctButton() {
    if ($("acct")) return;
    const b = document.createElement("button"); b.id = "acct"; b.className = "rb"; b.setAttribute("aria-label", "Account");
    b.innerHTML = `👤 <span>${esc(session.username)}</span>`; b.onclick = menu; document.body.appendChild(b);
  }
  function menu() {
    const t = lastSavedAt ? "Saved " + new Date(lastSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Not saved yet";
    open(`<h3>👤 ${esc(session.username)}</h3><p>Progress saves automatically.<br><span id="acct-status">${t}</span></p>
      <button class="pb" id="a-save">Save now</button><button class="pb alt" id="a-out">Save and log out</button><button class="pb alt" id="a-close">Close</button>`);
    $("a-close").onclick = close;
    $("a-save").onclick = async () => { lastJson = ""; await save(); $("a-save").textContent = "Saved ✓"; };
    $("a-out").onclick = async () => { $("a-out").disabled = true; lastJson = ""; await save(); await logoutRemote(); stopped = true; drop(); location.reload(); };
  }
  async function logoutRemote() { try { await api("/auth/logout", { method: "POST", auth: session, body: {} }); } catch (_) {} }

  return { start, touch, finished, begin };
})();
