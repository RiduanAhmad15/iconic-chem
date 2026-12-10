"""Builds the ICONIC data store: data/*.json + db/seed.sql
Run:  python3 scripts/build.py
"""
import json, random, re, warnings, pathlib, sys, collections
warnings.filterwarnings("ignore")
from mendeleev import element

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from element_extras import EXTRAS
import question_bank as QB

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA, DB = ROOT / "data", ROOT / "db"
DATA.mkdir(exist_ok=True); DB.mkdir(exist_ok=True)
RNG = random.Random(20261210)   # fixed seed: same output every build

# ---------------------------------------------------------------- elements
CATEGORY = {
    "Nonmetals": "Reactive non-metal", "Noble gases": "Noble gas", "Alkali metals": "Alkali metal",
    "Alkaline earth metals": "Alkaline earth metal", "Metalloids": "Metalloid", "Halogens": "Halogen",
    "Poor metals": "Post-transition metal", "Transition metals": "Transition metal",
    "Lanthanides": "Lanthanide", "Actinides": "Actinide",
}
METAL_TYPE = {"Reactive non-metal": "non-metal", "Noble gas": "non-metal", "Halogen": "non-metal",
              "Metalloid": "metalloid"}
COLOURS = {  # neon-on-dark palette, one per category (UI also shows an icon, so not colour-only)
    "Alkali metal": "#FF4D6D", "Alkaline earth metal": "#FF9F1C", "Transition metal": "#FFD23F",
    "Post-transition metal": "#7BD389", "Metalloid": "#2EC4B6", "Reactive non-metal": "#3A86FF",
    "Halogen": "#8338EC", "Noble gas": "#FF66D8", "Lanthanide": "#C77DFF", "Actinide": "#9D4EDD",
}
# Melting/boiling overrides in degC where the library has gaps or pressure-only values.
# (mp, bp, note)
MPBP_OVERRIDE = {
    "He": (None, -268.9, "Does not freeze at normal pressure"),
    "C":  (None, None, "Sublimes at about 3640 °C"),
    "P":  (44.2, 280.5, "Values for white phosphorus"),
    "As": (None, None, "Sublimes at about 615 °C"),
    "S":  (115.2, 444.6, None),
    "Se": (221.0, 685.0, None),
    "Sn": (231.9, 2602.0, None),
    "Ra": (700.0, 1737.0, None),
}
OLEVEL_FOCUS = set(range(1, 21)) | {26, 29, 30, 35, 47, 53, 79, 82, 22, 24, 28, 23, 50, 80}
GAS_DENSITY = {"H":0.0000899,"He":0.0001785,"N":0.001251,"O":0.001429,"F":0.001696,"Ne":0.0009,
               "Cl":0.003214,"Ar":0.001784,"Kr":0.003749,"Xe":0.005894,"Rn":0.00973}  # g/cm3 at 0 degC, 1 atm
SPECIAL_STATE = {"Hg": "liquid", "Br": "liquid"}

def shells_of(e):
    eps = e.ec.electrons_per_shell()
    return [eps[k] for k in "KLMNOPQ" if eps.get(k)]

def layout(z, period, group):
    if 57 <= z <= 71:  return z - 57 + 3, 9
    if 89 <= z <= 103: return z - 89 + 3, 10
    return group, period

