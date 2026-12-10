/* ICONIC front end: vanilla JS single-page app. Be ICONIC. Stay IONIC. */
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const app = $("#app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem("iconic:" + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("iconic:" + k, JSON.stringify(v)); } catch {} },
};

const S = { me: null, elements: null, byNum: {}, dex: new Set(), levels: null, filter: "all", tile: store.get("tile", 46) };

const CAT = {
  "Alkali metal": "💥", "Alkaline earth metal": "🪨", "Transition metal": "⚙️", "Post-transition metal": "🔩",
  "Metalloid": "🌗", "Reactive non-metal": "🌿", "Halogen": "🧪", "Noble gas": "👑", "Lanthanide": "✨", "Actinide": "☢️",
};
const WORLD_COLOURS = ["#3A86FF", "#FF66D8", "#2EC4B6", "#FFD23F", "#FF4D6D", "#8338EC", "#FF9F1C", "#7BD389", "#C77DFF", "#FF4D6D"];
const RANKS = [[0, "Proton Rookie"], [150, "Electron Explorer"], [400, "Isotope Idol"], [800, "Ion Influencer"],
  [1300, "Bond Boss"], [2000, "Catalyst Captain"], [2900, "Noble Legend"], [4000, "ICONIC"]];
function rank(xp) {
  let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++;
  const [lo, name] = RANKS[i], hi = RANKS[i + 1]?.[0];
  return { name, pct: hi ? Math.round(((xp - lo) / (hi - lo)) * 100) : 100, next: RANKS[i + 1]?.[1] };
}

/* ---------------- API ---------------- */
async function api(method, path, body) {
  const r = await fetch(path, {
    method, credentials: "same-origin",
    headers: body !== undefined ? { "Content-Type": "application/json" } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = {}; try { data = await r.json(); } catch {}
  if (r.status === 401 && !path.startsWith("/api/auth/")) { S.me = null; go("#/login"); throw new Error(data.error || "Please log in."); }
  if (!r.ok) { const e = new Error(data.error || "Something went wrong."); e.status = r.status; e.data = data; throw e; }
  return data;
}

/* ---------------- feedback: toast, haptics, sound, confetti ---------------- */
let toastTimer;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 2600);
}
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
let actx;
function tone(freqs, dur = 0.09, type = "sine") {
  if (store.get("mute", false)) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * dur;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.12, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 1.6);
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + dur * 1.7);
    });
  } catch {}
}
const sfx = {
  tap: () => tone([660], 0.04, "triangle"),
  right: () => { tone([660, 880], 0.08); buzz(25); },
  wrong: () => { tone([220, 180], 0.1, "sawtooth"); buzz([40, 40, 40]); },
  win: () => { tone([523, 659, 784, 1047], 0.11); buzz([30, 50, 30, 50, 80]); },
};
function confetti(ms = 2200) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("#confetti"), x = c.getContext("2d");
  c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; x.scale(devicePixelRatio, devicePixelRatio);
  const cols = ["#FF66D8", "#FFD23F", "#3A86FF", "#7BD389", "#8338EC", "#FF9F1C"];
  const ps = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight / 3, vx: (Math.random() - .5) * 14, vy: Math.random() * -14 - 4,
    s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[Math.random() * cols.length | 0] }));
  const end = performance.now() + ms;
  (function f(t) {
    x.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
    if (t < end) requestAnimationFrame(f); else x.clearRect(0, 0, innerWidth, innerHeight);
  })(performance.now());
}

/* ---------------- shared bits ---------------- */
function tileHTML(e, { cls = "", extra = "", name = false, style = "" } = {}) {
  if (!e) return "";
  return `<div class="tile ${cls}" style="--c:${e.colour};${style}" ${extra}><i>${e.number}</i><b>${esc(e.symbol)}</b>${name ? `<em>${esc(e.name)}</em>` : ""}</div>`;
}
const LOGO = [["I", 53, "#8338EC"], ["C", 6, "#3A86FF"], ["O", 8, "#3A86FF"], ["N", 7, "#3A86FF"], ["I", 53, "#8338EC"], ["C", 6, "#3A86FF"]]
  .map(([s, n, c]) => `<div class="tile" style="--c:${c}"><i>${n}</i><b>${s}</b></div>`).join("");
const stars = n => "⭐".repeat(n) + `<span style="opacity:.25">${"⭐".repeat(3 - n)}</span>`;
const loading = () => (app.innerHTML = `<div class="spin" aria-label="Loading"></div>`);

async function loadMe(force) {
  if (S.me && !force) return S.me;
  S.me = await api("GET", "/api/me");
  return S.me;
}
async function loadElements() {
  if (S.elements) return S.elements;
  const cached = store.get("elements_v1", null);
  if (cached && cached.length === 118) S.elements = cached;
  else { S.elements = (await api("GET", "/api/elements")).elements; store.set("elements_v1", S.elements); }
  S.elements.forEach(e => (S.byNum[e.number] = e));
  return S.elements;
}
async function loadDex() {
  const d = await api("GET", "/api/dex");
  S.dex = new Set(d.discovered.map(x => x.element_number));
}

function topBar() {
  const m = S.me, st = m.stats || {}, rk = rank(st.xp || 0);
  const av = S.byNum[m.user.avatar_element] || { number: 1, symbol: "H", colour: "#3A86FF" };
  return `<div class="top">
    <a href="#/me" aria-label="Profile">${tileHTML(av)}</a>
    <div class="who"><b>${esc(m.user.display_name)}</b><span class="muted small">${esc(rk.name)} · ${st.xp || 0} XP</span>
      <div class="xpbar"><div style="width:${rk.pct}%"></div></div></div>
    <span class="pill" title="Daily streak">🔥 ${st.streak_days || 0}</span>
  </div>`;
}

