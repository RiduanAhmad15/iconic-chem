// ICONIC: Cloudflare Worker (API + admin approval pages). Static front end is served from /public.
import { json, err, HttpError } from "./util.js";
import { register, login, logout, requireUser, bootstrapAdmin } from "./auth.js";
import * as game from "./game.js";
import * as admin from "./admin.js";

const VERSION = "1.0.0";

async function route(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const m = request.method;
  let match;

  // Public
  if (path === "/api/health") return json({ ok: true, app: "ICONIC", version: VERSION });
  if (path === "/api/auth/register" && m === "POST") return register(request, env);
  if (path === "/api/auth/login" && m === "POST") return login(request, env);
  if (path === "/api/auth/logout" && m === "POST") return logout(request, env);
  if (path === "/api/admin/bootstrap" && m === "POST") return bootstrapAdmin(request, env);
  if (path === "/admin/decide" && m === "GET") return admin.decidePage(request, env);
  if (path === "/admin/decide" && m === "POST") return admin.decidePost(request, env);

  if (!path.startsWith("/api/")) {
    // Anything else goes to the static app (SPA fallback handled by the assets config).
    return env.ASSETS ? env.ASSETS.fetch(request) : err(404, "Not found");
  }

  // Logged-in students
  const user = await requireUser(request, env, { admin: path.startsWith("/api/admin/") });

  if (path === "/api/me" && m === "GET") return game.me(user, env);
  if (path === "/api/me" && m === "PATCH") return game.updateMe(request, user, env);
  if (path === "/api/elements" && m === "GET") return game.listElements(env);
  if (path === "/api/levels" && m === "GET") return game.listLevels(user, env);
  if ((match = path.match(/^\/api\/levels\/(\d+)\/questions$/)) && m === "GET") return game.getQuestions(user, env, +match[1]);
  if ((match = path.match(/^\/api\/levels\/(\d+)\/check$/)) && m === "POST") return game.checkAnswer(request, user, env, +match[1]);
  if ((match = path.match(/^\/api\/levels\/(\d+)\/submit$/)) && m === "POST") return game.submitLevel(request, user, env, +match[1]);
  if (path === "/api/rewards" && m === "GET") return game.listRewards(user, env);
  if ((match = path.match(/^\/api\/rewards\/([a-z]+)\/shared$/)) && m === "POST") return game.markRewardShared(user, env, match[1]);
  if (path === "/api/dex" && m === "GET") return game.listDex(user, env);
  if ((match = path.match(/^\/api\/dex\/(\d+)$/)) && m === "POST") return game.discover(user, env, +match[1]);
  if ((match = path.match(/^\/api\/dex\/(\d+)\/favourite$/)) && m === "POST") return game.favourite(request, user, env, +match[1]);
  if (path === "/api/mistakes" && m === "GET") return game.listMistakes(user, env);
  if ((match = path.match(/^\/api\/mistakes\/(\d+)\/clear$/)) && m === "POST") return game.clearMistake(user, env, +match[1]);

  // Admin
  if (path === "/api/admin/users" && m === "GET") return admin.listRequests(request, env);
  if ((match = path.match(/^\/api\/admin\/users\/([0-9a-f-]{36})\/(approve|reject|suspend|reactivate)$/)) && m === "POST")
    return admin.adminDecide(request, env, user, match[1], match[2]);
  if (path === "/api/admin/stats" && m === "GET") return admin.adminStats(env);

  return err(404, "Not found");
}

export default {
  async fetch(request, env) {
    try {
      return await route(request, env);
    } catch (e) {
      if (e instanceof HttpError) return err(e.status, e.message, e.extra);
      console.log("Unhandled error:", e && (e.stack || e.message));
      return err(500, "Something went wrong. Please try again.");
    }
  },
};
