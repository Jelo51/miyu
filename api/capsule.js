/* Ta capsule pour Miyu (même jour qu'elle : écriture dès le 31/12, ouverture le 14/06/2027)
   GET  : toi (mode test) → ton texte ; Miyu → seulement « scellée ou non », le texte à partir du 14/06/2027
   POST : toi uniquement → { text } enregistre le brouillon ; { text, seal: true } scelle (définitif) */
import { redis, hgetall, nsFromToken, readBody } from "./_lib.js";

const OPEN = Date.parse(process.env.CAPSULE_OPEN || "2026-12-31T00:00:00+01:00");
const UNLOCK = Date.parse(process.env.CAPSULE_UNLOCK || "2027-06-14T00:00:00+02:00");

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const ns = nsFromToken(req), now = Date.now();
  try {
    const c = await hgetall("capsule:lois");
    if (req.method === "GET") {
      const base = { sealed: !!c.sealedAt, sealedAt: c.sealedAt || null, openAt: new Date(OPEN).toISOString(), unlockAt: new Date(UNLOCK).toISOString(), canWrite: now >= OPEN };
      if (ns === "dev") return res.status(200).json({ ...base, text: c.text || "" });
      return res.status(200).json(now >= UNLOCK && c.sealedAt ? { ...base, text: c.text || "" } : base);
    }
    if (req.method === "POST") {
      if (ns !== "dev") return res.status(401).json({ error: "unauthorized" });
      if (now < OPEN) return res.status(403).json({ error: "too-early" });
      if (c.sealedAt) return res.status(409).json({ error: "sealed" });
      const { text = "", seal = false } = readBody(req);
      const t = String(text).slice(0, 20000);
      const fields = ["text", JSON.stringify(t), "updatedAt", JSON.stringify(now)];
      if (seal) { if (t.trim().length < 3) return res.status(400).json({ error: "empty" }); fields.push("sealedAt", JSON.stringify(new Date(now).toISOString())); }
      await redis("HSET", "capsule:lois", ...fields);
      return res.status(200).json({ ok: true, sealed: !!seal });
    }
    res.status(405).end();
  } catch (e) {
    res.status(503).json({ error: e.message });
  }
}