/* ---------------- sheet (bottom drawer) ---------------- */
function openSheet(html) {
  const sh = $("#sheet"), ov = $("#overlay");
  sh.innerHTML = `<div class="grab"></div>${html}`; sh.hidden = false; ov.hidden = false; sh.scrollTop = 0;
}
function closeSheet() { $("#sheet").hidden = true; $("#overlay").hidden = true; }
$("#overlay").addEventListener("click", closeSheet);

/* ================= AUTH ================= */
function viewLogin(mode = "login") {
  $("#nav").classList.add("hidden");
  app.innerHTML = `<div class="stack" style="padding-top:28px">
    <div class="logo">${LOGO}</div>
    <div style="text-align:center"><h1>Be ICONIC.<br>Stay IONIC.</h1>
      <p class="muted">Level up your O-Level Chemistry, one element at a time. ⚗️</p></div>
    <div class="seg" role="tablist"><button data-mode="login" class="${mode === "login" ? "on" : ""}">Log in</button>
      <button data-mode="join" class="${mode === "join" ? "on" : ""}">Request access</button></div>
    <form id="auth" class="card" autocomplete="on" novalidate>
      ${mode === "join" ? `
        <label class="f" for="dn">Nickname (shown in the app)</label><input class="in" id="dn" maxlength="20" autocomplete="nickname" required>
        <label class="f">I'm in</label><div class="chips" id="lvl">${["Sec 3", "Sec 4", "Other"].map(l => `<button type="button" class="chip" data-l="${l}">${l}</button>`).join("")}</div>` : ""}
      <label class="f" for="em">Email</label><input class="in" id="em" type="email" inputmode="email" autocomplete="email" required>
      <label class="f" for="pw">Password ${mode === "join" ? "(8+ characters)" : ""}</label>
      <input class="in" id="pw" type="password" autocomplete="${mode === "join" ? "new-password" : "current-password"}" minlength="8" required>
      ${mode === "join" ? `<label class="f" for="nt">Anything the admin should know? (optional)</label><input class="in" id="nt" maxlength="200" placeholder="e.g. Sec 4, friend of …">` : ""}
      <div class="err" id="er"></div>
      <button class="btn" type="submit">${mode === "join" ? "Send request ✉️" : "Let's go ⚡"}</button>
    </form>
    <p class="muted small" style="text-align:center">New accounts are checked by the admin before they can log in.</p>
  </div>`;
  app.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => viewLogin(b.dataset.mode));
  let level = null;
  app.querySelectorAll("#lvl .chip").forEach(c => c.onclick = () => {
    level = c.dataset.l; app.querySelectorAll("#lvl .chip").forEach(x => x.classList.toggle("on", x === c)); sfx.tap();
  });
  $("#auth").onsubmit = async ev => {
    ev.preventDefault();
    const btn = ev.submitter || $("#auth .btn"), er = $("#er"); er.textContent = ""; btn.disabled = true;
    try {
      if (mode === "join") {
        await api("POST", "/api/auth/register", { display_name: $("#dn").value, email: $("#em").value, password: $("#pw").value, study_level: level, note: $("#nt").value });
        app.innerHTML = `<div class="stack" style="text-align:center;padding-top:60px"><div style="font-size:64px">✉️</div>
          <h1>Request sent!</h1><p class="muted">The admin will review it soon. Once approved, log in with the same email and password.</p>
          <button class="btn ghost" id="back">Back to log in</button></div>`;
        $("#back").onclick = () => viewLogin("login");
      } else {
        await api("POST", "/api/auth/login", { email: $("#em").value, password: $("#pw").value });
        S.me = null; sfx.win(); go("#/map");
      }
    } catch (e) {
      er.textContent = e.data?.status === "pending" ? "⏳ Your request is still waiting for approval. Hang tight!" : e.message;
      btn.disabled = false;
    }
  };
}

function viewSetup() {
  $("#nav").classList.add("hidden");
  app.innerHTML = `<div class="stack" style="padding-top:28px"><div class="logo">${LOGO}</div>
    <h1 style="text-align:center">Admin setup</h1><p class="muted" style="text-align:center">One time only. Creates the admin login for rid.learn@gmail.com.</p>
    <form id="su" class="card" novalidate>
      <label class="f" for="sk">Setup key (ADMIN_SETUP_KEY)</label><input class="in" id="sk" type="password" autocomplete="off" required>
      <label class="f" for="dn">Admin nickname</label><input class="in" id="dn" maxlength="20" value="Rid">
      <label class="f" for="p1">New admin password (12+ characters)</label><input class="in" id="p1" type="password" autocomplete="new-password" minlength="12">
      <label class="f" for="p2">Repeat password</label><input class="in" id="p2" type="password" autocomplete="new-password">
      <div class="err" id="er"></div><button class="btn" type="submit">Create admin</button></form></div>`;
  $("#su").onsubmit = async ev => {
    ev.preventDefault(); const er = $("#er"); er.textContent = "";
    if ($("#p1").value !== $("#p2").value) return (er.textContent = "Passwords don't match.");
    try {
      const r = await api("POST", "/api/admin/bootstrap", { setup_key: $("#sk").value, display_name: $("#dn").value, password: $("#p1").value });
      toast("Admin created ✓ Log in now"); viewLogin("login"); $("#em").value = r.email;
    } catch (e) { er.textContent = e.message; }
  };
}

/* ================= WORLD MAP ================= */
async function viewMap() {
  loading();
  await Promise.all([loadMe(true), loadElements()]);
  const { levels } = await api("GET", "/api/levels"); S.levels = levels;
  const current = (levels.find(l => l.unlocked && !l.passed) || levels[levels.length - 1]).level;
  const worlds = [];
  levels.forEach(l => { (worlds[l.world - 1] ||= { n: l.world, name: l.world_name, desc: l.world_desc, levels: [] }).levels.push(l); });
  const m = S.me;
  app.innerHTML = `${topBar()}
    <div class="card glow row between"><div><b>Next up: Level ${current}</b><div class="muted small">${esc(levels[current - 1].title)} · ${esc(levels[current - 1].world_name)}</div></div>
      <a class="btn sm" href="#/play/${current}">Play ▶</a></div>
    ${m.open_mistakes ? `<a class="card row between" href="#/mistakes" style="margin-top:10px;text-decoration:none"><span>🛠️ Fix my mistakes</span><span class="pill">${m.open_mistakes}</span></a>` : ""}
    ${worlds.map(w => {
      const done = w.levels.filter(l => l.passed).length;
      return `<section class="world" style="--wc:${WORLD_COLOURS[w.n - 1]}"><small>WORLD ${w.n}</small><h2>${esc(w.name)}</h2>
        <div class="row between"><span class="muted small">${esc(w.desc)}</span><span class="pill">${done}/5</span></div></section>
        <div class="path">${w.levels.map(l => {
          const cls = l.passed ? "done" : l.level === current ? "now" : !l.unlocked ? "locked" : "";
          const icon = l.passed ? "✓" : !l.unlocked ? "🔒" : l.level;
          return `<a class="node ${cls}" ${l.unlocked ? `href="#/play/${l.level}"` : ""} id="lv${l.level}" aria-label="Level ${l.level} ${esc(l.title)}${l.unlocked ? "" : " (locked)"}">
            <span class="dot">${icon}</span><span class="t"><b>${esc(l.title)}${l.is_boss ? " 👑" : ""}${l.has_reward ? " 🎁" : ""}</b>
            <span>Level ${l.level}${l.passed ? ` · <span class="stars">${stars(l.stars)}</span>` : l.unlocked ? " · tap to play" : ""}</span></span></a>`;
        }).join("")}</div>`;
    }).join("")}`;
  setTimeout(() => $("#lv" + current)?.scrollIntoView({ block: "center", behavior: "smooth" }), 250);
}

/* ================= QUIZ ================= */
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

async function viewPlay(level) {
  $("#nav").classList.add("hidden"); loading();
  await loadElements();
  let data;
  try { data = await api("GET", `/api/levels/${level}/questions`); }
  catch (e) { toast(e.message); return go("#/map"); }
  const qs = data.questions.map(q => ({ ...q, order: shuffle([0, 1, 2, 3]) }));
  const picks = {}; let i = 0, combo = 0, bestCombo = 0; const t0 = Date.now();

  const draw = () => {
    const q = qs[i], el = q.element_number ? S.byNum[q.element_number] : null;
    app.innerHTML = `<div class="qtop"><button class="x" id="quit" aria-label="Quit">✕</button>
        <div class="bar"><div style="width:${(i / qs.length) * 100}%"></div></div><span class="combo" id="cb">${combo > 1 ? "x" + combo + "🔥" : ""}</span></div>
      <div class="muted small" style="margin-bottom:8px">Level ${level} · ${esc(data.title)}${data.is_boss ? " 👑" : ""} · Q${i + 1}/${qs.length}</div>
      <div class="qcard"><div class="topic">${esc(q.topic)}</div><h2>${esc(q.prompt)}</h2></div>
      <div id="opts">${q.order.map((oi, k) => `<button class="opt" data-oi="${oi}"><span class="k">${"ABCD"[k]}</span><span>${esc(q.options[oi])}</span></button>`).join("")}</div>
      <div id="after"></div>`;
    $("#quit").onclick = () => { if (confirm("Quit this level? Progress in this round will be lost.")) go("#/map"); };
    app.querySelectorAll(".opt").forEach(b => b.onclick = async () => {
      if (picks[q.id] !== undefined) return;
      const chosen = +b.dataset.oi; picks[q.id] = chosen;
      app.querySelectorAll(".opt").forEach(x => (x.disabled = true));
      let res;
      try { res = await api("POST", `/api/levels/${level}/check`, { question_id: q.id, chosen }); }
      catch (e) { toast(e.message); delete picks[q.id]; app.querySelectorAll(".opt").forEach(x => (x.disabled = false)); return; }
      app.querySelectorAll(".opt").forEach(x => {
        const oi = +x.dataset.oi;
        if (oi === res.correct_index) x.classList.add("right"); else if (oi === chosen) x.classList.add("wrong"); else x.classList.add("fade");
      });
      if (res.correct) { combo++; bestCombo = Math.max(bestCombo, combo); sfx.right(); } else { combo = 0; sfx.wrong(); }
      const cb = $("#cb"); cb.textContent = combo > 1 ? "x" + combo + "🔥" : ""; cb.classList.remove("pop"); void cb.offsetWidth; cb.classList.add("pop");
      const cheer = ["No cap, that's right! ✅", "Big brain energy 🧠", "Slay ✨", "Atomically accurate ⚛️", "Clean! 🫧"];
      const nope = ["Not quite. Here's the tea ☕", "Close! Learn this one 👇", "Plot twist 😅"];
      $("#after").innerHTML = `<div class="explain ${res.correct ? "" : "bad"}"><b>${(res.correct ? cheer : nope)[Math.random() * (res.correct ? 5 : 3) | 0]}</b>${esc(res.explanation)}
        ${el ? `<div style="margin-top:10px"><button class="chip" id="peek">${esc(el.symbol)} · open element card</button></div>` : ""}</div>
        <button class="btn" id="next" style="margin-top:14px">${i + 1 < qs.length ? "Next ➜" : "See results 🏁"}</button>`;
      if (el) $("#peek").onclick = () => showElement(el.number);
      $("#next").onclick = () => { i++; if (i < qs.length) draw(); else finish(); };
      $("#next").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  };

  const finish = async () => {
    loading();
    let r;
    try { r = await api("POST", `/api/levels/${level}/submit`, { answers: qs.map(q => ({ question_id: q.id, chosen: picks[q.id] })), duration_ms: Date.now() - t0 }); }
    catch (e) { toast(e.message); return go("#/map"); }
    S.me = null;
    const showResults = () => viewResults(r, qs, bestCombo);
    if (r.reward) revealReward(r.reward, showResults); else showResults();
  };
  draw();
}

function viewResults(r, qs, bestCombo) {
  const msg = r.score === 5 ? "PERFECT. Literally iconic. 👑" : r.passed ? "Level cleared! 🎉" : "So close! Try again 💪";
  app.innerHTML = `<div class="stack" style="padding-top:12px;text-align:center">
    <h1>${msg}</h1>
    <div class="big-stars">${[1, 2, 3].map(n => `<span data-n="${n}">⭐</span>`).join("")}</div>
    <div class="score">${r.score}/${r.total}</div>
    <div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><span class="pill">+${r.xp_earned} XP</span><span class="pill">🔥 ${r.streak_days} day streak</span>${bestCombo > 1 ? `<span class="pill">Best combo x${bestCombo}</span>` : ""}</div>
    <div class="card xprows" style="text-align:left">
      <div><span>Correct answers</span><b>+${r.xp_breakdown.correct}</b></div>
      ${r.xp_breakdown.perfect ? `<div><span>Perfect 5/5</span><b>+${r.xp_breakdown.perfect}</b></div>` : ""}
      ${r.xp_breakdown.first_clear ? `<div><span>First clear</span><b>+${r.xp_breakdown.first_clear}</b></div>` : ""}
      ${r.xp_breakdown.streak ? `<div><span>Daily streak bonus</span><b>+${r.xp_breakdown.streak}</b></div>` : ""}
    </div>
    ${r.passed && r.next_level_unlocked ? `<a class="btn" href="#/play/${r.next_level_unlocked}">Next level ➜</a>` : ""}
    ${!r.passed ? `<a class="btn" href="#/play/${r.level}">Try again 🔁</a>` : ""}
    <a class="btn ghost" href="#/map">Back to map</a>
    <details class="card" style="text-align:left"><summary><b>Review answers</b></summary>
      ${r.results.map((x, k) => { const q = qs.find(q => q.id === x.question_id);
        return `<div class="review ${x.correct ? "ok" : "no"}"><b>${k + 1}. ${esc(q.prompt)}</b><br>${x.correct ? "✅" : "❌"} ${esc(q.options[x.correct_index])}<br><span class="muted">${esc(x.explanation)}</span></div>`; }).join("")}
    </details></div>`;
  app.querySelectorAll(".big-stars span").forEach(s => { if (+s.dataset.n <= r.stars) setTimeout(() => { s.classList.add("on"); tone([500 + s.dataset.n * 150], .08); }, 250 * s.dataset.n); });
  if (r.passed) { sfx.win(); confetti(); }
  window.scrollTo(0, 0);
}

/* ================= REWARDS ================= */
function revealReward(rw, then) {
  const ov = document.createElement("div");
  ov.className = "reveal"; ov.style.setProperty("--g1", rw.gradient[0]);
  ov.innerHTML = `<div class="unlock">🎁 REWARD UNLOCKED · LEVEL ${rw.level}</div>
    <div class="tiles">${rw.tiles.map((t, k) => tileHTML(t, { style: `animation-delay:${0.25 + k * 0.22}s` })).join("")}</div>
    <div class="word" style="animation-delay:${0.4 + rw.tiles.length * 0.22}s">${esc(rw.display)}</div>
    <div><b>${esc(rw.meaning)}</b><div class="muted">${esc(rw.language)}</div></div>
    <p style="font-size:18px">${esc(rw.caption)}</p>
    <div style="width:min(340px,90vw)" class="stack"><button class="btn" id="share">Share card 📲</button><button class="btn ghost" id="cont">Continue</button></div>`;
  document.body.appendChild(ov);
  rw.tiles.forEach((_, k) => setTimeout(() => tone([440 + k * 90], .07, "triangle"), 250 + k * 220));
  setTimeout(() => { sfx.win(); confetti(3000); }, 400 + rw.tiles.length * 220);
  $("#share", ov).onclick = () => shareReward(rw);
  $("#cont", ov).onclick = () => { ov.remove(); then && then(); };
}

function drawRewardCard(rw) {
  const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"), g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, rw.gradient[0]); g.addColorStop(1, rw.gradient[1]); x.fillStyle = "#0B0B14"; x.fillRect(0, 0, W, H);
  x.globalAlpha = .55; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
  x.fillStyle = "#0B0B14cc"; roundRect(x, 60, 60, W - 120, H - 120, 60); x.fill();
  x.textAlign = "center"; x.fillStyle = "#FFD23F"; x.font = "800 40px Outfit, sans-serif"; x.fillText(`REWARD UNLOCKED · LEVEL ${rw.level}`, W / 2, 190);
  const n = rw.tiles.length, size = Math.min(170, (W - 220 - (n - 1) * 20) / n), total = n * size + (n - 1) * 20; let sx = (W - total) / 2;
  rw.tiles.forEach(t => {
    x.fillStyle = "#151525"; x.strokeStyle = t.colour; x.lineWidth = 6; roundRect(x, sx, 330, size, size * 1.12, size * .2); x.fill(); x.stroke();
    x.fillStyle = "#F5F5FF"; x.font = `800 ${size * .45}px "JetBrains Mono", monospace`; x.fillText(t.symbol, sx + size / 2, 330 + size * .72);
    x.font = `700 ${size * .18}px Outfit, sans-serif`; x.textAlign = "left"; x.fillText(t.number, sx + 12, 330 + size * .24); x.textAlign = "center";
    sx += size + 20;
  });
  x.fillStyle = "#F5F5FF"; x.font = `800 120px "JetBrains Mono", monospace`; x.fillText(rw.display, W / 2, 330 + size * 1.12 + 190);
  x.font = "700 52px Outfit, sans-serif"; x.fillText(rw.meaning, W / 2, 330 + size * 1.12 + 280);
  x.fillStyle = "#C9C9E3"; x.font = "400 42px Outfit, sans-serif"; wrap(x, rw.caption, W / 2, 330 + size * 1.12 + 370, W - 240, 56);
  x.fillStyle = "#FF66D8"; x.font = `800 56px "JetBrains Mono", monospace`; x.fillText("I·C·O·N·I·C", W / 2, H - 170);
  x.fillStyle = "#9A9AB8"; x.font = "600 34px Outfit, sans-serif"; x.fillText("Be ICONIC. Stay IONIC. · iconic.listedin.org", W / 2, H - 110);
  return c;
}
function roundRect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function wrap(x, text, cx, y, maxW, lh) {
  const words = String(text).split(" "); let line = "";
  words.forEach(w => { const t = line ? line + " " + w : w; if (x.measureText(t).width > maxW && line) { x.fillText(line, cx, y); line = w; y += lh; } else line = t; });
  if (line) x.fillText(line, cx, y);
}
async function shareReward(rw) {
  const canvas = drawRewardCard(rw);
  const blob = await new Promise(res => canvas.toBlob(res, "image/png"));
  const file = new File([blob], `ICONIC-${rw.id}.png`, { type: "image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: "ICONIC", text: `I unlocked ${rw.display} on ICONIC! ⚗️` });
    } else {
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast("Card saved 📸");
    }
    api("POST", `/api/rewards/${rw.id}/shared`).catch(() => {});
  } catch {}
}

async function viewTrophies() {
  loading();
  await Promise.all([loadMe(), loadElements(), loadDex()]);
  const { rewards } = await api("GET", "/api/rewards");
  const got = rewards.filter(r => r.unlocked).length;
  app.innerHTML = `${topBar()}<h1>Trophy Room 🏆</h1><p class="muted">${got}/9 wordplay cards · clear milestone levels to unlock more.</p>
    <div class="trophies">${rewards.map(r => r.unlocked
      ? `<button class="troph" data-id="${r.id}" style="--g1:${r.gradient[0]};--g2:${r.gradient[1]}"><span class="small" style="font-weight:800">LEVEL ${r.level} · ${esc(r.language)}</span>
          <div class="mini">${r.tiles.map(t => tileHTML(t)).join("")}</div><div><div class="word">${esc(r.display)}</div><div class="small">${esc(r.meaning)}</div></div></button>`
      : `<div class="troph locked"><span class="small" style="font-weight:800">LEVEL ${r.level}</span><div class="mini">${Array.from({ length: r.tiles_count }, () => `<div class="tile"><b>?</b></div>`).join("")}</div><div class="small">🔒 Clear level ${r.level}</div></div>`).join("")}</div>
    <div class="card" style="margin-top:18px"><div class="row between"><b>ElementDex</b><span class="pill">${S.dex.size}/118</span></div>
      <div class="xpbar" style="height:10px"><div style="width:${(S.dex.size / 118) * 100}%"></div></div>
      <p class="muted small">Tap elements in The Grid to collect their cards. Gotta catch all 118! ⚛️</p><a class="btn ghost" href="#/grid">Open The Grid</a></div>`;
  app.querySelectorAll(".troph[data-id]").forEach(b => b.onclick = () => revealReward(rewards.find(r => r.id === b.dataset.id)));
}

/* ================= THE GRID (periodic table) ================= */
const FILTERS = [["all", "All"], ["focus", "O-Level focus ⭐"], ["metal", "Metals"], ["non-metal", "Non-metals"], ["metalloid", "Metalloids"],
  ["gas", "Gases 💨"], ["liquid", "Liquids 💧"], ["solid", "Solids 🧱"], ["seen", "Collected ✓"], ["new", "Not yet collected"]];
function matches(e) {
  const f = S.filter;
  if (f === "all") return true; if (f === "focus") return e.olevel_focus; if (f === "seen") return S.dex.has(e.number); if (f === "new") return !S.dex.has(e.number);
  if (["metal", "non-metal", "metalloid"].includes(f)) return e.metal_type === f;
  if (["gas", "liquid", "solid"].includes(f)) return e.state_rtp === f;
  if (f.startsWith("cat:")) return e.category === f.slice(4);
  return true;
}
async function viewGrid() {
  loading();
  await Promise.all([loadMe(), loadElements(), loadDex()]);
  const cats = Object.keys(CAT);
  app.innerHTML = `${topBar()}
    <div class="row between"><div><h1>The Grid ⚛️</h1><p class="muted small" style="margin:4px 0 10px">Tap any element. <span id="dexc">${S.dex.size}</span>/118 collected.</p></div>
      <div class="row"><button class="chip" id="zo" aria-label="Zoom out">−</button><button class="chip" id="zi" aria-label="Zoom in">+</button></div></div>
    <div class="chips" id="flt">${FILTERS.map(([k, l]) => `<button class="chip ${S.filter === k ? "on" : ""}" data-f="${k}">${l}</button>`).join("")}</div>
    <div class="gridwrap" id="gw"><div class="ptable" id="pt" style="--tile:${S.tile}px"></div></div>
    <div class="legend">${cats.map(c => `<button class="chip ${S.filter === "cat:" + c ? "on" : ""}" data-f="cat:${c}" style="--c:${S.elements.find(e => e.category === c).colour}"><span class="sw"></span>${CAT[c]} ${c}</button>`).join("")}</div>
    <p class="muted small">Rows 9 and 10 are the lanthanides (57 to 71) and actinides (89 to 103). Swipe sideways to see the full table.</p>`;
  drawTable();
  app.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { S.filter = S.filter === b.dataset.f ? "all" : b.dataset.f; sfx.tap(); viewGridRefresh(); });
  $("#zi").onclick = () => setZoom(S.tile + 6); $("#zo").onclick = () => setZoom(S.tile - 6);
}
function viewGridRefresh() {
  app.querySelectorAll("[data-f]").forEach(b => b.classList.toggle("on", b.dataset.f === S.filter)); drawTable();
}
function setZoom(v) { S.tile = Math.max(34, Math.min(76, v)); store.set("tile", S.tile); $("#pt").style.setProperty("--tile", S.tile + "px"); }
function drawTable() {
  const cells = S.elements.map(e => {
    const row = e.grid_y;
    return `<button class="tile press ${matches(e) ? "" : "dim"} ${S.dex.has(e.number) ? "seen" : ""}" style="--c:${e.colour};grid-column:${e.grid_x};grid-row:${row >= 9 ? row + 1 : row}" data-z="${e.number}" aria-label="${esc(e.name)}, atomic number ${e.number}">
      <i>${e.number}</i><b>${esc(e.symbol)}</b>${S.tile >= 52 ? `<em>${esc(e.name)}</em>` : ""}</button>`;
  }).join("");
  $("#pt").innerHTML = cells + `<div class="tile" style="--c:#C77DFF;grid-column:3;grid-row:6;opacity:.5"><b style="font-size:calc(var(--tile)*.26)">57–71</b></div>`
    + `<div class="tile" style="--c:#9D4EDD;grid-column:3;grid-row:7;opacity:.5"><b style="font-size:calc(var(--tile)*.26)">89–103</b></div>`;
  $("#pt").onclick = ev => { const t = ev.target.closest("[data-z]"); if (t) { sfx.tap(); buzz(10); showElement(+t.dataset.z); } };
}

function atomSVG(e) {
  const sh = e.shell_config.split(",").map(Number), n = sh.length, R = 128, cx = 140, cy = 140, step = (R - 26) / Math.max(n, 1);
  let s = `<svg class="atom" viewBox="0 0 280 280" width="220" height="220" role="img" aria-label="Electron shells ${esc(e.shell_config)}">
    <circle cx="${cx}" cy="${cy}" r="20" fill="${e.colour}" opacity=".9"/><text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="JetBrains Mono,monospace" font-weight="800" font-size="16" fill="#0B0B14">${esc(e.symbol)}</text>`;
  sh.forEach((cnt, i) => {
    const r = 26 + step * (i + 1);
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#3a3a5a" stroke-width="1.5"/>`;
    for (let k = 0; k < cnt; k++) {
      const a = (k / cnt) * Math.PI * 2 - Math.PI / 2 + i * 0.3;
      s += `<circle cx="${(cx + r * Math.cos(a)).toFixed(1)}" cy="${(cy + r * Math.sin(a)).toFixed(1)}" r="${cnt > 18 ? 2.4 : 4}" fill="#F5F5FF"/>`;
    }
  });
  return s + "</svg>";
}
const fmtT = (v, note) => (v === null || v === undefined ? (note ? "—" : "unknown") : `${v} °C`);
async function showElement(z) {
  await loadElements();
  const e = S.byNum[z]; if (!e) return;
  const fresh = !S.dex.has(z);
  openSheet(`<div class="row" style="gap:16px">${tileHTML(e, { cls: "big", name: true })}
      <div style="flex:1;min-width:0"><h1>${esc(e.name)} ${esc(e.emoji || "")}</h1>
        <div class="muted">${CAT[e.category] || ""} ${esc(e.category)}</div>
        <div class="row" style="margin-top:8px;flex-wrap:wrap;gap:6px">${e.olevel_focus ? `<span class="badge approved">O-Level focus</span>` : ""}
          ${e.radioactive ? `<span class="badge suspended">Radioactive</span>` : ""}${e.synthetic ? `<span class="badge">Synthetic</span>` : ""}
          ${fresh ? `<span class="badge pending">NEW CARD ✨</span>` : ""}</div></div></div>
    ${atomSVG(e)}
    <p style="text-align:center;margin:0" class="muted small">Electron shells: <b style="color:var(--text);font-family:var(--mono)">${esc(e.shell_config)}</b></p>
    <div class="stats">
      <div class="stat"><span>Atomic number (protons)</span><b>${e.number}</b></div>
      <div class="stat"><span>Relative atomic mass</span><b>${e.ar_rounded}${e.mass_is_estimate ? "*" : ""}</b></div>
      <div class="stat"><span>Group · Period</span><b>${e.group ?? "f-block"} · ${e.period}</b></div>
      <div class="stat"><span>State at 25 °C</span><b>${esc(e.state_rtp)}</b></div>
      <div class="stat"><span>Melting point</span><b>${fmtT(e.melting_c, e.temp_note)}</b></div>
      <div class="stat"><span>Boiling point</span><b>${fmtT(e.boiling_c, e.temp_note)}</b></div>
      <div class="stat"><span>Valence electrons</span><b>${e.valence_electrons ?? "varies"}</b></div>
      <div class="stat"><span>Density g/cm³</span><b>${e.density_g_cm3 ?? "—"}</b></div>
    </div>
    ${e.temp_note ? `<p class="muted small">ℹ️ ${esc(e.temp_note)}</p>` : ""}
    <div class="stat" style="margin-top:8px"><span>Full electron configuration</span><b style="font-size:13px;word-break:break-word">${esc(e.electron_config)}</b></div>
    <h2 style="margin-top:18px">Real-life uses</h2><ul class="uses">${e.uses.map(u => `<li>${esc(u)}</li>`).join("")}</ul>
    <div class="card" style="margin-top:10px"><b>🤯 Fun fact</b><div>${esc(e.fun_fact)}</div></div>
    <p class="muted small">${e.discovery_year ? `Discovered ${e.discovery_year}. ` : "Known since ancient times. "}${e.mass_is_estimate ? "*Mass of the most stable isotope." : ""}</p>
    <div class="row" style="margin-top:10px"><button class="btn ghost" id="av">Make this my avatar</button><button class="btn" id="cl">Done</button></div>`);
  $("#cl").onclick = closeSheet;
  $("#av").onclick = async () => { await api("PATCH", "/api/me", { avatar_element: z }); S.me = null; toast(`${e.symbol} is your avatar now ✨`); closeSheet(); route(); };
  if (fresh) {
    try {
      const r = await api("POST", `/api/dex/${z}`); S.dex.add(z);
      if (r.new_discovery) { tone([880, 1175], .07, "triangle"); buzz(20); toast(`New card: ${e.name}! ${r.discovered}/118 collected`); }
      const t = document.querySelector(`[data-z="${z}"]`); t && t.classList.add("seen");
      const dc = $("#dexc"); if (dc) dc.textContent = S.dex.size;
    } catch {}
  }
}

