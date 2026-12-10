import { json, HttpError, readJson, sgDate } from "./util.js";
import { publicUser } from "./auth.js";

const SCORING = { perCorrect: 10, replayPerCorrect: 4, perfect: 20, firstClear: 15, streakPerDay: 5, streakCap: 50, passMark: 3 };
const starsFor = score => (score >= 5 ? 3 : score === 4 ? 2 : score >= 3 ? 1 : 0);
const parse = s => { try { return JSON.parse(s); } catch { return null; } };

// ---------- elements (public content, cached) ----------
export async function listElements(env) {
  const { results } = await env.DB.prepare("SELECT * FROM elements ORDER BY number").all();
  const elements = results.map(e => ({ ...e, uses: parse(e.uses_json), uses_json: undefined,
    group: e.grp, grp: undefined, mass_is_estimate: !!e.mass_is_estimate, radioactive: !!e.radioactive,
    synthetic: !!e.synthetic, olevel_focus: !!e.olevel_focus }));
  return json({ elements }, 200, { "Cache-Control": "private, max-age=3600" });
}

// ---------- me / profile ----------
export async function me(user, env) {
  const stats = await env.DB.prepare("SELECT * FROM user_stats WHERE user_id=?").bind(user.id).first();
  const counts = await env.DB.prepare(
    `SELECT (SELECT count(*) FROM element_discoveries WHERE user_id=?1) AS discovered,
            (SELECT count(*) FROM user_rewards WHERE user_id=?1) AS rewards,
            (SELECT count(*) FROM level_progress WHERE user_id=?1 AND first_passed_at IS NOT NULL) AS levels_passed,
            (SELECT coalesce(sum(stars),0) FROM level_progress WHERE user_id=?1) AS stars,
            (SELECT count(*) FROM mistakes WHERE user_id=?1 AND cleared=0) AS open_mistakes`
  ).bind(user.id).first();
  // A streak is only "alive" if the student played today or yesterday (SG time).
  const alive = stats && (stats.last_active_date === sgDate(0) || stats.last_active_date === sgDate(-1));
  return json({ user: publicUser(user), stats: { ...stats, streak_days: alive ? stats.streak_days : 0 }, ...counts });
}

export async function updateMe(request, user, env) {
  const b = await readJson(request);
  const sets = [], vals = [];
  if (b.display_name !== undefined) {
    const n = String(b.display_name).replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 20);
    if (n.length < 2) throw new HttpError(400, "Nickname needs 2 to 20 characters.");
    sets.push("display_name=?"); vals.push(n);
  }
  if (b.avatar_element !== undefined) {
    const z = Number(b.avatar_element);
    if (!Number.isInteger(z) || z < 1 || z > 118) throw new HttpError(400, "Pick an element from 1 to 118.");
    sets.push("avatar_element=?"); vals.push(z);
  }
  if (!sets.length) throw new HttpError(400, "Nothing to update.");
  await env.DB.prepare(`UPDATE users SET ${sets.join(",")} WHERE id=?`).bind(...vals, user.id).run();
  return json({ ok: true });
}

// ---------- levels / world map ----------
export async function listLevels(user, env) {
  const { results: levels } = await env.DB.prepare("SELECT * FROM levels ORDER BY level").all();
  const { results: prog } = await env.DB.prepare("SELECT * FROM level_progress WHERE user_id=?").bind(user.id).all();
  const byLevel = Object.fromEntries(prog.map(p => [p.level, p]));
  const out = levels.map(l => {
    const p = byLevel[l.level];
    const prevPassed = l.level === 1 || !!byLevel[l.level - 1]?.first_passed_at;
    return { level: l.level, world: l.world, world_name: l.world_name, world_desc: l.world_desc, title: l.title,
             is_boss: !!l.is_boss, has_reward: !!l.reward_id, pass_mark: l.pass_mark,
             unlocked: prevPassed || user.role === "admin", passed: !!p?.first_passed_at,
             best_score: p?.best_score || 0, stars: p?.stars || 0, attempts: p?.attempts || 0 };
  });
  return json({ levels: out });
}

async function assertUnlocked(user, env, level) {
  if (!Number.isInteger(level) || level < 1 || level > 50) throw new HttpError(404, "No such level.");
  if (level === 1 || user.role === "admin") return;
  const prev = await env.DB.prepare("SELECT first_passed_at FROM level_progress WHERE user_id=? AND level=?")
    .bind(user.id, level - 1).first();
  if (!prev?.first_passed_at) throw new HttpError(403, `Pass level ${level - 1} first.`);
}

