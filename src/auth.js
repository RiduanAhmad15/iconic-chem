import { json, HttpError, readJson, hashPassword, verifyPassword, randomToken, sha256, sqlNow, sqlPlus,
         clientIpHash, EMAIL_RE } from "./util.js";
import { sendApprovalEmail } from "./email.js";

const SESSION_DAYS = 30;
const COOKIE = "iconic_session";
const LEVELS = ["Sec 3", "Sec 4", "Other"];

function cookieHeader(token, maxAgeSec) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

function cleanName(s) {
  return String(s || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 20);
}

// ---------- register: creates a pending account + emails the admin ----------
export async function register(request, env) {
  const b = await readJson(request);
  const email = String(b.email || "").trim().toLowerCase();
  const password = String(b.password || "");
  const display_name = cleanName(b.display_name);
  const study_level = LEVELS.includes(b.study_level) ? b.study_level : null;
  const note = String(b.note || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200);

  if (!EMAIL_RE.test(email)) throw new HttpError(400, "Please enter a valid email.");
  if (password.length < 8 || password.length > 128) throw new HttpError(400, "Password needs at least 8 characters.");
  if (display_name.length < 2) throw new HttpError(400, "Pick a nickname (2 to 20 characters).");
  if (!study_level) throw new HttpError(400, "Choose Sec 3, Sec 4 or Other.");

  // Throttle sign-ups: 5 per hour per IP.
  const ipHash = await clientIpHash(request);
  const recent = await env.DB.prepare(
    "SELECT count(*) n FROM login_attempts WHERE email='register' AND ip_hash=? AND at > datetime('now','-1 hour')"
  ).bind(ipHash).first();
  if (recent.n >= 5) throw new HttpError(429, "Too many sign-ups from this network. Try again later.");
  await env.DB.prepare("INSERT INTO login_attempts (email, ip_hash, ok) VALUES ('register', ?, 1)").bind(ipHash).run();

  const existing = await env.DB.prepare("SELECT id, status FROM users WHERE email=?").bind(email).first();
  if (existing) {
    // Same answer whether or not the account exists, so emails can't be enumerated.
    return json({ ok: true, status: "pending", message: "Request sent. You can log in once it's approved." });
  }

  const id = crypto.randomUUID();
  const token = randomToken(32);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO users (id,email,display_name,password_hash,study_level) VALUES (?,?,?,?,?)")
      .bind(id, email, display_name, await hashPassword(password), study_level),
    env.DB.prepare("INSERT INTO access_requests (user_id,note,approve_token_hash,token_expires_at) VALUES (?,?,?,?)")
      .bind(id, note || null, await sha256(token), sqlPlus(7 * 86400000)),
    env.DB.prepare("INSERT INTO user_stats (user_id) VALUES (?)").bind(id),
  ]);

  const origin = new URL(request.url).origin;
  const sent = await sendApprovalEmail(env, { user: { email, display_name, study_level }, note, token, origin });
  if (sent) {
    await env.DB.prepare("UPDATE access_requests SET admin_notified_at=datetime('now') WHERE user_id=?").bind(id).run();
  }
  return json({ ok: true, status: "pending", message: "Request sent. You can log in once it's approved." }, 201);
}

// ---------- login ----------
export async function login(request, env) {
  const b = await readJson(request);
  const email = String(b.email || "").trim().toLowerCase();
  const password = String(b.password || "");
  if (!email || !password) throw new HttpError(400, "Enter your email and password.");

  const fails = await env.DB.prepare(
    "SELECT count(*) n FROM login_attempts WHERE email=? AND ok=0 AND at > datetime('now','-15 minutes')"
  ).bind(email).first();
  if (fails.n >= 5) throw new HttpError(429, "Too many tries. Wait 15 minutes and try again.");

  const user = await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(email).first();
  const ok = user ? await verifyPassword(password, user.password_hash) : (await hashPassword("x"), false);
  const ipHash = await clientIpHash(request);
  await env.DB.prepare("INSERT INTO login_attempts (email, ip_hash, ok) VALUES (?,?,?)").bind(email, ipHash, ok ? 1 : 0).run();
  if (!ok) throw new HttpError(401, "Email or password is wrong.");

  if (user.status === "pending") throw new HttpError(403, "Your access request is still waiting for approval.", { status: "pending" });
  if (user.status === "rejected") throw new HttpError(403, "This access request was not approved.", { status: "rejected" });
  if (user.status === "suspended") throw new HttpError(403, "This account is paused. Contact the admin.", { status: "suspended" });

  const token = randomToken(32);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)")
      .bind(await sha256(token), user.id, sqlPlus(SESSION_DAYS * 86400000)),
    env.DB.prepare("UPDATE users SET last_login_at=datetime('now') WHERE id=?").bind(user.id),
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')"),
    env.DB.prepare("DELETE FROM login_attempts WHERE at < datetime('now','-2 days')"),
  ]);
  return json({ ok: true, user: publicUser(user) }, 200, { "Set-Cookie": cookieHeader(token, SESSION_DAYS * 86400) });
}

export async function logout(request, env) {
  const token = readCookie(request);
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(token)).run();
  return json({ ok: true }, 200, { "Set-Cookie": cookieHeader("", 0) });
}

// ---------- session check ----------
function readCookie(request) {
  const c = request.headers.get("Cookie") || "";
  const m = c.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  return m ? m[1] : null;
}

export async function requireUser(request, env, { admin = false } = {}) {
  const token = readCookie(request);
  if (!token) throw new HttpError(401, "Please log in.");
  const user = await env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash=? AND s.expires_at > datetime('now')`
  ).bind(await sha256(token)).first();
  if (!user) throw new HttpError(401, "Session expired. Please log in again.");
  if (user.status !== "approved") throw new HttpError(403, "Account not active.");
  if (admin && user.role !== "admin") throw new HttpError(403, "Admins only.");
  return user;
}

export function publicUser(u) {
  return { id: u.id, email: u.email, display_name: u.display_name, role: u.role, status: u.status,
           study_level: u.study_level, avatar_element: u.avatar_element, created_at: u.created_at };
}

// ---------- one-time admin bootstrap (needs the ADMIN_SETUP_KEY secret) ----------
export async function bootstrapAdmin(request, env) {
  if (!env.ADMIN_SETUP_KEY) throw new HttpError(404, "Not found");
  const b = await readJson(request);
  if (String(b.setup_key || "") !== env.ADMIN_SETUP_KEY) throw new HttpError(403, "Wrong setup key.");
  const already = await env.DB.prepare("SELECT count(*) n FROM users WHERE role='admin'").first();
  if (already.n > 0) throw new HttpError(409, "An admin already exists.");
  const email = (env.ADMIN_EMAIL || "rid.learn@gmail.com").toLowerCase();
  const password = String(b.password || "");
  if (password.length < 12) throw new HttpError(400, "Admin password needs at least 12 characters.");
  const id = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO users (id,email,display_name,password_hash,role,status,study_level,approved_at)
                    VALUES (?,?,?,?,'admin','approved','Other',?)`)
      .bind(id, email, cleanName(b.display_name) || "Admin", await hashPassword(password), sqlNow()),
    env.DB.prepare("INSERT INTO user_stats (user_id) VALUES (?)").bind(id),
    env.DB.prepare("INSERT INTO admin_audit (admin_id, action, target_id, detail) VALUES (?, 'bootstrap', ?, 'first admin created')").bind(id, id),
  ]);
  return json({ ok: true, email }, 201);
}
