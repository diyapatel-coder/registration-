# ❄️ Warmth Quest: 7 Day Survival

A browser survival game built for **AWS Winter Hacks 2026**. You are heading home from a long trip when a snowstorm buries the tunnel. Rescue crews say it will take a week to clear it. The only shelter is an empty cabin. Keep your **warmth, hunger, thirst and energy** up for seven days and make it out alive.

> **Status:** playable prototype (Days 1 to 3). Backend rebuilt in v1.1. Phaser rewrite and Days 4 to 7 are in progress. See the [Roadmap](#roadmap).

---

## The story: 7 days in the storm

| Day | Theme | What you learn / do | Status |
|---|---|---|---|
| 1 | Melt the snow | Learn the cabin routine: snow to water, fire for warmth, berries for food | ✅ Done |
| 2 | Wood and water | Chop firewood in the forest, stock the cupboard, keep the fire alive | ✅ Done |
| 3 | Blankets and cleaning | Solve puzzles to find blankets, wash and dry them, sweep the cabin | ✅ Done |
| 4 | Food is running out | Find and cook new recipes | 🔜 Planned |
| 5 | Sick | Survive an illness, find medicine and rest | 🔜 Planned |
| 6 | Cabinet, petrol, car repair | Search for a cabinet and petrol, repair the car | 🔜 Planned |
| 7 | The snow clears | Final push and the ending | 🔜 Planned |

From Day 3 onward the game leans on **mini-games**: collect coins, find items and store them in the chest.

## How to play

| Action | Keyboard | Touch |
|---|---|---|
| Move | `W A S D` / arrow keys | On-screen pad |
| Interact | `E`, `Space` or `Enter` | `E` button, or tap a hotspot |
| Objectives | 🎒 button | 🎒 button |
| Travel | 🔍 Explore button | 🔍 Explore button |

Survival rules:
- Every action costs energy, hunger and thirst. Being outside also drains warmth.
- Hunger, thirst or warmth reaching 0 ends the run.
- To sleep and start the next day you must finish the day's checklist **and** be warm, fed and hydrated enough.
- Berries left in your pack spoil overnight. Keep food in the fridge.

## Tech stack

| Layer | Tech |
|---|---|
| Game (current) | Vanilla JavaScript, HTML, CSS (DOM and canvas mini-games) |
| Game (next) | [Phaser 3](https://phaser.io/) (scenes, sprites, tilemaps, physics) |
| Backend | Node.js 18+, Express 4 |
| Database | Amazon DynamoDB (or a local JSON file for development) |
| Tests | Node's built-in test runner |

## Project structure

```
Winter_Hacks_Warmth_Quest/
├── frontend/                 # The game, served as static files
│   ├── index.html
│   ├── style.css
│   ├── game.js               # Game logic (to be ported to Phaser scenes)
│   └── *.jpg / *.png         # Backgrounds and sprites
├── backend/
│   ├── server.js             # Entry point
│   ├── src/
│   │   ├── app.js            # Express app, middleware, error handling
│   │   ├── config.js         # Environment configuration
│   │   ├── auth.js           # Player token creation and verification
│   │   ├── validate.js       # Server-side validation of names and game state
│   │   ├── errors.js
│   │   ├── routes/
│   │   │   ├── players.js    # Create / delete player
│   │   │   └── saves.js      # Load / save game
│   │   └── db/
│   │       ├── index.js      # Picks the store from STORAGE env var
│   │       ├── dynamo.js     # DynamoDB store
│   │       └── localStore.js # JSON file store (no AWS needed)
│   ├── scripts/create-table.js
│   ├── tests/api.test.js
│   └── .env.example
├── package.json              # Convenience scripts
├── LICENSE
└── README.md
```

## Run it locally

You need [Node.js 18+](https://nodejs.org/). Commands below work in Windows PowerShell, macOS and Linux.

```bash
git clone https://github.com/dharasavjani99/Winter_Hacks_Warmth_Quest.git
cd Winter_Hacks_Warmth_Quest

npm run install:backend
copy backend\.env.example backend\.env     # macOS/Linux: cp backend/.env.example backend/.env
npm start
```

Open <http://localhost:3000>. With the default `STORAGE=local`, saves go to `backend/data/local-db.json`, so **no AWS account is needed** to develop.

Run the tests:

```bash
npm test
```

## Use DynamoDB

1. Install the [AWS CLI](https://aws.amazon.com/cli/) and run `aws configure` with an access key that can use DynamoDB. (Never commit keys. `.env` is git-ignored.)
2. Edit `backend/.env`:
   ```
   STORAGE=dynamo
   AWS_REGION=us-east-1
   DYNAMO_TABLE=WarmthQuestPlayers
   ```
3. Create the table once:
   ```bash
   npm run create-table
   ```
4. `npm start`. The health endpoint should now report `"storage": "dynamo"`.

**Table design:** one table, partition key `playerId` (String), on-demand billing (no capacity to manage, pennies for a game).

| Attribute | Type | Meaning |
|---|---|---|
| `playerId` | S (key) | Random UUID |
| `name` | S | Display name |
| `tokenHash` | S | SHA-256 of the player's secret token (the token itself is never stored) |
| `state` | M | The full game state saved by the client |
| `day`, `coins` | N | Copied out of `state` so they can be indexed or ranked later |
| `version` | N | Increments on each save, used to detect conflicting saves |
| `createdAt`, `updatedAt` | S | ISO timestamps |

## API reference

Base URL: `http://localhost:3000/api`. All bodies are JSON. Errors look like `{ "error": { "code": "...", "message": "..." } }`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | no | Status and active storage backend |
| POST | `/auth/signup` | no | Create an account. Body: `{ username, password, team? }`. Returns `{ playerId, token, username, team, hasSave }`. `409 username_taken` if the name exists (case-insensitive) |
| POST | `/auth/login` | no | Body: `{ username, password }`. Same response as sign-up. Limited to 10 failed attempts per 15 min per address |
| POST | `/auth/logout` | yes | Ends this device's session only |
| DELETE | `/saves/me` | yes | Start over: clears saved progress, keeps the account |
| POST | `/players` | no | Create a player. Body: `{ "name": "optional" }`. Returns `{ playerId, token, name }`. **The token is shown only once.** |
| GET | `/saves/me` | yes | Returns `{ playerId, name, version, updatedAt, state }` (`state` is `null` for a new player) |
| PUT | `/saves/me` | yes | Body: `{ "state": {...}, "expectedVersion": 3 }`. Returns `{ version, updatedAt }`. `409 version_conflict` if `expectedVersion` is stale |
| DELETE | `/players/me` | yes | Deletes the player and their save |

**Auth headers** for protected routes:

```
Authorization: Bearer <token>
X-Player-Id: <playerId>
```

**Try it in PowerShell:**

```powershell
$p = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/players -ContentType application/json -Body '{"name":"Dhara"}'
$h = @{ Authorization = "Bearer $($p.token)"; "X-Player-Id" = $p.playerId }
Invoke-RestMethod -Uri http://localhost:3000/api/saves/me -Headers $h
```

**Validation:** the server checks the shape and ranges of every save (day 0 to 6, stats 0 to 100, no negative items or coins, 50 KB max). It does not yet check that progress is *plausible* (for example, jumping from 0 to 5000 coins), which is on the roadmap.

**Rate limits:** 120 requests per minute per address on the API, and 20 new players per hour per address.

## Accounts and saved progress

The game opens on a **Sign up / Log in** screen. Usernames are 3-20 characters (letters, numbers, `_ . -`, case-insensitive) and passwords 8-72 characters. Passwords are stored only as salted `scrypt` hashes. Each login issues a session token (kept in the browser, up to 5 devices at once).

- New account: plays the story, then Day 1.
- Returning player (log in, or reopen the page while still signed in): restores day, coins, inventory, stats, storage and location, then drops you back in the game.
- Progress autosaves 2 seconds after any change, every 10 seconds, and when the tab is hidden or closed. The 👤 button in-game has **Save now** and **Save and log out**.
- Game over or finishing Day 7 clears the save so the next visit starts a new run.
- DynamoDB needs no schema change: usernames are claimed with marker items (`playerId = "u#<username>"`).

## Security notes

- Players are anonymous. A random 256-bit token is created per player and only its hash is stored.
- Secrets live in `backend/.env` or your AWS profile, never in the repo.
- For production, serve over HTTPS and set `CORS_ORIGINS` if the frontend is hosted on a different domain.

## Roadmap

- [x] **Step 1: Backend.** Structured Express API, DynamoDB and local stores, auth, validation, versioned saves, tests, docs
- [ ] **Step 2: Connect the current game to the API.** Auto-save, "Continue" on load, conflict handling
- [ ] **Step 3: Phaser foundation.** Boot, Preload, World and UI scenes, with the four locations ported
- [ ] **Step 4: Days 1 to 3 on Phaser.** Same gameplay, plus coins and the chest
- [ ] **Step 5: Day 4** Recipes and cooking
- [ ] **Step 6: Day 5** Sickness
- [ ] **Step 7: Day 6** Cabinet, petrol and car repair
- [ ] **Step 8: Day 7** Ending, leaderboard, polish, deploy

## Deploy

The frontend is static and can live on GitHub Pages, Netlify or Vercel (publish `frontend/`, and point it at your API URL). The backend runs on any Node host (AWS App Runner, Elastic Beanstalk, Render, Railway) with `npm start`. Give it an IAM role with DynamoDB access to the table instead of access keys.

## License

MIT. See [LICENSE](LICENSE).
