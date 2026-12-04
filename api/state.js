/* Sauvegarde de la progression (cases ouvertes, réponses, capsule…)
   GET  → tout l'état ; POST { items: { clé: { v, t } } } → fusion (le plus récent gagne)
   La capsule scellée n'est jamais renvoyée en clair avant sa date d'ouverture.            */
import { redis, hgetall, nsFromToken, readBody } from "./_lib.js";

function protect(items) {
  const now = Date.now();
  for (const [k, it] of Object.entries(items)) {
    const v = it && it.v;
    if (v && typeof v === "object" && v.sealedAt && v.unlockAt && now < Date.parse(v.unlockAt)) {
      items[k] = { v: { ...v, text: "" , locked: true }, t: 0, locked: true };
    }
  }
  return items;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const ns = nsFromToken(req);
  if (!ns) return res.status(401).json({ error: "unauthorized" });
  const key = `state:${ns}`;
  try {
    if (req.method === "GET") return res.status(200).json({ items: protect(await hgetall(key)) });
    if (req.method === "POST") {
      const body = readBody(req);
      if (body.reset) {
        if (ns !== "dev") return res.status(403).json({ error: "forbidden" });
        await redis("DEL", key);
        return res.status(200).json({ ok: true });
      }
      const incoming = body.items || {};
      const current = await hgetall(key);
      const args = [];
      for (const [k, it] of Object.entries(incoming)) {
        if (!it || typeof it.t !== "number" || k.length > 80) continue;
        if (!current[k] || it.t > current[k].t) args.push(k, JSON.stringify({ v: it.v ?? null, t: it.t }));
      }
      if (args.length) await redis("HSET", key, ...args);
      return res.status(200).json({ ok: true, saved: args.length / 2 });
    }
    res.status(405).end();
  } catch (e) {
    res.status(503).json({ error: e.message });
  }
}
