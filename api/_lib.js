/* Outils partagés des fonctions serveur (Vercel).
   Variables d'environnement (Vercel → Settings → Environment Variables) :
   - UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN (ou KV_REST_API_URL / KV_REST_API_TOKEN)
   - CAL_TOKENS       jetons de Miyu (séparés par des virgules)
   - CAL_DEV_TOKENS   jeton du mode test (toi)
   - VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT  notifications push
   - CALLMEBOT_PHONE / CALLMEBOT_KEY  (facultatif) WhatsApp automatique
   - CRON_SECRET      protège le rappel de 13h                                   */
import webpush from "web-push";
import { createHash } from "node:crypto";

const DB_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const DB_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

export async function redis(...cmd) {
  if (!DB_URL || !DB_TOKEN) throw new Error("db-missing");
  const r = await fetch(DB_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${DB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

export async function hgetall(key) {
  const flat = (await redis("HGETALL", key)) || [];
  const out = {};
  for (let i = 0; i < flat.length; i += 2) {
    try { out[flat[i]] = JSON.parse(flat[i + 1]); } catch { /* ignore */ }
  }
  return out;
}

const list = (name) => (process.env[name] || "").split(",").map((s) => s.trim()).filter(Boolean);

/* Badge « teaser » : utilisé avant qu'elle entre son mot de passe.
   Il ne permet que d'écrire et lire la box du jour (clé "teaser"), de te prévenir,
   et d'activer ses rappels. Rien d'autre. */
export const PUBLIC_TOKEN = createHash("sha256").update("cda-public:teaser").digest("hex");
export const PUBLIC_KEYS = ["teaser"];

/** "miyu", "dev", "public" ou null selon le jeton envoyé par le site */
export function nsFromToken(req) {
  const t = String(req.headers["x-cal-token"] || "");
  if (!t) return null;
  if (t === PUBLIC_TOKEN) return "public";
  if (list("CAL_TOKENS").includes(t)) return "miyu";
  if (list("CAL_DEV_TOKENS").includes(t)) return "dev";
  return null;
}

export function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch { return {}; }
}

let vapidReady = false;
function vapid() {
  if (vapidReady) return true;
  const { VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: sub } = process.env;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(sub || "mailto:calendrier@example.com", pub, priv);
  vapidReady = true;
  return true;
}

/** Envoie une notification push à tous les appareils d'un rôle ("miyu" ou "admin") */
export async function pushTo(role, payload) {
  if (!vapid()) return 0;
  const subs = await hgetall(`subs:${role}`);
  let ok = 0;
  await Promise.all(Object.entries(subs).map(async ([endpoint, sub]) => {
    try { await webpush.sendNotification(sub, JSON.stringify(payload), { TTL: 6 * 3600 }); ok++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await redis("HDEL", `subs:${role}`, endpoint).catch(() => {}); }
  }));
  return ok;
}

/** WhatsApp via CallMeBot (si configuré) */
export async function whatsapp(text) {
  const { CALLMEBOT_PHONE: phone, CALLMEBOT_KEY: key } = process.env;
  if (!phone || !key) return false;
  try {
    const r = await fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&apikey=${encodeURIComponent(key)}&text=${encodeURIComponent(text)}`);
    const body = await r.text();
    return r.ok && !/error|invalid|not allowed/i.test(body.slice(0, 600));
  } catch { return false; }
}