elements = []
for z in range(1, 119):
    e = element(z)
    series = e.series.name if hasattr(e.series, "name") else str(e.series)
    cat = CATEGORY[series]
    if 57 <= z <= 71: cat = "Lanthanide"
    if 89 <= z <= 103: cat = "Actinide"
    if z in (113, 114, 115, 116):  cat = "Post-transition metal"  # predicted
    if z == 117: cat = "Halogen"
    group = None if (57 <= z <= 71 or 89 <= z <= 103) else e.group_id
    mp = round(e.melting_point - 273.15, 1) if e.melting_point else None
    bp = round(e.boiling_point - 273.15, 1) if e.boiling_point else None
    note = None
    if e.symbol in MPBP_OVERRIDE: mp, bp, note = MPBP_OVERRIDE[e.symbol]
    synthetic = z in (43, 61) or z >= 93
    if z >= 100: mp = bp = None   # only predicted values exist; don't teach guesses
    if e.symbol in SPECIAL_STATE: state = SPECIAL_STATE[e.symbol]
    elif z >= 100: state = "unknown"
    elif bp is not None and bp < 25: state = "gas"
    elif mp is not None and mp > 25: state = "solid"
    elif cat == "Noble gas": state = "gas"
    else: state = "solid"
    sh = shells_of(e)
    emoji, uses, fact = EXTRAS[e.symbol]
    name = {"Aluminum": "Aluminium", "Cesium": "Caesium"}.get(e.name, e.name)  # SG / British spelling
    uses = list(dict.fromkeys(uses))
    if uses == ["Research"]: uses = ["Scientific research only: made a few atoms at a time in particle accelerators"]
    w = e.atomic_weight
    stable_mass = not e.is_radioactive or z in (90, 91, 92)
    x, y = layout(z, e.period, group)
    valence = None
    if group in (1, 2): valence = group
    elif group and 13 <= group <= 18: valence = 2 if z == 2 else group - 10
    elements.append({
        "number": z, "symbol": e.symbol, "name": name,
        "atomic_mass": round(w, 3), "ar_rounded": 35.5 if z == 17 else round(w),
        "mass_is_estimate": not stable_mass,
        "category": cat, "metal_type": METAL_TYPE.get(cat, "metal"),
        "group": group, "period": e.period, "block": e.block,
        "electron_config": str(e.ec), "shells": sh, "shell_config": ",".join(map(str, sh)),
        "valence_electrons": valence,
        "melting_c": mp, "boiling_c": bp, "temp_note": note, "state_rtp": state,
        "density_g_cm3": GAS_DENSITY.get(e.symbol, round(e.density, 3) if (e.density and z < 100) else None),
        "discovery_year": e.discovery_year, "radioactive": bool(e.is_radioactive), "synthetic": synthetic,
        "emoji": emoji, "uses": uses, "fun_fact": fact,
        "olevel_focus": z in OLEVEL_FOCUS,
        "colour": COLOURS[cat], "grid": {"x": x, "y": y},
    })
BY_SYM = {e["symbol"]: e for e in elements}
BY_NUM = {e["number"]: e for e in elements}
FIRST20 = [BY_NUM[i] for i in range(1, 21)]

# ---------------------------------------------------------------- question helpers
def mcq(prompt, correct, wrong, explanation, topic, element=None, difficulty=1):
    opts = [str(correct)] + [str(w) for w in wrong]
    assert len(set(opts)) == 4, (prompt, opts)
    order = list(range(4)); RNG.shuffle(order)
    shuffled = [opts[i] for i in order]
    return {"prompt": prompt, "options": shuffled, "answer_index": shuffled.index(str(correct)),
            "explanation": explanation, "topic": topic, "element_number": element, "difficulty": difficulty}

def hand(bank, key, diff):
    return [mcq(q, c, w, x, QB.TOPIC_NAMES[key], None, diff) for q, c, w, x in bank]

def pick_others(pool, exclude, n=3, key=lambda e: e):
    cands = [p for p in pool if key(p) not in exclude]
    return RNG.sample(cands, n)

def q_symbol(e, pool):
    near = [p for p in pool if p["symbol"][0] == e["symbol"][0] and p is not e]
    fakes = [e["name"][:2].title(), e["name"][0] + e["name"][-1], e["name"][:3].title()]
    wrong = []
    for c in [p["symbol"] for p in near] + fakes + [p["symbol"] for p in pool]:
        if c != e["symbol"] and c not in wrong and c.lower() != e["symbol"].lower(): wrong.append(c)
        if len(wrong) == 3: break
    return mcq(f"What is the chemical symbol for {e['name']}? {e['emoji']}", e["symbol"], wrong,
               f"{e['name']} = {e['symbol']}. {e['fun_fact']}", "Names & symbols", e["number"])

def q_name(e, pool):
    wrong = [p["name"] for p in pick_others(pool, {e["number"]}, key=lambda p: p["number"])]
    return mcq(f"Which element has the symbol '{e['symbol']}'?", e["name"], wrong,
               f"{e['symbol']} is {e['name']}. {e['fun_fact']}", "Names & symbols", e["number"])