// Questions WITHOUT answers.
export async function getQuestions(user, env, level) {
  await assertUnlocked(user, env, level);
  const meta = await env.DB.prepare("SELECT * FROM levels WHERE level=?").bind(level).first();
  const { results } = await env.DB.prepare(
    "SELECT id, position, prompt, options_json, topic, element_number, difficulty FROM questions WHERE level=? ORDER BY position"
  ).bind(level).all();
  return json({ level: meta.level, title: meta.title, world_name: meta.world_name, is_boss: !!meta.is_boss,
    questions: results.map(q => ({ id: q.id, position: q.position, prompt: q.prompt, options: parse(q.options_json),
      topic: q.topic, element_number: q.element_number, difficulty: q.difficulty })) });
}

// ---------- instant feedback for one answer (no progress saved; final grading happens on submit) ----------
export async function checkAnswer(request, user, env, level) {
  await assertUnlocked(user, env, level);
  const b = await readJson(request);
  const q = await env.DB.prepare("SELECT id, answer_index, explanation FROM questions WHERE id=? AND level=?")
    .bind(Number(b.question_id), level).first();
  if (!q) throw new HttpError(404, "No such question in this level.");
  const chosen = Number(b.chosen);
  return json({ question_id: q.id, correct: chosen === q.answer_index, correct_index: q.answer_index, explanation: q.explanation });
}

// ---------- grading ----------
export async function submitLevel(request, user, env, level) {
  await assertUnlocked(user, env, level);
  const b = await readJson(request);
  const answers = Array.isArray(b.answers) ? b.answers : [];
  const duration_ms = Number.isFinite(b.duration_ms) ? Math.max(0, Math.min(b.duration_ms, 3600000)) : null;

  const { results: qs } = await env.DB.prepare(
    "SELECT id, answer_index, explanation, options_json FROM questions WHERE level=? ORDER BY position"
  ).bind(level).all();
  const chosenById = new Map(answers.map(a => [Number(a.question_id), Number(a.chosen)]));
  if (qs.some(q => !chosenById.has(q.id))) throw new HttpError(400, "Answer all 5 questions before submitting.");

  const graded = qs.map(q => {
    const chosen = chosenById.get(q.id);
    return { question_id: q.id, chosen, correct_index: q.answer_index, correct: chosen === q.answer_index,
             explanation: q.explanation };
  });
  const score = graded.filter(g => g.correct).length;
  const stars = starsFor(score);
  const passed = score >= SCORING.passMark;

  const prev = await env.DB.prepare("SELECT * FROM level_progress WHERE user_id=? AND level=?").bind(user.id, level).first();
  const firstClear = passed && !prev?.first_passed_at;
  const stats = await env.DB.prepare("SELECT * FROM user_stats WHERE user_id=?").bind(user.id).first();

  // Streak (Singapore days)
  const today = sgDate(0), yesterday = sgDate(-1);
  let streak = stats.streak_days, streakBonus = 0;
  if (stats.last_active_date !== today) {
    streak = stats.last_active_date === yesterday ? stats.streak_days + 1 : 1;
    streakBonus = Math.min(streak * SCORING.streakPerDay, SCORING.streakCap);
  }
  // Replays still earn XP, but less, so grinding one easy level isn't the best strategy.
  const perCorrect = prev?.first_passed_at ? SCORING.replayPerCorrect : SCORING.perCorrect;
  const perfectBonus = score === 5 && (prev?.stars || 0) < 3 ? SCORING.perfect : 0;
  const xp = score * perCorrect + perfectBonus + (firstClear ? SCORING.firstClear : 0) + streakBonus;

  const stmts = [
    env.DB.prepare(`INSERT INTO level_progress (user_id, level, best_score, stars, attempts, first_passed_at)
      VALUES (?1, ?2, ?3, ?4, 1, ?5)
      ON CONFLICT(user_id, level) DO UPDATE SET best_score=max(best_score, ?3), stars=max(stars, ?4),
      attempts=attempts+1, first_passed_at=coalesce(first_passed_at, ?5)`)
      .bind(user.id, level, score, stars, passed ? new Date().toISOString().replace("T", " ").slice(0, 19) : null),
    env.DB.prepare("INSERT INTO attempts (user_id, level, score, answers_json, duration_ms, xp_earned) VALUES (?,?,?,?,?,?)")
      .bind(user.id, level, score, JSON.stringify(graded.map(g => ({ q: g.question_id, c: g.chosen, ok: g.correct }))), duration_ms, xp),
    env.DB.prepare(`UPDATE user_stats SET xp=xp+?1, streak_days=?2, best_streak=max(best_streak, ?2), last_active_date=?3,
      total_correct=total_correct+?4, total_answered=total_answered+?5,
      highest_level=CASE WHEN ?6 AND ?7 > highest_level THEN ?7 ELSE highest_level END WHERE user_id=?8`)
      .bind(xp, streak, today, score, qs.length, passed ? 1 : 0, level, user.id),
  ];
  for (const g of graded) {
    stmts.push(g.correct
      ? env.DB.prepare("UPDATE mistakes SET cleared=1 WHERE user_id=? AND question_id=?").bind(user.id, g.question_id)
      : env.DB.prepare(`INSERT INTO mistakes (user_id, question_id) VALUES (?,?)
          ON CONFLICT(user_id, question_id) DO UPDATE SET wrong_count=wrong_count+1, last_wrong_at=datetime('now'), cleared=0`)
          .bind(user.id, g.question_id));
  }

  // Milestone reward on first clear
  let reward = null;
  if (firstClear) {
    const r = await env.DB.prepare("SELECT r.* FROM levels l JOIN rewards r ON r.id = l.reward_id WHERE l.level=?").bind(level).first();
    if (r) {
      stmts.push(env.DB.prepare("INSERT OR IGNORE INTO user_rewards (user_id, reward_id) VALUES (?,?)").bind(user.id, r.id));
      reward = formatReward(r, true);
    }
  }
  await env.DB.batch(stmts);

  return json({ level, score, total: qs.length, stars, passed, first_clear: firstClear,
    xp_earned: xp, xp_breakdown: { correct: score * perCorrect, perfect: perfectBonus,
      first_clear: firstClear ? SCORING.firstClear : 0, streak: streakBonus },
    streak_days: streak, next_level_unlocked: passed && level < 50 ? level + 1 : null, reward, results: graded });
}

