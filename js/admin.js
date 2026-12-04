/* Ton tableau de bord (mode test uniquement) : sa progression, ses réponses, le journal.
   La capsule scellée reste illisible avant sa date, même ici. */
import { redis, hgetall, nsFromToken } from "./_lib.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (nsFromToken(req) !== "dev") return res.status(401).json({ error: "unauthorized" });
  try {
    const items = await hgetall("state:miyu");
    const now = Date.now();
    for (const it of Object.values(items)) {
      const v = it && it.v;
      if (v && typeof v === "object" && v.sealedAt && v.unlockAt && now < Date.parse(v.unlockAt)) it.v = { ...v, text: "", locked: true };
    }
    const log = ((await redis("LRANGE", "log:miyu", 0, 299)) || []).map((x) => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);
    const subs = Object.keys(await hgetall("subs:miyu")).length;
    const admins = Object.keys(await hgetall("subs:admin")).length;
    res.status(200).json({ items, log, subs, admins, now });
  } catch (e) {
    res.status(503).json({ error: e.message });
  }
}