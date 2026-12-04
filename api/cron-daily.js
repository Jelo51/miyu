/* Rappel quotidien vers 13h (heure de Paris) : « ta case du jour est prête ».
   Lancé par Vercel Cron (vercel.json). Pas de rappel si elle a déjà ouvert la case. */
import { hgetall, pushTo } from "./_lib.js";

const START = process.env.CAL_START || "2026-12-21";
const DAYS = Number(process.env.CAL_DAYS || 36);
const MESSAGES = [
  "Ta case du jour t'attend.",
  "Il y a quelque chose pour toi aujourd'hui.",
  "Petite pause ? Ta case est prête.",
  "Quelqu'un pense à toi. La preuve : ta case du jour.",
  "Une nouvelle case vient de s'ouvrir.",
  "Tu n'as pas encore ouvert ta case d'aujourd'hui.",
  "Ton rendez-vous du jour est arrivé.",
];

function parisToday() {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return p; // AAAA-MM-JJ
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) return res.status(401).end();
  const today = parisToday();
  const day = Math.round((Date.parse(today) - Date.parse(START)) / 864e5) + 1;
  if (day < 1 || day > DAYS) return res.status(200).json({ skipped: "hors période", day });
  try {
    const state = await hgetall("state:miyu");
    const opened = (state.opened && state.opened.v) || [];
    if (opened.includes(day)) return res.status(200).json({ skipped: "déjà ouverte", day });
    const body = day === DAYS ? "C'est le grand jour. Ta dernière case t'attend." : MESSAGES[(day - 1) % MESSAGES.length];
    const sent = await pushTo("miyu", { title: `Jour ${day}`, body, url: `/#j${day}`, tag: "daily" });
    res.status(200).json({ day, sent });
  } catch (e) {
    res.status(503).json({ error: e.message });
  }
}