/* ================= ME / MISTAKES / ADMIN ================= */
async function viewMe() {
  loading();
  await Promise.all([loadMe(true), loadElements()]);
  const m = S.me, st = m.stats, rk = rank(st.xp), acc = st.total_answered ? Math.round((st.total_correct / st.total_answered) * 100) : 0;
  app.innerHTML = `${topBar()}<h1>${esc(rk.name)}</h1><p class="muted">${rk.next ? `${rk.pct}% of the way to ${esc(rk.next)}` : "Max rank. You ARE the periodic table."}</p>
    <div class="stats">
      <div class="stat"><span>Total XP</span><b>${st.xp}</b></div><div class="stat"><span>Streak · best</span><b>🔥 ${st.streak_days} · ${st.best_streak}</b></div>
      <div class="stat"><span>Levels passed</span><b>${m.levels_passed}/50</b></div><div class="stat"><span>Stars</span><b>⭐ ${m.stars}/150</b></div>
      <div class="stat"><span>Accuracy</span><b>${acc}%</b></div><div class="stat"><span>Cards · rewards</span><b>${m.discovered}/118 · ${m.rewards}/9</b></div>
    </div>
    <div class="stack" style="margin-top:16px">
      <a class="btn ghost" href="#/mistakes">🛠️ Fix my mistakes ${m.open_mistakes ? `(${m.open_mistakes})` : ""}</a>
      <button class="btn ghost" id="pick">🧪 Change avatar element</button>
      <div class="card"><label class="f" for="nn" style="margin-top:0">Nickname</label><div class="row"><input class="in" id="nn" maxlength="20" value="${esc(m.user.display_name)}"><button class="btn sm" id="sv">Save</button></div></div>
      <button class="btn ghost" id="mute">${store.get("mute", false) ? "🔇 Sounds off" : "🔊 Sounds on"}</button>
      ${m.user.role === "admin" ? `<a class="btn" href="#/admin">🛡️ Admin</a>` : ""}
      <button class="btn ghost" id="out">Log out</button>
      <p class="muted small" style="text-align:center">ICONIC v1.0 · ${esc(m.user.study_level || "")} · ${esc(m.user.email)}</p></div>`;
  $("#sv").onclick = async () => { try { await api("PATCH", "/api/me", { display_name: $("#nn").value }); S.me = null; toast("Saved ✓"); viewMe(); } catch (e) { toast(e.message); } };
  $("#mute").onclick = () => { store.set("mute", !store.get("mute", false)); viewMe(); };
  $("#out").onclick = async () => { await api("POST", "/api/auth/logout").catch(() => {}); S.me = null; go("#/login"); };
  $("#pick").onclick = () => {
    openSheet(`<h2>Pick your element</h2><p class="muted small">Your avatar shows at the top of every screen.</p>
      <div class="avatars">${S.elements.map(e => tileHTML(e, { cls: "press", extra: `data-av="${e.number}" role="button"` })).join("")}</div>`);
    $("#sheet").onclick = async ev => {
      const t = ev.target.closest("[data-av]"); if (!t) return; $("#sheet").onclick = null;
      await api("PATCH", "/api/me", { avatar_element: +t.dataset.av }); S.me = null; closeSheet(); toast("Avatar updated ✨"); viewMe();
    };
  };
}