def q_number(e, pool):
    wrong = [p["name"] for p in pick_others(pool, {e["number"]}, key=lambda p: p["number"])]
    return mcq(f"Which element has atomic number {e['number']}?", e["name"], wrong,
               f"Atomic number {e['number']} means {e['number']} protons: {e['name']} ({e['symbol']}).",
               "Names & symbols", e["number"])

def q_protons(e):
    z = e["number"]; m = e["ar_rounded"] if z != 17 else 35
    wrong = list(dict.fromkeys([v for v in [m, z + 1, z - 1, m - z, z + 2] if v != z and v > 0]))[:3]
    return mcq(f"How many protons are in an atom of {e['name']}?", z, wrong,
               f"Protons = atomic number = {z}.", "Atomic structure", z)

ISOTOPES = {"H":1,"He":4,"Li":7,"Be":9,"B":11,"C":12,"N":14,"O":16,"F":19,"Ne":20,"Na":23,"Mg":24,
            "Al":27,"Si":28,"P":31,"S":32,"Ar":40,"K":39,"Ca":40}
def q_neutrons(sym):
    e = BY_SYM[sym]; A = ISOTOPES[sym]; z = e["number"]; n = A - z
    wrong = list(dict.fromkeys([v for v in [A, z, A + z, n + 1, n - 1] if v != n and v >= 0]))[:3]
    return mcq(f"How many neutrons are in {e['name']}-{A}?", n, wrong,
               f"Neutrons = mass number - protons = {A} - {z} = {n}.", "Atomic structure", z)

def q_config(e):
    wrong = [BY_NUM[i]["shell_config"] for i in (e["number"] - 1, e["number"] + 1, e["number"] + 2) if 1 <= i <= 20 and i != e["number"]]
    for fake in ["2,8,8,8", "8,2", "2,2,2", "2,7,2", "2,9"]:
        if len(wrong) < 3 and fake != e["shell_config"] and fake not in wrong: wrong.append(fake)
    return mcq(f"What is the electronic configuration of {e['name']} (atomic number {e['number']})?",
               e["shell_config"], wrong[:3],
               f"Fill shells 2, then 8, then 8: {e['shell_config']}.", "Electronic configuration", e["number"], 2)

def q_config_rev(e, pool):
    wrong = [p["name"] for p in pick_others(pool, {e["number"]}, key=lambda p: p["number"])]
    return mcq(f"Which element has the electronic configuration {e['shell_config']}?", e["name"], wrong,
               f"Add up the electrons: {e['shell_config']} = {e['number']} electrons → {e['name']}.",
               "Electronic configuration", e["number"], 2)

def q_valence(e):
    v = e["valence_electrons"]
    wrong = [x for x in [1, 2, 3, 4, 5, 6, 7, 8] if x != v]; RNG.shuffle(wrong)
    return mcq(f"How many valence (outer-shell) electrons does {e['name']} have?", v, wrong[:3],
               f"{e['name']} is {e['shell_config']}, so the outer shell has {v}.", "Electronic configuration", e["number"], 2)

def q_group(e):
    g = e["group"]
    wrong = [f"Group {x}" for x in RNG.sample([x for x in (1, 2, 13, 14, 15, 16, 17, 18) if x != g], 3)]
    return mcq(f"Which group is {e['name']} ({e['symbol']}) in?", f"Group {g}", wrong,
               f"{e['name']} is in Group {g}.", "Periodic trends", e["number"], 2)

def q_period(e):
    p = e["period"]
    wrong = [f"Period {x}" for x in RNG.sample([x for x in range(1, 8) if x != p], 3)]
    return mcq(f"Which period is {e['name']} ({e['symbol']}) in?", f"Period {p}", wrong,
               f"{e['name']} has {len(e['shells'])} occupied shell{'s' if len(e['shells']) > 1 else ''} → Period {p}.", "Periodic trends", e["number"], 2)

