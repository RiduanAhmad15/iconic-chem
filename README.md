# ICONIC (`iconic-chem`)
Periodic-table learning game for Sec 3 and Sec 4 O-Level Chemistry. Planned host: Cloudflare (Worker + D1) at `iconic.listedin.org`.

## Stage 1: Data store ✅
| File | What's in it |
|---|---|
| `data/elements.json` | All 118 elements: symbol, name, atomic mass, O-Level Ar, category, group, period, block, **shell config (2,8,1)** + spdf, valence electrons, melting/boiling °C, state at 25 °C, density, discovery year, radioactive/synthetic flags, emoji, **real-life uses**, fun fact, O-Level focus flag, tile colour, grid position |
| `data/levels.json` | 50 levels in 10 worlds, titles, boss flags, pass mark, milestone reward ids |
| `data/questions.json` | 250 MCQs (5 per level, 4 options, answer index, explanation, topic, difficulty, linked element) |
| `data/rewards.json` | 9 milestone wordplay cards (levels 1, 3, 6, 9, 15, 27, 35, 45, 50) |
| `data/config.json` | Brand, XP/star rules, category colours, admin email |
| `db/schema.sql` | Cloudflare D1 schema: content tables, users + approval flow, sessions, progress, rewards, ElementDex, mistakes, audit log |
| `db/seed.sql` | Generated inserts for all content |
| `scripts/` | `build.py` (regenerates everything), `validate.py` (integrity checks), content sources |

## Rebuild and check
```bash
pip install mendeleev
python3 scripts/build.py      # writes data/*.json and db/seed.sql
python3 scripts/validate.py   # loads into SQLite, checks every level, answer, reward spelling, grid
```
To edit questions, change `scripts/question_bank.py` (hand-written) or the generators in `build.py`, then rebuild.

## Cloudflare D1 (live)
Database **`iconic-db`** (APAC), id `5c4042de-752d-4858-baac-495593546617`, created and seeded 10 Dec 2026.
Add it to `wrangler.toml`:
```toml
[[d1_databases]]
binding = "DB"
database_name = "iconic-db"
database_id = "5c4042de-752d-4858-baac-495593546617"
```

### Re-load from scratch
```bash
npx wrangler d1 execute iconic-db --remote --file=db/schema.sql
npx wrangler d1 execute iconic-db --remote --file=db/seed.sql
```

## Access approval flow
1. Student signs up, which creates `users.status = 'pending'` and an `access_requests` row.
2. The Worker emails **rid.learn@gmail.com** with one-tap Approve / Reject links (tokens stored hashed, with an expiry).
3. On approval, `status = 'approved'` and the student can log in. Every decision is written to `admin_audit`.

## Stage 2: Worker API ✅ (`src/`, `wrangler.toml`)
Cloudflare Worker `iconic-chem` → **https://iconic.listedin.org** (static app from `public/`, API under `/api`).

| Route | What it does |
|---|---|
| `POST /api/auth/register` | Creates a **pending** account and emails rid.learn@gmail.com a review link |
| `POST /api/auth/login` / `logout` | Approved users only; HttpOnly + Secure session cookie (30 days); 5 failed tries → 15-min lock |
| `GET /admin/decide?token=` | Email link → review page with Approve / Reject buttons (single use, 7-day expiry) |
| `GET /api/me`, `PATCH /api/me` | Profile, XP, streak, stars, avatar element |
| `GET /api/elements` | All 118 elements |
| `GET /api/levels` | World map with unlocks, stars and best scores |
| `GET /api/levels/:n/questions` | 5 questions **without answers** (level must be unlocked) |
| `POST /api/levels/:n/submit` | Server grading → score, stars, XP, streak, explanations, milestone reward |
| `GET /api/rewards` | Trophy room (locked rewards stay hidden) |
| `GET/POST /api/dex…` | ElementDex discoveries and favourites |
| `GET /api/mistakes` | "Fix my mistakes" review |
| `GET /api/admin/users`, `POST /api/admin/users/:id/{approve,reject,suspend,reactivate}`, `GET /api/admin/stats` | Admin |

**Scoring:** 10 XP per correct answer (4 on replays), +20 for a first 5/5, +15 for a first clear, plus a daily streak bonus (5 × streak days, capped at 50). Pass = 3/5. Stars: 3/5 = ⭐, 4/5 = ⭐⭐, 5/5 = ⭐⭐⭐.

### One-time Cloudflare setup
1. **Email Routing** on listedin.org → add **rid.learn@gmail.com** as a destination address and click the verification email.
2. Worker **iconic-chem** → Settings → Variables and secrets → add secret **`ADMIN_SETUP_KEY`** (any long random string).
3. Create the admin account once: `POST /api/admin/bootstrap` with `{ "setup_key": "...", "password": "<12+ chars>" }` (the front end will have a screen for this).

### Local development
```bash
npm install
npm run db:local          # local copy of the database
echo 'ADMIN_SETUP_KEY="local-test-setup-key"' > .dev.vars
npx wrangler dev          # http://127.0.0.1:8787
npm test                  # 40 end-to-end checks
```

## Stage 3: Mobile front end ✅ (`public/`)
Vanilla JS single-page app, phone-first, installable (Add to Home Screen).
- **Login / Request access**, pending message, and a one-time **Admin setup** screen at `/#/setup`
- **World Map**: 10 worlds × 5 levels, current level glowing, 🎁 milestone and 👑 boss markers
- **Quiz**: shuffled options, instant ✅/❌ with explanation, combo meter, haptics and sounds (mute in Me)
- **Results**: stars, XP breakdown, confetti, answer review
- **Reward reveal**: element tiles flip in, plus a **Share card** (1080×1350 PNG for IG/TikTok stories)
- **The Grid**: full periodic table, zoom, filters (O-Level focus, metals, states, categories), element card with electron-shell diagram, uses and fun fact, collected via the ElementDex
- **Trophy Room**, **Me** (rank, stats, avatar element, nickname), **Fix my mistakes**, **Admin** (approve, reject, suspend, stats, toughest questions)

UI smoke test (phone viewport, screenshots to /tmp/shots): `python3 tests/ui_smoke.py`

## Next stages
4. Deploy to `iconic.listedin.org`

Element physical data: [mendeleev](https://github.com/lmmentel/mendeleev) Python package. Uses, fun facts and questions are written for this app.
