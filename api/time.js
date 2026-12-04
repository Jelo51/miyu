/* Heure du serveur : empêche de débloquer les cases en avançant l'heure du téléphone */
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ now: Date.now() });
}