WHICH_PROMPTS = ["Which of these is {l}?", "Spot {l} 👀", "Only ONE of these is {l}. Which?", "Find {l} in the line-up:", "Pick out {l}:"]
_used = collections.defaultdict(set)
def q_which_is(category, label, pool, topic, diff=2):
    yes = [p for p in pool if p["category"] == category and p["number"] not in _used[category]]
    no = [p for p in pool if p["category"] != category]
    e = RNG.choice(yes); _used[category].add(e["number"])
    k = len(_used[category]) - 1
    wrong = [p["name"] for p in RNG.sample(no, 3)]
    return mcq(WHICH_PROMPTS[k % 5].format(l=label), e["name"], wrong,
               f"{e['name']} ({e['symbol']}) is {label}. {e['fun_fact']}", topic, e["number"], diff)

ION = {"Li":"Li⁺","Na":"Na⁺","K":"K⁺","Mg":"Mg²⁺","Ca":"Ca²⁺","Al":"Al³⁺","O":"O²⁻","S":"S²⁻","F":"F⁻","Cl":"Cl⁻","N":"N³⁻","Br":"Br⁻"}
def q_ion(sym):
    e = BY_SYM[sym]; right = ION[sym]
    base = sym
    variants = [base + s for s in ["⁺", "²⁺", "³⁺", "⁻", "²⁻", "³⁻"] if base + s != right]
    RNG.shuffle(variants)
    return mcq(f"What ion does {e['name']} form?", right, variants[:3],
               f"{e['name']} is in Group {e['group']}, so it forms {right} to get a full outer shell.",
               "Chemical bonding", e["number"], 2)

USE_Q = [("He","Party balloons and cooling MRI magnets"),("Ne","Glowing red-orange advertising signs"),
 ("Mg","Blinding white sparks in fireworks and flares"),("Al","Drink cans and kitchen foil"),
 ("Si","Computer chips and solar panels"),("Cl","Disinfecting swimming pools"),
 ("Ar","Filling light bulbs and shielding gas in welding"),("Ca","Main mineral in bones and teeth"),
 ("Ti","Hip implants and lightweight aircraft parts"),("Cr","Shiny plating on taps and motorbikes"),
 ("Fe","Steel for bridges and the catalyst in the Haber process"),("Cu","Electrical wiring and water pipes"),
 ("Zn","Galvanising iron to stop rust"),("Ag","The best electrical conductor; mirrors and jewellery"),
 ("Sn","Coating steel food cans"),("I","Antiseptic for cuts and testing for starch"),
 ("W","Old light bulb filaments: the highest melting point metal"),("Au","Astronaut visors and treasure that never tarnishes"),
 ("Hg","The liquid metal in old thermometers"),("Pb","Car batteries and radiation shielding"),
 ("U","Fuel for nuclear power stations"),("Am","Household smoke detectors"),
 ("Nd","Super-strong magnets in earbuds and EV motors"),("Eu","Anti-forgery glow on Euro banknotes"),
 ("Li","Rechargeable batteries in phones and EVs"),("F","Toothpaste that protects enamel"),
 ("N","Fertilisers, and freezing food super fast"),("C","Diamonds and pencil 'lead'"),
 ("Ga","A metal that melts in your hand; used in LEDs"),("Sr","Bright red colour in fireworks"),
 ("K","Fertilisers (potash) and lilac flames"),("Ba","The X-ray 'meal' that lets doctors see your gut"),
 ("Ni","The catalyst for making margarine"),("V","Its oxide is the catalyst for making sulfuric acid"),
 ("Br","The only non-metal that is liquid at room temperature"),("Pu","Power source for deep-space probes like Voyager")]
def q_use(sym, use):
    e = BY_SYM[sym]
    wrong = [BY_SYM[s]["name"] for s in RNG.sample([s for s, _ in USE_Q if s != sym], 3)]
    return mcq(f"Which element is used for this? {use}", e["name"], wrong,
               f"{e['emoji']} {e['name']} ({e['symbol']}). {e['fun_fact']}", "Real-life applications", e["number"], 2)

