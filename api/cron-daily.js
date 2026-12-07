/* Rappel quotidien vers 13h (heure de Paris), lancé par Vercel Cron (vercel.json) :
   - pendant le teaser : « nouvelle lettre, nouveaux essais » ;
   - pendant le calendrier : « ta case du jour est prête » (sauf si déjà ouverte) ;
   - le jour de la capsule : « ta capsule s'ouvre aujourd'hui ». */
import { hgetall, pushTo } from "./_lib.js";

const TEASER_START = process.env.CAL_TEASER_START || "2026-12-04";
const START = process.env.CAL_START || "2026-12-21";
const DAYS = Number(process.env.CAL_DAYS || 36);
const CAPSULE = process.env.CAL_CAPSULE || "2027-06-14";
const MESSAGES = [
  "Ta case du jour t'attend.",
  "Il y a quelque chose pour toi aujourd'hui.",
  "Petite pause ? Ta case est prête.",
  "Quelqu'un pense à toi. La preuve : ta case du jour.",
  "Une nouvelle case vient de s'ouvrir.",
  "Tu n'as pas encore ouvert ta case d'aujourd'hui.",
  "Ton rendez-vous du jour est arrivé.",
];
const TEASER_MESSAGES = [
  "Une nouvelle lettre est apparue.",
  "Trois nouveaux essais t'attendent.",
  "La question du jour est arrivée.",
  "Chaud ou froid ? Viens tenter ta chance.",
  "Ta série continue ? Passe faire un tour.",
];

const parisToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const diff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) return res.status(401).end();
  const today = parisToday();
  try {
    if (today === CAPSULE) {
      const sent = await pushTo("miyu", { title: "Un an aujourd'hui", body: "La capsule s'ouvre aujourd'hui : un message de Loïs t'attend.", url: "/", tag: "capsule" });
      await pushTo("admin", { title: "Un an aujourd'hui", body: "Sa capsule s'ouvre : son message t'attend dans ton tableau de bord.", url: "/", tag: "capsule" }).catch(() => 0);
      return res.status(200).json({ capsule: true, sent });
    }
    const t = diff(today, TEASER_START);
    if (t >= 0 && today < START) {
      const state = await hgetall("state:miyu");
      const visits = (state.teaser && state.teaser.v && state.teaser.v.visits) || [];
      if (visits.includes(today)) return res.status(200).json({ skipped: "déjà passée aujourd'hui" });
      const sent = await pushTo("miyu", { title: "La box du jour", body: TEASER_MESSAGES[t % TEASER_MESSAGES.length], url: "/", tag: "teaser" });
      return res.status(200).json({ teaser: t + 1, sent });
    }
    const day = diff(today, START) + 1;
    if (day < 1 || day > DAYS) return res.status(200).json({ skipped: "hors période", day });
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