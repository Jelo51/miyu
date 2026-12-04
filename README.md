# Calendrier de l'Après

Site statique (HTML/CSS/JS), sans compilation ni dépendance. 36 cases, du 21 décembre 2026 au 25 janvier 2027.

```
index.html            page unique
js/config.js          ← réglages : prénoms, dates, mot de passe, WhatsApp, clé de test
js/content.js         ← LE fichier à modifier : textes, liens, médias, dates des 36 cases
js/app.js             moteur (déblocage, accueil, grille, fenêtres, mode test)
js/modules/*.js       un bloc de code par type de case
js/icons.js           icônes Lucide intégrées (générées par tools/build-icons.cjs)
js/themes.js          palettes, motifs et formes qui tombent (thème du jour)
css/style.css         styles (couleurs, polices et arrondis en haut du fichier)
css/fonts.css, fonts/ polices hébergées avec le site (Gloock, Karla, Marck Script pour le manuscrit)
media/                tes photos et ton message vocal
```

## Avant le lancement (checklist)

1. **`config.js`** : ton numéro WhatsApp (`33612345678`, sans le +), ta signature (`myName`), l'heure des retrouvailles (`reunion`).
2. **`content.js`** : remplace tout ce qui porte `[à compléter]`. En mode test, le panneau liste les jours concernés et chaque case concernée affiche une icône crayon.
3. **`media/`** : ajoute les fichiers cités (`noel.jpg`, `souvenir-1.jpg`, `souvenir-2.jpg`, `lieu-1.jpg`, `7-mois.jpg`, `final.jpg`, `voeux.mp3`). Pas de photo pour une case ? Supprime la ligne `photo:`.
4. Teste chaque case en mode test, puis **Réinitialiser la progression** pour ne pas lui laisser tes essais.

## Tester (mode test)

- Tape la clé de test (`devKey` dans config.js) **à la place du mot de passe**, ou ajoute `?dev=loisdev2026` à l'adresse.
- Le panneau « Mode test » en bas à gauche permet de : choisir une date simulée (−1 j / +1 j), tout débloquer, remettre à zéro, revoir l'écran d'accueil.
- Raccourci : `?dev=loisdev2026&date=2026-12-25`. Pour quitter : `?dev=off`.
- **Page d'attente + box du jour :** jusqu'au 21/12, le teaser propose chaque jour une lettre du mot mystère, 3 essais « Que penses-tu que c'est ? » (chaud/froid) et une question. Tout se règle dans `config.js` → `teaser` (mot, mots-clés chaud/froid, questions par date, récompense de la série). **Accès test :** petit point en bas à droite → clé de test.
- **Tableau de bord :** panneau test → « Tableau de bord » : ce qu'elle devine, ses réponses, ses cases, le journal, et le bouton « Je pense à toi ».
- En local : `python3 -m http.server` dans le dossier, puis http://localhost:8000.

## Modifier une case

Chaque case est un objet dans `content.js` :

```js
{ date: "2027-01-08", type: "note", icon: "moon", title: "Juste un mot",
  text: `Premier paragraphe.

Deuxième paragraphe avec du **gras** et de l'*italique*. {nom} = son prénom, {moi} = le tien.`,
  photo: "media/photo.jpg" },