async function viewMistakes() {
  loading();
  const { mistakes } = await api("GET", "/api/mistakes");
  app.innerHTML = `<div class="row" style="margin-bottom:12px"><a class="x" href="#/me" style="display:grid;place-items:center;text-decoration:none">←</a><h1>Fix my mistakes 🛠️</h1></div>
    ${mistakes.length ? `<p class="muted">Read the answer, then tap "Got it". Getting it right in a level also clears it.</p>` : `<div class="empty"><div style="font-size:48px">🧼</div>No mistakes to fix. Squeaky clean!</div>`}
    ${mistakes.map(q => `<div class="card" style="margin-top:10px" id="m${q.id}"><div class="muted small">Level ${q.level} · ${esc(q.topic)} · missed ${q.wrong_count}×</div>
      <b>${esc(q.prompt)}</b><div class="review ok">✅ ${esc(q.options[q.answer_index])}<br><span class="muted">${esc(q.explanation)}</span></div>
      <div class="row" style="margin-top:10px"><button class="btn sm green" data-c="${q.id}">Got it ✓</button><a class="btn sm ghost" href="#/play/${q.level}">Replay level ${q.level}</a></div></div>`).join("")}`;
  app.querySelectorAll("[data-c]").forEach(b => b.onclick = async () => { await api("POST", `/api/mistakes/${b.dataset.c}/clear`); $("#m" + b.dataset.c).remove(); sfx.right(); });
}

