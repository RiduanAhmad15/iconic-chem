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

## Next stages
2. Worker API (auth, approval email, quiz grading, progress)
3. Mobile-first front end (World Map, The Grid, Element cards, Quiz, Reward reveal, Trophy Room, Admin)
4. Deploy to `iconic.listedin.org`

Element physical data: [mendeleev](https://github.com/lmmentel/mendeleev) Python package. Uses, fun facts and questions are written for this app.