```

`icon` est le nom d'une icône Lucide (catalogue sur lucide.dev). Elle s'affiche dans le titre de la case et sur la case une fois ouverte.

`theme` habille le fond le jour de la case : `"palette/motif"` (palettes `fraise`, `cerise`, `pastel`, `vinyle` ; motifs `pois`, `noeuds`, `vichy`, `notes`, `melange`) ou `"noel"` / `"nouvel-an"`. Couleurs et motifs se règlent dans `js/themes.js`.

Changer la date d'une case suffit à la déplacer : les numéros des jours se recalculent tout seuls. Tu peux aussi changer le `type` d'une case.

| type | Ce que fait la case | Champs principaux |
|---|---|---|
| `welcome` | mot + compte à rebours + bouton festif | `text`, `afterButton` |
| `certificate` | attestation dessinée et téléchargeable (PNG) + bon | `body`, `mention`, `coupon` |
| `playlist` | lecteur intégré + message | `url` (lien Spotify, Deezer, YouTube ou Apple Music normal), `after` |
| `wordle` | mot à deviner façon Sutom | `word`, `tries`, `winText`, `loseText` |
| `scratch` | carte à gratter | `photo`, `message` |
| `challenge` | défi + bouton d'envoi | `text`, `ideas` (textes ou `{icon, text}`), `sendText` |
| `note` | mot doux ou anecdote | `text`, `photo` |
| `quiz` | QCM avec score personnalisé | `questions[{q, options, answer, comment}]` (`answer: [1, 3]` = plusieurs bonnes réponses), `results[{min, title, text}]` |
| `truefalse` | vrai/faux | `statements[{s, answer, comment}]` |
| `coupon` | bon à réclamer (rangé derrière le bouton ticket) | `coupon{icon, title, text, validity}` |
| `memory` | jeu de paires | `pairs` (noms d'icônes ou mots courts), `cols` |
| `capsule` | message scellé jusqu'à une date | `unlockDate`, `hisMessage` (ton mot, révélé le même jour) |
| `fireworks` | feux d'artifice + message vocal | `audio`, `transcript` |
| `wheel` | roue d'idées de rendez-vous | `ideas[{icon, label, text}]`, `sendText` (`{idee}`) |
| `flipcards` | cartes à retourner | `cards` (textes ou `{icon, back}`) |
| `counter` | compteur en direct depuis le 14 juin (+ `photo`, `text`) | `facts` avec `{jours}` `{semaines}` `{heures}` `{battements}` `{resteJours}` |
| `place` | lieu à découvrir + carte | `name`, `address`, `photo`, `text` |
| `poll` | sondage / « tu préfères » | `questions[{q, options, multi, other, versus}]` |
| `clue` | indice sur le 25 janvier (les précédents restent affichés) | `clue`, `clueIcon` |
| `finale` | case du retour | `text`, `coupon` |
| `bingo` | grille de 9 missions à cocher pendant les vacances | `missions` (9), `fullText` |
| `songs` | elle t'envoie ses morceaux | `count`, `min`, `sendTitle` |

**Ajouter une icône** absente de `js/icons.js` : ajoute son nom dans la liste de `tools/build-icons.cjs`, puis `npm install lucide && node tools/build-icons.cjs`.

Nouveau type de case : ajoute `CAL.modules.montype = function (root, data, ctx) { … }` dans un fichier de `js/modules/`.

## Mettre en ligne (Vercel, gratuit) : pas à pas

1. **GitHub** : crée un dépôt **privé** et envoie-y le dossier. `node_modules` et `SECRETS-A-METTRE-DANS-VERCEL.txt` sont exclus d'office (`.gitignore`).
2. **Vercel** → *Add New → Project* → importe le dépôt. Nom du projet : **`calendrier-miyu`** (l'aperçu WhatsApp pointe vers `calendrier-miyu.vercel.app` ; autre nom ⇒ change les 2 adresses `og:` dans `index.html`). Preset **Other**, aucune commande de build → *Deploy*.
3. **Base de données** : onglet *Storage* du projet → *Create Database* → **Upstash for Redis** (offre gratuite) → connecte-la au projet. Les variables de connexion s'ajoutent toutes seules.
4. **Secrets** : *Settings → Environment Variables* → ajoute chaque ligne de `SECRETS-A-METTRE-DANS-VERCEL.txt` (mets ton adresse mail dans `VAPID_SUBJECT`).
5. *Deployments* → **Redeploy** pour prendre en compte les variables.
6. **Test sur ton téléphone** : ouvre `https://calendrier-miyu.vercel.app/?dev=TA-CLÉ`, installe l'appli sur l'écran d'accueil, ouvre-la depuis l'icône, puis dans le panneau test : **Recevoir ses notifications ici**, puis **Tester**. Tu dois recevoir une notification.
7. **Rappel de 13 h** : visible dans *Settings → Cron Jobs* (bouton *Run* pour tester). L'offre gratuite le déclenche entre 13 h et 13 h 59, heure de Paris.
8. **Plus tard, WhatsApp automatique** : quand CallMeBot rouvre, récupère ta clé, ajoute `CALLMEBOT_PHONE` et `CALLMEBOT_KEY`, puis *Redeploy*.

Chaque modification poussée sur GitHub (même depuis l'éditeur web) met le site à jour en ~30 s, y compris sur son appli installée.

## Ce que fait le serveur

| Fonction | Fichier | Rôle |
|---|---|---|
| Heure fiable | `api/time.js` | Empêche de débloquer des cases en avançant l'heure du téléphone |
| Sauvegarde | `api/state.js` | Progression, réponses, bons, capsule. Retrouvés si elle change d'appareil. La capsule scellée n'est jamais renvoyée avant le 14 juin 2027 |
| Te prévenir | `api/notify.js` | Bons, sondages, bingo, ouvertures de cases… par notification push sur ton téléphone, et WhatsApp quand CallMeBot sera configuré. Sinon, le site lui propose d'envoyer le message elle-même |
| Abonnements | `api/subscribe.js` | Enregistre son téléphone (rappels) et le tien (ses notifications) |
| Rappel quotidien | `api/cron-daily.js` | Vers 13 h : « la box du jour » pendant le teaser, « ta case du jour » du 21/12 au 25/01 (si pas encore ouverte), et « ta capsule s'ouvre » le 14 juin |
| Tableau de bord | `api/admin.js` | Sa progression, ses réponses, le journal (mode test uniquement) |
| Je pense à toi | `api/send.js` | Ton mot arrive en notification sur son téléphone |

Le mode test écrit dans un espace séparé (`dev`) : tes essais ne touchent jamais sa progression. Sans serveur (aperçu, fichier local), le site fonctionne en local comme avant.

## Bon à savoir

- **Installation** : sur iPhone, l'appli de l'écran d'accueil a sa propre mémoire, séparée de Safari. La page d'attente du 20 lui explique comment l'installer avant l'ouverture. Les notifications push sur iPhone demandent l'appli installée (iOS 16.4 ou plus) ; sinon, bouton « 36 rappels dans l'agenda ».
- **Le mot de passe reste un verrou symbolique** : le contenu des cases est dans le code du site.
- **Sons** : synthétisés, coupables avec le bouton haut-parleur.
- **Capsule** : techniquement, en tant que propriétaire de la base, tu pourrais la lire. La promesse repose sur ta parole.
- Photos : vise moins de 500 Ko chacune (squoosh.app).