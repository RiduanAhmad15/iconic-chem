// Small helpers shared across the Worker.

export const SG_OFFSET_MS = 8 * 60 * 60 * 1000;

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SECURITY_HEADERS, ...extra },
  });
}

export function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...SECURITY_HEADERS,
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

export const err = (status, error, extra = {}) => json({ error, ...extra }, status);

export class HttpError extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}

export async function readJson(request) {
  const ct = request.headers.get("Content-Type") || "";
  if (!ct.includes("application/json")) throw new HttpError(415, "Send JSON (Content-Type: application/json)");
  const text = await request.text();
  if (text.length > 20000) throw new HttpError(413, "Request too large");
  try { return JSON.parse(text || "{}"); } catch { throw new HttpError(400, "Invalid JSON"); }
}

export function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const enc = new TextEncoder();
const toHex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
const fromHex = hex => new Uint8Array(hex.match(/../g).map(h => parseInt(h, 16)));

export function randomToken(bytes = 32) {
  const a = new Uint8Array(bytes); crypto.getRandomValues(a); return toHex(a);
}

export async function sha256(text) {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

// PBKDF2-SHA256 (Workers caps iterations at 100,000).
const PBKDF2_ITER = 100000;
export async function hashPassword(password) {
  const salt = new Uint8Array(16); crypto.getRandomValues(salt);
  const hash = await pbkdf2(password, salt, PBKDF2_ITER);
  return `pbkdf2$${PBKDF2_ITER}$${toHex(salt)}$${hash}`;
}
export async function verifyPassword(password, stored) {
  const [scheme, iter, saltHex, hashHex] = String(stored).split("$");
  if (scheme !== "pbkdf2" || !hashHex) return false;
  const got = await pbkdf2(password, fromHex(saltHex), Number(iter));
  return timingSafeEqual(got, hashHex);
}
async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return toHex(bits);
}
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Dates in Singapore time (streaks reset at SG midnight).
export function sgDate(offsetDays = 0, now = Date.now()) {
  return new Date(now + SG_OFFSET_MS + offsetDays * 86400000).toISOString().slice(0, 10);
}
export const sqlNow = () => new Date().toISOString().replace("T", " ").slice(0, 19);
export const sqlPlus = ms => new Date(Date.now() + ms).toISOString().replace("T", " ").slice(0, 19);

export function clientIpHash(request) {
  return sha256("ip:" + (request.headers.get("CF-Connecting-IP") || "local"));
}

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
