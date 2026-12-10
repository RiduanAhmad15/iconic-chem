// Admin notification email via Cloudflare Email Routing (send_email binding "ADMIN_MAIL").
// The destination (rid.learn@gmail.com) must be a verified Email Routing destination on listedin.org.
import { EmailMessage } from "cloudflare:email";
import { escapeHtml, randomToken } from "./util.js";

export async function sendApprovalEmail(env, { user, note, token, origin }) {
  if (!env.ADMIN_MAIL) {
    console.log("ADMIN_MAIL binding not configured; request saved, email skipped", user.email);
    return false;
  }
  const from = env.MAIL_FROM || "iconic@listedin.org";
  const to = env.ADMIN_EMAIL || "rid.learn@gmail.com";
  const link = `${origin}/admin/decide?token=${token}`;
  const subject = `ICONIC access request: ${asciiOnly(user.display_name)} (${user.study_level || "n/a"})`;
  const body = `<!doctype html><html><body style="font-family:Arial,sans-serif;background:#0B0B14;color:#F5F5FF;padding:24px">
  <div style="max-width:480px;margin:auto;background:#151525;border-radius:16px;padding:24px">
  <h2 style="margin-top:0">New ICONIC access request</h2>
  <p><b>Nickname:</b> ${escapeHtml(user.display_name)}<br><b>Email:</b> ${escapeHtml(user.email)}<br>
  <b>Level:</b> ${escapeHtml(user.study_level || "n/a")}<br><b>Note:</b> ${escapeHtml(note || "-")}</p>
  <p><a href="${link}" style="display:inline-block;background:#FF66D8;color:#0B0B14;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Review request</a></p>
  <p style="color:#9A9AB8;font-size:12px">The link opens a page where you choose Approve or Reject. It expires in 7 days and works once.</p>
  </div></body></html>`;

  const domain = from.split("@")[1];
  const raw = [
    `From: ICONIC <${from}>`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `Message-ID: <${randomToken(12)}@${domain}>`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=utf-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    body,
  ].join("\r\n");

  try {
    await env.ADMIN_MAIL.send(new EmailMessage(from, to, raw));
    return true;
  } catch (e) {
    console.log("Email send failed:", e && e.message);
    return false;
  }
}

const asciiOnly = s => String(s || "").replace(/[^\x20-\x7E]/g, "").slice(0, 40) || "student";
