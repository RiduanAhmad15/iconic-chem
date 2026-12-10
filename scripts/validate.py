"""Validates the ICONIC data store. Run: python3 scripts/validate.py"""
import json, sqlite3, pathlib, collections
ROOT = pathlib.Path(__file__).resolve().parent.parent
L = lambda n: json.loads((ROOT / "data" / n).read_text())
els, lv, qs, rw = L("elements.json"), L("levels.json"), L("questions.json"), L("rewards.json")
errs = []
syms = {e["symbol"] for e in els}

assert [e["number"] for e in els] == list(range(1, 119))
for e in els:
    if sum(e["shells"]) != e["number"]: errs.append(f"shell sum {e['symbol']}")
    if not e["uses"]: errs.append(f"no uses {e['symbol']}")
grid = collections.Counter((e["grid"]["x"], e["grid"]["y"]) for e in els)
errs += [f"grid clash {k}" for k, v in grid.items() if v > 1]

assert len(lv) == 50 and len(qs) == 250
per = collections.Counter(q["level"] for q in qs)
errs += [f"level {l} has {per[l]} qs" for l in range(1, 51) if per[l] != 5]
seen = set()
for q in qs:
    if len(set(q["options"])) != 4: errs.append(f"dup options q{q['id']}")
    if not 0 <= q["answer_index"] < 4: errs.append(f"bad answer q{q['id']}")
    if q["prompt"] in seen: errs.append(f"duplicate prompt q{q['id']}: {q['prompt']}")
    seen.add(q["prompt"])
pos = collections.Counter(q["answer_index"] for q in qs)

for r in rw:
    if any(t["symbol"] not in syms for t in r["tiles"]): errs.append(f"bad symbol in {r['id']}")
    if "".join(t["symbol"] for t in r["tiles"]).upper() != r["word"]: errs.append(f"spelling {r['id']}")
TARGET = {"banana":"BANANA","cantik":"CANTIK","kpop":"KPOP","bagus":"BAGUS","chingu":"CHINGEU","hebat":"HEBAT",
          "seronok":"SERONOK","genius":"GENIUS","champion":"CHAMPION"}  # chingu is a deliberate near-spelling
for r in rw:
    if r["word"] != TARGET[r["id"]]: errs.append(f"reward {r['id']} spells {r['word']}, expected {TARGET[r['id']]}")
assert sorted(r["level"] for r in rw) == [1, 3, 6, 9, 15, 27, 35, 45, 50]

db = sqlite3.connect(":memory:")
db.executescript((ROOT / "db" / "schema.sql").read_text())
db.executescript((ROOT / "db" / "seed.sql").read_text())
counts = {t: db.execute(f"select count(*) from {t}").fetchone()[0] for t in ["elements", "levels", "questions", "rewards"]}
fk = db.execute("PRAGMA foreign_key_check").fetchall()
if fk: errs.append(f"FK problems {fk[:3]}")

print("SQLite load:", counts)
print("Answer position spread:", dict(sorted(pos.items())))
print("States:", collections.Counter(e["state_rtp"] for e in els))
print("Liquids:", [e["symbol"] for e in els if e["state_rtp"] == "liquid"],
      "| Gases:", [e["symbol"] for e in els if e["state_rtp"] == "gas"])
print("ERRORS:", errs or "none")