// ---------- rewards / trophy room ----------
function formatReward(r, unlocked, unlocked_at = null) {
  const base = { id: r.id, level: r.level, unlocked, unlocked_at };
  if (!unlocked) return { ...base, tiles_count: parse(r.tiles_json).length };   // silhouette only
  return { ...base, word: r.word, display: r.display, language: r.language, meaning: r.meaning, caption: r.caption,
           gradient: parse(r.gradient_json), tiles: parse(r.tiles_json) };
}
export async function listRewards(user, env) {
  const { results } = await env.DB.prepare(
    `SELECT r.*, ur.unlocked_at FROM rewards r LEFT JOIN user_rewards ur ON ur.reward_id=r.id AND ur.user_id=? ORDER BY r.level`
  ).bind(user.id).all();
  return json({ rewards: results.map(r => formatReward(r, !!r.unlocked_at, r.unlocked_at)) });
}
export async function markRewardShared(user, env, id) {
  await env.DB.prepare("UPDATE user_rewards SET shared=1 WHERE user_id=? AND reward_id=?").bind(user.id, id).run();
  return json({ ok: true });
}

// ---------- ElementDex ----------
export async function discover(user, env, z) {
  if (!Number.isInteger(z) || z < 1 || z > 118) throw new HttpError(404, "No such element.");
  const r = await env.DB.prepare("INSERT OR IGNORE INTO element_discoveries (user_id, element_number) VALUES (?,?)").bind(user.id, z).run();
  const c = await env.DB.prepare("SELECT count(*) n FROM element_discoveries WHERE user_id=?").bind(user.id).first();
  return json({ ok: true, new_discovery: r.meta.changes > 0, discovered: c.n, total: 118 });
}
export async function favourite(request, user, env, z) {
  const b = await readJson(request);
  await env.DB.prepare(`INSERT INTO element_discoveries (user_id, element_number, favourite) VALUES (?1,?2,?3)
    ON CONFLICT(user_id, element_number) DO UPDATE SET favourite=?3`).bind(user.id, z, b.favourite ? 1 : 0).run();
  return json({ ok: true });
}
export async function listDex(user, env) {
  const { results } = await env.DB.prepare(
    "SELECT element_number, first_seen_at, favourite FROM element_discoveries WHERE user_id=? ORDER BY element_number"
  ).bind(user.id).all();
  return json({ discovered: results.map(r => ({ ...r, favourite: !!r.favourite })), count: results.length, total: 118 });
}

// ---------- Fix my mistakes (review mode, answers revealed) ----------
export async function listMistakes(user, env) {
  const { results } = await env.DB.prepare(
    `SELECT q.id, q.level, q.prompt, q.options_json, q.answer_index, q.explanation, q.topic, q.element_number, m.wrong_count
     FROM mistakes m JOIN questions q ON q.id=m.question_id
     WHERE m.user_id=? AND m.cleared=0 ORDER BY m.last_wrong_at DESC LIMIT 50`
  ).bind(user.id).all();
  return json({ mistakes: results.map(q => ({ ...q, options: parse(q.options_json), options_json: undefined })) });
}
export async function clearMistake(user, env, qid) {
  await env.DB.prepare("UPDATE mistakes SET cleared=1 WHERE user_id=? AND question_id=?").bind(user.id, qid).run();
  return json({ ok: true });
}
