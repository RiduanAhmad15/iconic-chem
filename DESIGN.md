# ICONIC: Design Brief
**Be ICONIC. Stay IONIC.** A periodic-table learning game for Sec 3 and Sec 4 O-Level Chemistry students.

## Who we're designing for
15 to 16 year-olds in Singapore who live on TikTok, Instagram, Roblox and Genshin, and who are revising for O-Levels.
What they actually respond to:

| They love | So ICONIC does |
|---|---|
| Short, snackable sessions | Every level is **5 questions, about 60 seconds**. "One more level" is always cheap. |
| Streaks (Duolingo, Snapchat) | **Daily streak** with a 🔥 counter and a small XP bonus per day (capped, never punishing). |
| Collecting things (gacha, Pokédex) | **ElementDex**: tap a tile to "discover" an element card. Collect all 118. |
| Flexing and sharing | **Reward cards** sized for IG/TikTok stories, with element-tile wordplay (BaNaNa, CaNTiK, K-POP). |
| Dark mode and neon | Dark default, neon category colours, glassy cards, bold rounded type. |
| Instant feedback | Haptic buzz plus a sound on every tap, a combo meter for consecutive correct answers, confetti on 5/5. |
| Not being talked down to | Gen-Z voice in titles ("Shell Shock", "Displacement Tea", "Bonding Era") but **exam-accurate content**. |
| Personal identity | **"Your element" avatar**: pick an element as your profile picture. |
| Feeling smart, not punished | No lives or hearts. Wrong answers show a 1-line explanation and land in **"Fix my mistakes"** review. |

## Core loop
1. Open app → streak 🔥 and next level glowing on the **World Map** (10 worlds × 5 levels).
2. Play 5 MCQs → combo meter → result screen with ⭐ (3/4/5 correct = 1/2/3 stars, pass = 3).
3. XP and progress bar fill → **milestone levels (1, 3, 6, 9, 15, 27, 35, 45, 50) drop a reward card**.
4. Wrong answers go to review; every element mentioned links to its ElementDex card.

## Screens
1. **Login / Request access**: email, nickname, password, Sec 3/Sec 4. Status after sign-up: *"Request sent ✉️ Waiting for approval"*. Admin (rid.learn@gmail.com) gets an email with one-tap Approve / Reject.
2. **Home / World Map**: winding path of level nodes, world banners, streak, XP.
3. **Periodic Table ("The Grid")**: full 18-column table, pinch-zoom, colour plus icon per category (colour-blind safe), tactile press animation and haptics. Filter chips: *O-Level focus*, metals, groups, state at room temperature.
4. **Element card** (bottom sheet): big tile, symbol, atomic number, Ar, O-Level shell config (2,8,1) **and** spdf, group/period, melting/boiling °C, state, density, real-life uses, fun fact, "Discovered ✓".
5. **Quiz**: one question per screen, 4 big tap targets, combo meter, explanation drawer after each answer.
6. **Reward reveal**: tiles fly in one by one, flip to show the word, then the caption and a **Share** button.
7. **Trophy Room**: all 9 reward cards (locked ones are silhouettes) plus ElementDex completion %.
8. **Admin** (admin only): pending requests, approve/reject/suspend, simple stats.

## Reward wordplays (all spelled with real element symbols)
| Level | Tiles | Word | Language |
|---|---|---|---|
| 1 | Ba·Na·Na | BANANA | English |
| 3 | Ca·N·Ti·K | CANTIK (beautiful) | Malay |
| 6 | K·P·O·P | K-POP | Korean pop culture |
| 9 | Ba·Ga·U·S | BAGUS (great) | Malay |
| 15 | C·H·In·Ge·U | CHINGU 친구 (friend) | Korean |
| 27 | He·B·At | HEBAT (awesome) | Malay |
| 35 | S·Er·O·N·O·K | SERONOK (so fun) | Malay |
| 45 | Ge·Ni·U·S | GENIUS | English |
| 50 | C·H·Am·P·I·O·N | CHAMPION | English |

## Visual system
- Background `#0B0B14`, card `#151525`, text `#F5F5FF`.
- Category neon colours are in `data/config.json`; each category also has an icon so colour is never the only cue.
- Type: rounded geometric sans (e.g. *Outfit* or *Sora*) for UI, chunky monospace for symbols and numbers.
- Motion: 150 to 250 ms springs; respect `prefers-reduced-motion`.
- Logo: six tiles **I·C·O·N·I·C** with their atomic numbers (53, 6, 8, 7, 53, 6).

## Safety and privacy (students are minors)
- Collect **email, nickname and study level only**. No full name, school, photo or phone number.
- Accounts work only after admin approval; there is no public leaderboard by default.
- Passwords are hashed (PBKDF2 via WebCrypto). Session tokens are stored hashed. Login is rate-limited.
- Answers are graded on the server (answer keys are never sent to the phone before an answer).