async function viewAdmin(tab = "pending") {
  loading(); await loadMe();
  if (S.me.user.role !== "admin") return go("#/map");
  const [{ users }, stats] = await Promise.all([api("GET", `/api/admin/users?status=${tab}`), api("GET", "/api/admin/stats")]);
  app.innerHTML = `<div class="row" style="margin-bottom:12px"><a class="x" href="#/me" style="display:grid;place-items:center;text-decoration:none">←</a><h1>Admin 🛡️</h1></div>
    <div class="stats"><div class="stat"><span>Pending</span><b>${stats.pending}</b></div><div class="stat"><span>Approved students</span><b>${stats.approved}</b></div>
      <div class="stat"><span>Active (7 days)</span><b>${stats.active_7d}</b></div><div class="stat"><span>Attempts (24h)</span><b>${stats.attempts_24h}</b></div></div>
    <div class="chips" style="margin-top:14px">${["pending", "approved", "suspended", "rejected", "all"].map(t => `<button class="chip ${t === tab ? "on" : ""}" data-t="${t}">${t}</button>`).join("")}</div>
    <div class="adm">${users.length ? users.map(u => `<div class="card"><div class="row between"><b>${esc(u.display_name)}</b><span class="badge ${u.status}">${u.status}</span></div>
      <div class="muted small">${esc(u.email)} · ${esc(u.study_level || "")} · joined ${esc(u.created_at)} UTC</div>
      ${u.note ? `<div class="small">“${esc(u.note)}”</div>` : ""}
      ${u.status === "approved" ? `<div class="small muted">XP ${u.xp ?? 0} · level ${u.highest_level ?? 0} · 🔥 ${u.streak_days ?? 0}</div>` : ""}
      <div class="acts" style="margin-top:8px">
        ${u.status === "pending" ? `<button class="btn sm green" data-a="approve" data-u="${u.id}">Approve ✓</button><button class="btn sm ghost" data-a="reject" data-u="${u.id}">Reject</button>` : ""}
        ${u.status === "approved" ? `<button class="btn sm ghost" data-a="suspend" data-u="${u.id}">Suspend</button>` : ""}
        ${u.status === "suspended" || u.status === "rejected" ? `<button class="btn sm ghost" data-a="reactivate" data-u="${u.id}">Reactivate</button>` : ""}
      </div></div>`).join("") : `<div class="empty">Nothing here.</div>`}</div>
    ${stats.hardest_questions?.length ? `<h2 style="margin-top:20px">Toughest questions</h2>${stats.hardest_questions.map(q => `<div class="review no">L${q.level} · ${esc(q.prompt)} <b>(${q.wrong} misses)</b></div>`).join("")}` : ""}`;
  app.querySelectorAll("[data-t]").forEach(b => b.onclick = () => viewAdmin(b.dataset.t));
  app.querySelectorAll("[data-a]").forEach(b => b.onclick = async () => {
    try { await api("POST", `/api/admin/users/${b.dataset.u}/${b.dataset.a}`); toast(`${b.dataset.a} ✓`); viewAdmin(tab); } catch (e) { toast(e.message); }
  });
}

