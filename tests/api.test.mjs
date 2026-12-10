// End-to-end API test against `wrangler dev` (local D1). Run: BASE=http://127.0.0.1:8787 node tests/api.test.mjs
// Needs ADMIN_SETUP_KEY in .dev.vars. Uses the local DB only.
import { readFileSync } from "node:fs";

const BASE = process.env.BASE || "http://127.0.0.1:8787";
const SETUP = (readFileSync(".dev.vars", "utf8").match(/ADMIN_SETUP_KEY="([^"]+)"/) || [])[1];
const KEY = JSON.parse(readFileSync("data/questions.json", "utf8"));   // answer key, test-only
const answerOf = Object.fromEntries(KEY.map(q => [q.id, q.answer_index]));
let pass = 0, fail = 0;
const ok = (cond, name, extra = "") => { cond ? pass++ : fail++; console.log(`${cond ? "✓" : "✗"} ${name}${cond ? "" : "  " + extra}`); };

function client() {
  let cookie = "";
  return async (method, path, body) => {
    const r = await fetch(BASE + path, {
      method, redirect: "manual",
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
    const text = await r.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: r.status, data, headers: r.headers };
  };
}

const stamp = Date.now();
const admin = client(), stu = client(), anon = client();

// health + static
let r = await anon("GET", "/api/health"); ok(r.status === 200 && r.data.app === "ICONIC", "health");
r = await anon("GET", "/"); ok(r.status === 200 && String(r.data).includes("ICONIC"), "static page served");
r = await anon("GET", "/api/levels"); ok(r.status === 401, "levels need login");

// admin bootstrap
r = await admin("POST", "/api/admin/bootstrap", { setup_key: "wrong", password: "x".repeat(12) }); ok(r.status === 403, "bootstrap wrong key rejected");
r = await admin("POST", "/api/admin/bootstrap", { setup_key: SETUP, password: "AdminPass!2026", display_name: "Rid" });
ok(r.status === 201 || r.status === 409, "bootstrap admin", JSON.stringify(r.data));
r = await admin("POST", "/api/admin/bootstrap", { setup_key: SETUP, password: "AdminPass!2026" }); ok(r.status === 409, "second bootstrap blocked");
r = await admin("POST", "/api/auth/login", { email: "rid.learn@gmail.com", password: "AdminPass!2026" }); ok(r.status === 200 && r.data.user.role === "admin", "admin login");

// student signup -> pending
const email = `student${stamp}@example.com`;
r = await stu("POST", "/api/auth/register", { email, password: "short", display_name: "Aisyah", study_level: "Sec 4" }); ok(r.status === 400, "weak password rejected");
r = await stu("POST", "/api/auth/register", { email, password: "Chem4Life!", display_name: "Aisyah", study_level: "Sec 4", note: "Sec 4 student" });
ok(r.status === 201 && r.data.status === "pending", "register -> pending", JSON.stringify(r.data));
r = await stu("POST", "/api/auth/register", { email, password: "Chem4Life!", display_name: "Aisyah", study_level: "Sec 4" }); ok(r.status === 200, "duplicate register gives same answer");
r = await stu("POST", "/api/auth/login", { email, password: "Chem4Life!" }); ok(r.status === 403 && r.data.status === "pending", "pending cannot log in");
r = await stu("POST", "/api/auth/login", { email, password: "wrongpass1" }); ok(r.status === 401, "wrong password 401");
r = await stu("GET", "/api/admin/users"); ok(r.status === 401, "student can't reach admin");

// admin approves
r = await admin("GET", "/api/admin/users?status=pending");
const pending = (r.data.users || []).find(u => u.email === email); ok(!!pending, "admin sees pending request");
r = await admin("POST", `/api/admin/users/${pending.id}/approve`); ok(r.status === 200 && r.data.status === "approved", "admin approves");
r = await stu("POST", "/api/auth/login", { email, password: "Chem4Life!" });
ok(r.status === 200 && /HttpOnly/.test(r.headers.get("set-cookie")) && /Secure/.test(r.headers.get("set-cookie")), "approved login + secure cookie");
r = await stu("GET", "/api/admin/stats"); ok(r.status === 403, "student blocked from admin API");

// content
r = await stu("GET", "/api/elements"); ok(r.status === 200 && r.data.elements.length === 118 && r.data.elements[10].symbol === "Na" && Array.isArray(r.data.elements[0].uses), "118 elements");
r = await stu("GET", "/api/levels"); ok(r.data.levels.length === 50 && r.data.levels[0].unlocked && !r.data.levels[1].unlocked, "only level 1 unlocked");
r = await stu("GET", "/api/levels/2/questions"); ok(r.status === 403, "level 2 locked");
r = await stu("GET", "/api/levels/1/questions");
ok(r.status === 200 && r.data.questions.length === 5 && r.data.questions.every(q => q.answer_index === undefined && !("explanation" in q)), "level 1 questions without answers");
const l1 = r.data.questions;

r = await stu("POST", "/api/levels/1/check", { question_id: l1[0].id, chosen: answerOf[l1[0].id] });
ok(r.status === 200 && r.data.correct === true && typeof r.data.explanation === "string", "instant check: correct");
r = await stu("POST", "/api/levels/2/check", { question_id: 6, chosen: 0 }); ok(r.status === 403, "check on locked level blocked");

// fail first: 2/5
let answers = l1.map((q, i) => ({ question_id: q.id, chosen: i < 2 ? answerOf[q.id] : (answerOf[q.id] + 1) % 4 }));
r = await stu("POST", "/api/levels/1/submit", { answers: answers.slice(0, 3) }); ok(r.status === 400, "incomplete submission rejected");
r = await stu("POST", "/api/levels/1/submit", { answers, duration_ms: 40000 });
ok(r.data.score === 2 && !r.data.passed && r.data.reward === null && r.data.results.length === 5, "2/5 fails, no reward");
r = await stu("GET", "/api/mistakes"); ok(r.data.mistakes.length === 3, "3 mistakes logged");

// pass 5/5 -> reward BANANA
answers = l1.map(q => ({ question_id: q.id, chosen: answerOf[q.id] }));
r = await stu("POST", "/api/levels/1/submit", { answers, duration_ms: 30000 });
ok(r.data.score === 5 && r.data.stars === 3 && r.data.passed && r.data.first_clear, "5/5 passes with 3 stars");
ok(r.data.reward && r.data.reward.word === "BANANA" && r.data.reward.tiles.length === 3, "BANANA reward unlocked", JSON.stringify(r.data.reward));
ok(r.data.xp_breakdown.streak === 0 && r.data.xp_earned === 50 + 20 + 15, "xp = 50 + perfect 20 + first clear 15", JSON.stringify(r.data.xp_breakdown));
r = await stu("GET", "/api/mistakes"); ok(r.data.mistakes.length === 0, "mistakes cleared after correct answers");
r = await stu("POST", "/api/levels/1/submit", { answers });
ok(r.data.xp_earned === 20 && !r.data.first_clear && r.data.reward === null, "replay gives reduced xp, no repeat reward", JSON.stringify(r.data.xp_breakdown));

r = await stu("GET", "/api/levels"); ok(r.data.levels[1].unlocked && r.data.levels[0].stars === 3, "level 2 now unlocked");
r = await stu("GET", "/api/rewards");
ok(r.data.rewards.length === 9 && r.data.rewards[0].unlocked && r.data.rewards[1].word === undefined && r.data.rewards[1].tiles_count === 4, "trophy room: 1 unlocked, rest hidden");

// ElementDex + profile
r = await stu("POST", "/api/dex/11"); ok(r.data.new_discovery && r.data.discovered === 1, "discover sodium");
r = await stu("POST", "/api/dex/11"); ok(!r.data.new_discovery, "rediscover is idempotent");
r = await stu("PATCH", "/api/me", { avatar_element: 53, display_name: "Aisyah ⚗️" }); ok(r.status === 200, "set avatar");
r = await stu("GET", "/api/me");
ok(r.data.user.avatar_element === 53 && r.data.stats.xp === 130 && r.data.stats.streak_days === 1 && r.data.discovered === 1 && r.data.rewards === 1, "profile stats", JSON.stringify(r.data));

// admin email-link flow (GET shows page, POST acts) with a fresh request
const email2 = `student2${stamp}@example.com`;
await anon("POST", "/api/auth/register", { email: email2, password: "Chem4Life!", display_name: "Zaq", study_level: "Sec 3" });
r = await anon("GET", "/admin/decide?token=" + "0".repeat(64)); ok(String(r.data).includes("expired"), "bad decide token shows expired page");

// suspend + session revoked
r = await admin("POST", `/api/admin/users/${pending.id}/suspend`); ok(r.data.status === "suspended", "suspend student");
r = await stu("GET", "/api/me"); ok(r.status === 401, "suspended student's session revoked");

// logout
r = await admin("POST", "/api/auth/logout"); r = await admin("GET", "/api/me"); ok(r.status === 401, "logout clears session");

// throttle
const t = client();
for (let i = 0; i < 5; i++) await t("POST", "/api/auth/login", { email: "nobody@example.com", password: "bad-password" });
r = await t("POST", "/api/auth/login", { email: "nobody@example.com", password: "bad-password" }); ok(r.status === 429, "login throttled after 5 fails");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