# ---------------------------------------------------------------- worlds & levels
WORLDS = [
 (1, "First 20 Squad", "Meet the first 20 elements"),
 (2, "Atom Anatomy", "Protons, neutrons, electrons, isotopes"),
 (3, "Shell Shock", "Electronic configuration"),
 (4, "Table Trends", "Groups, periods, metals vs non-metals"),
 (5, "Alkali Hype", "Group 1: soft, shiny, explosive"),
 (6, "Halogen Drama", "Group 17 and the chill noble gases"),
 (7, "Transition Glow-Up", "Colours, catalysts and rust"),
 (8, "Bonding Era", "Ionic, covalent and metallic bonds"),
 (9, "Chem IRL", "Elements in real life"),
 (10, "Boss Mode", "Everything, harder"),
]
P = FIRST20
w = {}
w[1] = ([q_symbol(BY_SYM[s], P) for s in ["H","He","C","N","O"]] +
        [q_name(BY_SYM[s], P) for s in ["Li","Be","B","F","Ne"]] +
        [q_symbol(BY_SYM[s], P) for s in ["Na","Mg","Al","Si","P"]] +
        [q_name(BY_SYM[s], P) for s in ["S","Cl","Ar","K","Ca"]] +
        [q_number(BY_NUM[n], P) for n in [6, 8, 11, 17, 20]])
w[2] = hand(QB.ATOM, "ATOM", 1) + [q_protons(BY_SYM[s]) for s in ["O","Na","Mg","Cl","Ca"]] + [q_neutrons(s) for s in ["C","F","Na","Al","K"]]
w[3] = hand(QB.SHELLS, "SHELLS", 2) + [q_config(BY_SYM[s]) for s in ["N","Na","S","Ar","Ca"]] + \
       [q_config_rev(BY_SYM[s], P) for s in ["O","Mg","Cl","K","Si"]] + [q_valence(BY_SYM[s]) for s in ["C","P","Al","F","Be"]]
TR = [e for e in P if e["group"]] + [BY_SYM[s] for s in ["Br","I","Fe"]]
w[4] = hand(QB.TRENDS, "TRENDS", 2) + [q_group(BY_SYM[s]) for s in ["Li","N","Si","Br","Ne"]] + [q_period(BY_SYM[s]) for s in ["K","S","I","He","Fe"]]
POOL_MAIN = [e for e in elements if e["number"] <= 56]
w[5] = hand(QB.GROUP1, "GROUP1", 2) + [q_which_is("Alkali metal", "an alkali metal (Group 1)", POOL_MAIN, "Group 1 alkali metals") for _ in range(5)]
w[6] = hand(QB.HALOGENS, "HALOGENS", 2) + [q_which_is("Halogen", "a halogen", POOL_MAIN, "Group 17 & 18") for _ in range(2)] + \
       [q_which_is("Noble gas", "a noble gas", POOL_MAIN, "Group 17 & 18") for _ in range(3)]
w[7] = hand(QB.TRANSITION, "TRANSITION", 3) + [q_which_is("Transition metal", "a transition metal", POOL_MAIN, "Transition metals") for _ in range(5)] + \
       [q_use(s, u) for s, u in USE_Q if s in ("Ti","Cr","Cu","Ag","W")]
w[8] = hand(QB.BONDING, "BONDING", 3) + [q_ion(s) for s in ["K","Ca","Al","S","N"]]
w[9] = hand(QB.REALLIFE, "REALLIFE", 2) + [q_use(s, u) for s, u in USE_Q if s not in ("Ti","Cr","Cu","Ag","W")][:20]
HEAVY = [BY_SYM[s] for s in ["Fe","Cu","Ag","Au","Pb","Sn","Hg","W","Sb","Zn","Ni","Pt","U","Br","I","Kr"]]
w[10] = hand(QB.BOSS, "BOSS", 3) + [dict(q_symbol(BY_SYM[s], HEAVY), difficulty=3) for s in ["Fe","Ag","Au","Pb","Sn","Hg","W","Sb"]] + \
        [dict(q_number(BY_SYM[s], HEAVY), difficulty=3) for s in ["Cu","Zn","Br"]] + \
        [dict(q_config(BY_SYM[s]), difficulty=3) for s in ["K","P"]] + [q_ion(s) for s in ["Li","Br"]]

