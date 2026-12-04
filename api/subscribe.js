/* Enregistre un téléphone pour les notifications push.
   Jeton de Miyu → rappels quotidiens ; jeton du mode test → tes notifications à toi. */
import { redis, nsFromToken, readBody } from "./_lib.js";

export default async function handler(req, res) {
  const ns = nsFromToken(req);
  if (!ns) return res.status(401).json({ ok: false });
  const role = ns === "dev" ? "admin" : "miyu";
  const { subscription } = readBody(req);
  if (!subscription || !subscription.endpoint) return res.status(400).json({ ok: false });
  try {
    if (req.method === "DELETE") await redis("HDEL", `subs:${role}`, subscription.endpoint);
    else await redis("HSET", `subs:${role}`, subscription.endpoint, JSON.stringify(subscription));
    res.status(200).json({ ok: true, role });
  } catch (e) {
    res.status(503).json({ ok: false, error: e.message });
  }
}
