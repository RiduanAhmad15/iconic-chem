import { json, html, HttpError, readJson, sha256, escapeHtml, sqlNow } from "./util.js";

// ---------- shared decision logic ----------
async function decide(env, userId, action, adminId) {
  const map = { approve: "approved", reject: "rejected", suspend: "suspended", reactivate: "approved" };
  const status = map[action];
  if (!status) throw new HttpError(400, "Unknown action.");
  const user = await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(userId).first();
  if (!user) throw new HttpError(404, "User not found.");
  if (user.role === "admin") throw new HttpError(400, "Admins can't be changed here.");
  const stmts = [
    env.DB.prepare(`UPDATE users SET status=?, approved_at=CASE WHEN ?='approved' THEN coalesce(approved_at, ?) ELSE approved_at END,
                    approved_by=CASE WHEN ?='approved' THEN ? ELSE approved_by END WHERE id=?`)
      .bind(status, status, sqlNow(), status, adminId, userId),
    env.DB.prepare("INSERT INTO admin_audit (admin_id, action, target_id) VALUES (?,?,?)").bind(adminId, action, userId),
  ];
  if (action === "approve" || action === "reject") {
    stmts.push(env.DB.prepare(`UPDATE access_requests SET decision=?, decided_at=datetime('now'), decided_by=?,
      approve_token_hash=NULL WHERE user_id=? AND decision IS NULL`).bind(status, adminId, userId));
  }
  if (action === "suspend" || action === "reject") {
    stmts.push(env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(userId));
  }
  await env.DB.batch(stmts);
  return { ...user, status };
}

// ---------- email link: GET shows a confirm page, POST acts (so mail scanners can't auto-approve) ----------
const page = (title, inner) => html(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} · ICONIC</title>
<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0B0B14;color:#F5F5FF;display:grid;place-items:center;min-height:100vh;padding:16px}
.card{background:#151525;border-radius:20px;padding:28px;max-width:420px;width:100%;box-shadow:0 0 40px #FF66D833}
h1{font-size:22px;margin:0 0 12px}.row{color:#C9C9E3;margin:6px 0}.btns{display:flex;gap:12px;margin-top:20px}
button{flex:1;border:0;border-radius:999px;padding:14px;font-size:16px;font-weight:700;cursor:pointer}
.ok{background:#7BD389;color:#0B0B14}.no{background:#2A2A40;color:#F5F5FF}.tiles{font-family:ui-monospace,monospace;letter-spacing:2px;color:#FF66D8;font-weight:800;margin-bottom:10px}</style>
</head><body><div class="card"><div class="tiles">I·C·O·N·I·C</div>${inner}</div></body></html>`);

async function findRequest(env, token) {
  if (!/^[a-f0-9]{64}$/.test(token || "")) return null;
  return env.DB.prepare(
    `SELECT r.*, u.email, u.display_name, u.study_level, u.status FROM access_requests r JOIN users u ON u.id=r.user_id
     WHERE r.approve_token_hash=? AND r.decision IS NULL AND r.token_expires_at > datetime('now')`
  ).bind(await sha256(token)).first();
}

export async function decidePage(request, env) {
  const token = new URL(request.url).searchParams.get("token");
  const r = await findRequest(env, token);
  if (!r) return page("Link expired", `<h1>Link expired or already used</h1><p class="row">Open the Admin tab in ICONIC to review requests.</p>`);
  return page("Review request", `<h1>Access request</h1>
    <p class="row"><b>Nickname:</b> ${escapeHtml(r.display_name)}</p><p class="row"><b>Email:</b> ${escapeHtml(r.email)}</p>
    <p class="row"><b>Level:</b> ${escapeHtml(r.study_level || "n/a")}</p><p class="row"><b>Note:</b> ${escapeHtml(r.note || "-")}</p>
    <p class="row"><b>Requested:</b> ${escapeHtml(r.requested_at)} UTC</p>
    <form method="post" action="/admin/decide"><input type="hidden" name="token" value="${escapeHtml(token)}">
    <div class="btns"><button class="ok" name="action" value="approve">Approve ✓</button>
    <button class="no" name="action" value="reject">Reject</button></div></form>`);
}

export async function decidePost(request, env) {
  const form = await request.formData();
  const token = String(form.get("token") || ""), action = String(form.get("action") || "");
  if (!["approve", "reject"].includes(action)) return page("Error", "<h1>Unknown action</h1>");
  const r = await findRequest(env, token);
  if (!r) return page("Link expired", `<h1>Link expired or already used</h1>`);
  const admin = await env.DB.prepare("SELECT id FROM users WHERE role='admin' ORDER BY created_at LIMIT 1").first();
  await decide(env, r.user_id, action, admin ? admin.id : null);
  return page("Done", action === "approve"
    ? `<h1>Approved ✓</h1><p class="row">${escapeHtml(r.display_name)} can now log in.</p>`
    : `<h1>Rejected</h1><p class="row">${escapeHtml(r.display_name)} will not get access.</p>`);
}

// ---------- admin API (session-based) ----------
export async function listRequests(request, env) {
  const status = new URL(request.url).searchParams.get("status") || "pending";
  if (!["pending", "approved", "rejected", "suspended", "all"].includes(status)) throw new HttpError(400, "Bad status.");
  const { results } = await env.DB.prepare(
    `SELECT u.id, u.email, u.display_name, u.study_level, u.status, u.created_at, u.last_login_at,
            r.note, r.admin_notified_at, s.xp, s.highest_level, s.streak_days
     FROM users u LEFT JOIN access_requests r ON r.user_id=u.id LEFT JOIN user_stats s ON s.user_id=u.id
     WHERE u.role='student' ${status === "all" ? "" : "AND u.status=?"} ORDER BY u.created_at DESC LIMIT 200`
  ).bind(...(status === "all" ? [] : [status])).all();
  return json({ users: results });
}

export async function adminDecide(request, env, admin, userId, action) {
  const u = await decide(env, userId, action, admin.id);
  return json({ ok: true, id: u.id, status: u.status });
}

export async function adminStats(env) {
  const s = await env.DB.prepare(
    `SELECT (SELECT count(*) FROM users WHERE role='student' AND status='approved') approved,
            (SELECT count(*) FROM users WHERE status='pending') pending,
            (SELECT count(*) FROM attempts) attempts,
            (SELECT count(*) FROM attempts WHERE created_at > datetime('now','-1 day')) attempts_24h,
            (SELECT count(DISTINCT user_id) FROM attempts WHERE created_at > datetime('now','-7 day')) active_7d,
            (SELECT round(avg(score),2) FROM attempts) avg_score`
  ).first();
  const { results: hardest } = await env.DB.prepare(
    `SELECT q.id, q.level, q.prompt, sum(m.wrong_count) wrong FROM mistakes m JOIN questions q ON q.id=m.question_id
     GROUP BY q.id ORDER BY wrong DESC LIMIT 5`
  ).all();
  return json({ ...s, hardest_questions: hardest });
}