LEVEL_TITLES = {
 1:["Hello, Hydrogen","Second-Row Stars","Metal Meet-Up","Squad Complete","Number Crunch"],
 2:["Tiny But Mighty","Charge It","Ion Origins","Isotope Twins","Nucleus Check"],
 3:["Shell Yeah","Octet Goals","Config Detective","Outer Shell Energy","Full-Shell Flex"],
 4:["Columns & Rows","Metal or Nah","Oxide Vibes","Group Chat","Mendeleev Mode"],
 5:["Soft Launch","Fizz Check","Lilac Flame","Down the Group","Alkali Final"],
 6:["Salt Formers","Colour Gradient","Displacement Tea","Noble & Chill","Halogen Final"],
 7:["Colour Pop","Catalyst Era","Rust Busters","Alloy Squad","Glow-Up Final"],
 8:["Give & Take","Share the Love","Formula Flex","Giant Structures","Bond Final"],
 9:["Chem in Your Phone","Glow & Spark","Metal Moments","Body & Health","IRL Final"],
 10:["Boss: Warm-Up","Boss: Latin Names","Boss: Ions","Boss: Predictions","Final Boss"],
}
REWARD_AT = {1: "banana", 3: "cantik", 6: "kpop", 9: "bagus", 15: "chingu", 27: "hebat", 35: "seronok", 45: "genius", 50: "champion"}

levels, questions = [], []
qid = 0
for wn, wname, wdesc in WORLDS:
    bank = w[wn]
    assert len(bank) == 25, (wn, len(bank))
    if wn != 1:  # world 1 is ordered on purpose; others are mixed then gently sorted by difficulty
        RNG.shuffle(bank); bank.sort(key=lambda q: q["difficulty"])
    for i in range(5):
        lvl = (wn - 1) * 5 + i + 1
        levels.append({"level": lvl, "world": wn, "world_name": wname, "world_desc": wdesc,
                       "title": LEVEL_TITLES[wn][i], "is_boss": i == 4,
                       "reward_id": REWARD_AT.get(lvl), "pass_mark": 3, "questions": 5})
        for pos, q in enumerate(bank[i * 5:(i + 1) * 5], 1):
            qid += 1
            questions.append({"id": qid, "level": lvl, "position": pos, **q})

# ---------------------------------------------------------------- rewards (wordplay)
REWARDS = [
 ("banana", 1, ["Ba","Na","Na"], "English", "BANANA", "You're going Ba-Na-Na! Level 1 cleared.", ["#FFD23F","#FF9F1C"]),
 ("cantik", 3, ["Ca","N","Ti","K"], "Malay", "Cantik = beautiful", "Cantik gila! That was clean.", ["#FF66D8","#C77DFF"]),
 ("kpop", 6, ["K","P","O","P"], "Korean pop culture", "K-POP", "Main-character energy unlocked. 🎤", ["#FF4D6D","#8338EC"]),
 ("bagus", 9, ["B","Ag","U","S"], "Malay", "Bagus = great / well done", "Bagus! Your atoms are aligned.", ["#2EC4B6","#3A86FF"]),
 ("chingu", 15, ["C","H","In","Ge","U"], "Korean", "Chingu (친구) = friend", "The elements are your chingu now. 🤝", ["#7BD389","#2EC4B6"]),
 ("hebat", 27, ["He","B","At"], "Malay", "Hebat = awesome / amazing", "Hebat siot! Halfway to legend.", ["#3A86FF","#8338EC"]),
 ("seronok", 35, ["S","Er","O","N","O","K"], "Malay", "Seronok = so much fun", "Seronok kan? Chemistry hits different.", ["#FF9F1C","#FF4D6D"]),
 ("genius", 45, ["Ge","Ni","U","S"], "English", "GENIUS", "Certified big-brain. 🧠", ["#9D4EDD","#FF66D8"]),
 ("champion", 50, ["C","H","Am","P","I","O","N"], "English", "CHAMPION", "All 50 levels. You are literally ICONIC. 👑", ["#FFD23F","#FF4D6D"]),
]
rewards = []
for rid, lvl, syms, lang, meaning, caption, grad in REWARDS:
    rewards.append({"id": rid, "level": lvl, "word": "".join(syms).upper(), "display": "".join(syms),
                    "language": lang, "meaning": meaning, "caption": caption, "gradient": grad,
                    "tiles": [{"symbol": s, "number": BY_SYM[s]["number"], "name": BY_SYM[s]["name"],
                               "colour": BY_SYM[s]["colour"]} for s in syms]})
