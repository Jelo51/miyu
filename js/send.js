/* « Je pense à toi » : tu envoies un mot, il arrive en notification sur son téléphone. */
import { redis, nsFromToken, readBody, pushTo } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  if (nsFromToken(req) !== "dev") return res.status(401).json({ ok: false });
  const { text = "", title = "" } = readBody(req);
  const body = String(text).trim().slice(0, 240);
  if (!body) return res.status(400).json({ ok: false });
  try {
    const sent = await pushTo("miyu", { title: String(title || "Un petit mot pour toi").slice(0, 60), body, url: "/", tag: "love-" + Date.now() });
    await redis("LPUSH", "sent:miyu", JSON.stringify({ t: Date.now(), text: body, sent })).catch(() => {});
    await redis("LTRIM", "sent:miyu", 0, 199).catch(() => {});
    res.status(200).json({ ok: sent > 0, sent });
  } catch (e) {
    res.status(503).json({ ok: false, error: e.message });
  }
}