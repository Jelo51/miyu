/* Te prévient sans qu'elle ait à envoyer de message :
   WhatsApp via CallMeBot (si configuré) + notification push sur ton téléphone (si abonné). */
import { redis, nsFromToken, readBody, pushTo, whatsapp } from "./_lib.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const ns = nsFromToken(req);
  if (!ns) return res.status(401).json({ sent: false });
  const { text = "", kind = "message", count } = readBody(req);
  const msg = (ns === "dev" ? "[TEST] " : "") + String(text).slice(0, 1500);
  const logNs = ns === "public" ? "miyu" : ns;
  const via = [];
  if (await whatsapp(msg)) via.push("whatsapp");
  try {
    if (await pushTo("admin", { title: "Calendrier de l'Après", body: msg.slice(0, 240), url: "/", tag: kind })) via.push("push");
  } catch { /* pas de base ou pas d'abonnement */ }
  try {
    await redis("LPUSH", `log:${logNs}`, JSON.stringify({ t: Date.now(), kind, text: msg, count: Number(count) || undefined }));
    await redis("LTRIM", `log:${logNs}`, 0, 999);
  } catch { /* journal facultatif */ }
  res.status(200).json({ sent: via.length > 0, via });
}