/* ================= ROUTER ================= */
function go(h) { if (location.hash === h) route(); else location.hash = h; }
async function route() {
  closeSheet(); document.querySelectorAll(".reveal").forEach(r => r.remove());
  const h = location.hash || "#/map", [, page, arg] = h.split("/");
  if (page === "login") return viewLogin(arg === "join" ? "join" : "login");
  if (page === "setup") return viewSetup();
  try { await loadMe(); } catch { return; }
  const nav = $("#nav"); nav.classList.toggle("hidden", page === "play");
  nav.querySelectorAll("a").forEach(a => a.classList.toggle("on", a.dataset.tab === page || (page === "admin" || page === "mistakes") && a.dataset.tab === "me"));
  window.scrollTo(0, 0);
  try {
    if (page === "play") return await viewPlay(+arg);
    if (page === "grid") return await viewGrid();
    if (page === "trophies") return await viewTrophies();
    if (page === "me") return await viewMe();
    if (page === "mistakes") return await viewMistakes();
    if (page === "admin") return await viewAdmin();
    return await viewMap();
  } catch (e) { if (S.me) app.innerHTML = `<div class="empty">😵 ${esc(e.message)}<br><br><button class="btn ghost sm" onclick="location.reload()">Retry</button></div>`; }
}
addEventListener("hashchange", route);
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
route();