brand = {"app": "ICONIC", "tiles": [{"symbol": s, "number": BY_SYM[s]["number"], "name": BY_SYM[s]["name"]} for s in ["I","C","O","N","I","C"]],
         "tagline": "Be ICONIC. Stay IONIC.", "admin_email": "rid.learn@gmail.com"}

config = {
    "brand": brand,
    "scoring": {"xp_per_correct": 10, "perfect_bonus": 20, "first_clear_bonus": 15,
                "stars": {"3": 5, "2": 4, "1": 3}, "pass_mark": 3, "streak_bonus_per_day": 5, "streak_bonus_cap": 50},
    "categories": COLOURS,
    "access": {"approval_required": True, "admin_email": "rid.learn@gmail.com",
               "statuses": ["pending", "approved", "rejected", "suspended"]},
}

# ---------------------------------------------------------------- write JSON
def dump(name, obj):
    (DATA / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1))
dump("elements.json", elements); dump("levels.json", levels); dump("questions.json", questions)
dump("rewards.json", rewards); dump("config.json", config)

# ---------------------------------------------------------------- seed.sql
def s(v):
    if v is None: return "NULL"
    if isinstance(v, bool): return "1" if v else "0"
    if isinstance(v, (int, float)): return repr(v)
    if isinstance(v, (list, dict)): v = json.dumps(v, ensure_ascii=False)
    return "'" + str(v).replace("'", "''") + "'"

out = ["-- ICONIC seed data (generated by scripts/build.py, do not hand-edit)",
       "DELETE FROM questions; DELETE FROM levels; DELETE FROM rewards; DELETE FROM elements;"]
for e in elements:
    out.append("INSERT INTO elements (number,symbol,name,atomic_mass,ar_rounded,mass_is_estimate,category,metal_type,grp,period,block,"
               "electron_config,shell_config,valence_electrons,melting_c,boiling_c,temp_note,state_rtp,density_g_cm3,discovery_year,"
               "radioactive,synthetic,emoji,uses_json,fun_fact,olevel_focus,colour,grid_x,grid_y) VALUES (" + ",".join(s(v) for v in [
        e["number"], e["symbol"], e["name"], e["atomic_mass"], e["ar_rounded"], e["mass_is_estimate"], e["category"], e["metal_type"],
        e["group"], e["period"], e["block"], e["electron_config"], e["shell_config"], e["valence_electrons"], e["melting_c"], e["boiling_c"],
        e["temp_note"], e["state_rtp"], e["density_g_cm3"], e["discovery_year"], e["radioactive"], e["synthetic"], e["emoji"], e["uses"],
        e["fun_fact"], e["olevel_focus"], e["colour"], e["grid"]["x"], e["grid"]["y"]]) + ");")
for r in rewards:
    out.append("INSERT INTO rewards (id,level,word,display,language,meaning,caption,gradient_json,tiles_json) VALUES (" +
               ",".join(s(v) for v in [r["id"], r["level"], r["word"], r["display"], r["language"], r["meaning"], r["caption"], r["gradient"], r["tiles"]]) + ");")
for l in levels:
    out.append("INSERT INTO levels (level,world,world_name,world_desc,title,is_boss,reward_id,pass_mark) VALUES (" +
               ",".join(s(v) for v in [l["level"], l["world"], l["world_name"], l["world_desc"], l["title"], l["is_boss"], l["reward_id"], l["pass_mark"]]) + ");")
for q in questions:
    out.append("INSERT INTO questions (id,level,position,prompt,options_json,answer_index,explanation,topic,element_number,difficulty) VALUES (" +
               ",".join(s(v) for v in [q["id"], q["level"], q["position"], q["prompt"], q["options"], q["answer_index"], q["explanation"], q["topic"], q["element_number"], q["difficulty"]]) + ");")
(DB / "seed.sql").write_text("\n".join(out) + "\n")
print(f"elements={len(elements)} levels={len(levels)} questions={len(questions)} rewards={len(rewards)}")
