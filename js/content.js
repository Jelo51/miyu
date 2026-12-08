/* =====================================================================
   CALENDRIER DE L'APRÈS — CONTENU DES 36 CASES
   ---------------------------------------------------------------------
   [à compléter] = à personnaliser (en mode test, ces cases portent
                   une petite icône crayon et sont listées dans le panneau)
   Textes : *italique*, **gras**, ligne vide = nouveau paragraphe.
            {nom} = son prénom, {moi} = ton prénom (voir config.js).
   Icônes : champ `icon` = nom d'une icône Lucide présente dans js/icons.js
            (liste dans tools/build-icons.cjs, catalogue sur lucide.dev).
   Médias : mets tes fichiers dans /media et indique "media/fichier.jpg".
   Dates  : chaque case a sa date ; l'ordre et le numéro du jour se
            recalculent tout seuls si tu en déplaces une.
   Thèmes : champ `theme` = "palette/motif" ou "noel" / "nouvel-an" (voir js/themes.js)
   Types disponibles : voir README.md
   ===================================================================== */

window.CAL_CASES = [
  /* ───────────────────────────── DÉCEMBRE ───────────────────────────── */
  {
    date: "2026-12-21", type: "welcome", icon: "sparkles", theme: "cerise/pois", title: "Bienvenue dans l'Après",
    text: `Bonjour {nom},

Hier, on s'est dit à bientôt. Ça faisait **6 mois et 6 jours** qu'on s'était trouvés… et me voilà déjà en train de compter les jours.

Alors j'ai fabriqué ce petit calendrier. **36 cases, une par jour**, du 21 décembre au 25 janvier. Chaque jour, une nouvelle case s'ouvre : un mot, un jeu, un défi, un souvenir, une surprise. Les cases d'avant restent ouvertes, celles d'après restent fermées. Pas de triche possible.

Ce n'est pas un calendrier de l'Avent. C'est un calendrier de l'*Après* : pas pour attendre Noël, mais pour t'attendre, toi.`,
    countdownLabel: "Avant le 25 janvier",
    buttonLabel: "Que la fête commence",
    afterButton: `Voilà, c'est officiel : les vacances sont ouvertes. Profite de chaque jour, je m'occupe de te faire sourire au moins une fois par jour. Rendez-vous demain.`,
  },
  {
    date: "2026-12-22", type: "certificate", icon: "graduation-cap", theme: "vinyle/noeuds", title: "Stage : terminé !",
    intro: `Dernier jour de stage ! Tu as tenu, tu as appris, tu as assuré. Le jury (moi) s'est réuni en urgence et a rendu son verdict. Voici ton attestation officielle-pas-du-tout-officielle.`,
    certTitle: "Attestation de fin de stage",
    recipient: "Honorable {nom}",
    body: "Pour avoir traversé son stage chez Dom Pérignon avec un sang-froid remarquable : entre cartons à déplacer, blagues lourdes des co-stagiaires, Sylvie et ses décibels, la jalousie bien cachée de Clémence et l'équilibre pro/perso. Un sans-faute de calme et d'élégance jusqu'au bout.",
    mention: "Félicitations du jury",
    signature: "{moi}",
    signatureRole: "Président du jury, fan n°1",
    coupon: { icon: "wine", title: "Une soirée pour fêter ta fin de stage", text: "Restaurant de ton choix, à ton retour. C'est moi qui invite.", validity: "Valable dès le 25 janvier" },
    portfolio: {
      eyebrow: "Et pour la suite…",
      text: `À ton retour, place à la recherche de CDI. Alors je t'ai préparé une **maquette de portfolio** : ton parcours chez Orange Côte d'Ivoire, Bayard et Dom Pérignon, tes réalisations, tes compétences.

Tout se modifie directement sur la page : clique sur **Modifier** tout en bas, entre le mot de passe du calendrier, et change ce que tu veux. Les textes surlignés sont des exemples à remplacer. Il n'y a plus qu'à le remplir pendant les vacances… ou pas, profite d'abord.`,
      label: "Découvrir ton portfolio",
      url: "https://maelys-yace.com", // adresse du portfolio (ex. "https://miyu-nom.fr") ; tant que c'est vide, le bouton n'apparaît pas
    },
  },
  {
    date: "2026-12-23", type: "bingo", icon: "grid-3x3", theme: "pastel/melange", title: "Le bingo des vacances",
    intro: `C'est le grand départ ! Fais bon voyage et profite à fond des tiens.

Pour pimenter ces 36 jours, voici ta grille de **bingo des vacances**. Coche une case dès qu'une mission est faite, la grille reste ouverte jusqu'au bout. Une ligne, et je suis prévenu. Les neuf, et c'est carton plein.`,
    missions: [ // à adapter si tu veux (9 missions)
      "Prendre un coucher de soleil en photo",
      "Goûter un plat jamais mangé",
      "Faire rire quelqu'un aux larmes",
      "M'envoyer un vocal de plus d'une minute",
      "Dormir plus de 10 h d'affilée",
      "Danser sur une chanson que tu adores",
      "Une balade sans ton téléphone",
      "Une photo avec la personne la plus âgée de la fête",
      "Apprendre un truc nouveau",
    ],
    sendLabel: "Envoyer ma grille à {moi}",
    fullText: `Neuf sur neuf. Tu as vraiment profité de tes vacances, et ça me rend heureux. Un bonus t'attend à ton retour.`,
    after: `Envoie-moi les preuves en photo quand tu veux, ça me fera des nouvelles.`,
  },
  {
    date: "2026-12-24", type: "wordle", icon: "type", theme: "vinyle/pois", title: "Le mot mystère",
    intro: `Veille de Noël, petit jeu ! Un mot se cache ici, et il a un lien avec **nous**. Tu as 6 essais, la première lettre est offerte. Les lettres en **or** sont bien placées, celles en **rose** sont dans le mot mais ailleurs.`,
    word: "DENIGRANT", // les accents sont ignorés
    tries: 6,
    winText: `**Dénigrant·e.** Ce qu'on est tous les deux, parfois, pour notre plus grand plaisir. Joyeux réveillon, et reste polie avec ta famille ce soir… ou pas trop.`,
    loseText: `C'était **DÉNIGRANT·E**. Ce qu'on est tous les deux, parfois, pour notre plus grand plaisir. Joyeux réveillon, et reste polie avec ta famille ce soir… ou pas trop.`,
  },
  {
    date: "2026-12-25", type: "scratch", icon: "gift", theme: "noel", title: "Notre premier Noël",
    intro: `Joyeux Noël {nom}. Notre tout premier, même à distance. Ton cadeau du jour est caché sous la carte… gratte doucement.`,
    photo: "media/noel.jpg", // à compléter : une photo de vous deux (ou un souvenir)
    caption: "Notre premier Noël ensemble.",
    message: `Joyeux premier Noël à nous.

Cette année, mon plus beau cadeau, je l'ai reçu en juin. Profite de chaque minute aujourd'hui : mange trop, ris fort, dors tard. L'année prochaine, on le fête ensemble.`,
    coverText: "Gratte ici",
    videoTitle: "Le tuto pour monter ton charm",
    videoText: `Ton cadeau se monte toi-même. Suis la vidéo pas à pas, et envoie-moi une photo du résultat.`,
    video: "https://youtu.be/113JnQfs794",
  },
  {
    date: "2026-12-26", type: "challenge", icon: "camera", theme: "pastel/notes", title: "Défi photo du jour",
    text: `Lendemain de fête, mission du jour : m'envoyer **une photo** de ta journée. Au choix :`,
    ideas: [
      { icon: "utensils", text: "Le plat des fêtes qui t'a fait craquer" },
      { icon: "shirt", text: "Ta tenue du jour" },
      { icon: "sunrise", text: "La vue de là où tu es" },
      { icon: "smile", text: "Un selfie de ta tête de lendemain de Noël" },
    ],
    rule: "Bonus si tu fais les quatre. Aucun jury, que de l'amour.",
    sendLabel: "Envoyer ma photo à {moi}",
    sendText: "Défi photo du 26 décembre ! (photo jointe)",
  },
  {
    date: "2026-12-27", type: "note", icon: "message-circle-heart", theme: "vinyle/vichy", title: "Le 27 mai",
    text: `Il y a sept mois jour pour jour, le 27 mai.

Ça faisait cinq ou six jours qu'on se parlait. J'étais encore à Reims, en pleine convalescence, et tu m'intriguais beaucoup. Je n'arrivais pas à savoir quel genre de personne tu étais, quelles étaient tes vraies réactions derrière tes messages, comment tu étais dans la vraie vie. J'avais juste en face de moi quelqu'un qui répondait à mes messages.

La veille, je t'avais demandé si tu étais libre le 1er juin. Et ce 27 mai, je t'ai envoyé l'adresse de notre premier rendez-vous.

Depuis, une question me trotte dans la tête…`,
    ask: {
      question: "Si je n'avais jamais fait le premier pas, est-ce que tu m'aurais demandé quand on se rencontrait ?",
      placeholder: "Sois honnête…",
      button: "Envoyer ma réponse à {moi}",
    },
  },
  {
    date: "2026-12-28", type: "quiz", icon: "brain", theme: "fraise/noeuds", title: "Quiz : nos 6 premiers mois",
    intro: `Petit test de mémoire sur nos six premiers mois. Pas de pression… enfin, un peu quand même.`,
    // answer : index de la bonne réponse (0 = première). Plusieurs bonnes réponses : [1, 3]
    questions: [
      { q: "Quel jour notre histoire a-t-elle commencé ?", options: ["Le 6 juin", "Le 14 juin", "Le 20 juin", "Le 14 juillet"], answer: 1, comment: "Le 14 juin 2026. Date gravée, et mot de passe de ce site au passage." },
      { q: "Le 20 décembre, ça faisait combien de temps qu'on était ensemble ?", options: ["6 mois pile", "6 mois et 6 jours", "5 mois et 30 jours", "Une éternité"], answer: [1, 3], comment: "6 mois et 6 jours au calendrier. Une éternité dans mon cœur. Les deux comptent." },
      { q: "Où a eu lieu notre premier rendez-vous ?", options: ["Gare de Lyon", "Bercy", "Le Laho", "Quai Saint-Bernard"], answer: 2, comment: "Le Laho. Là où tout a commencé." },
      { q: "Qui a envoyé le premier message ?", options: ["Toi", "Moi", "Ça dépend à qui on demande"], answer: [1, 2], comment: "Officiellement, c'est moi. Pour nos proches, c'est toi. Et on s'en tient à cette version." },
      { q: "Quel est le surnom que tu me donnes le plus ?", options: ["Lover boy", "Mon chai", "Mon cœur", "Champion"], answer: 2, comment: "Mon cœur. Les autres ont leurs moments, mais celui-là gagne à chaque fois." },
      { q: "Combien de cases compte ce calendrier ?", options: ["24", "30", "36", "Pas assez"], answer: 2, comment: "36. Une pour chaque jour sans toi." },
    ],
    results: [
      { min: 0, title: "Hmm…", text: "On va devoir réviser ensemble à ton retour. Séances de rattrapage obligatoires." },
      { min: 3, title: "Pas mal du tout !", text: "Tu suis, je vois. Quelques détails à revoir, rien de grave." },
      { min: 5, title: "Experte certifiée", text: "Tu connais notre histoire par cœur. Ça me fait fondre, je ne vais pas mentir." },
    ],
    sendText: "J'ai eu {score}/{total} au quiz sur nos 6 mois !",
  },
  {
    date: "2026-12-29", type: "coupon", icon: "croissant", theme: "cerise/melange", title: "Un bon pour toi",
    text: `Les fêtes, c'est fatigant. Alors voici un bon à garder précieusement pour ton retour.`,
    coupon: { icon: "croissant", title: "Un petit-déjeuner au lit", text: "Croissants, jus, café ou chocolat : tu choisis, je prépare, tu ne bouges pas.", validity: "Valable un matin de ton choix" },
  },
  {
    date: "2026-12-30", type: "memory", icon: "layout-grid", theme: "fraise/pois", title: "Memory des fêtes",
    intro: `Avant-dernier jour de l'année : petite partie de memory pour garder l'esprit vif avant le réveillon. Retrouve toutes les paires !`,
    pairs: ["tree-pine", "gift", "wine", "snowflake", "cookie", "sparkles", "heart", "moon"], // noms d'icônes, ou mots courts
    cols: 4,
    winText: `Mémoire d'éléphant. Tu es prête pour 2027.`,
  },
  {
    date: "2026-12-31", type: "capsule", icon: "mail", theme: "vinyle/notes", title: "Capsule temporelle",
    intro: `Dernier jour de 2026.

Je te propose un petit rituel : écris-moi un message que je ne lirai que le **14 juin 2027**, le jour de nos 1 an. Un souhait, un espoir, ce que tu ressens ce soir, ce que tu voudrais qu'on ait vécu d'ici là…

De mon côté, je t'ai écrit moi aussi. Personne ne lira rien avant cette date : ni toi, ni moi. Le 14 juin, chacun découvrira le message de l'autre.`,
    placeholder: "Mon cœur, le 14 juin 2027…",
    sealedText: `Elle est bien au chaud. Le jour de nos 1 an, je lirai la tienne et tu liras la mienne. Excellent réveillon, et à l'année prochaine.`,
    // ton message à toi s'écrit dans ton tableau de bord à partir du 31/12 (section « Ma capsule »)
    allowBackup: false, // elle t'écrit à toi : pas de copie de secours envoyée (la sauvegarde en ligne suffit)
  },

  /* ───────────────────────────── JANVIER ───────────────────────────── */
  {
    date: "2027-01-01", type: "fireworks", icon: "party-popper", theme: "nouvel-an", title: "Bonne année !",
    headline: "Bonne année 2027",
    subline: "Touche le ciel pour lancer une fusée",
    text: `Première case de l'année ! J'ai enregistré un petit message pour toi. Mets le son.`,
    audio: "media/voeux.mp3", // à compléter : ton message vocal (mp3)
    audioLabel: "Mes vœux pour toi",
    transcript: "",
  },
  {
    date: "2027-01-02", type: "flipcards", icon: "heart", theme: "fraise/vichy", title: "Quelques raisons",
    intro: `Quelques raisons pour lesquelles je t'aime. Touche chaque carte pour la retourner.`,
    frontLabel: "Raison",
    cards: [
      "Tu es fort sympathique.",
      "Tu es drôle. Vraiment drôle.",
      "Tu m'intrigues comme au premier jour.",
      "Tu es très intelligente.",
      "She's freaky.",
      "Et la vraie raison ? Il n'y en a pas une.",
    ],
    allText: `Toutes ces raisons ne sont que des facettes. Au fond, il n'y a pas une raison en particulier : c'est un tout. Je t'aime, et puis c'est tout.`,
  },
  {
    date: "2027-01-03", type: "challenge", icon: "star", theme: "pastel/noeuds", title: "Défi : tes fiertés",
    text: `Défi du jour, plus doux : envoie-moi **3 choses dont tu es fière** en 2026. Petites ou grandes, tout compte.

Moi, j'en ai déjà une pour toi : ton stage. Et une pour moi : t'avoir rencontrée.`,
    sendLabel: "Envoyer mes 3 fiertés",
    sendText: "Mes 3 fiertés de 2026 :\n1. \n2. \n3. ",
  },
  {
    date: "2027-01-04", type: "wheel", icon: "ferris-wheel", theme: "cerise/notes", title: "La roue des retrouvailles",
    intro: `Le 25 janvier approche. Pour la suite, on laisse le hasard décider… ou presque. Lance la roue, et si l'idée te plaît, valide-la : je recevrai ton choix.`,
    ideas: [
      { icon: "sofa", label: "Pique-nique au salon", text: "Plaid au sol, bougies, plateau de fromages et playlist douce." },
      { icon: "snowflake", label: "Patinoire puis chocolat chaud", text: "Je promets de te tenir la main (surtout pour ne pas tomber)." },
      { icon: "chef-hat", label: "Cours de cuisine à deux", text: "On choisit une recette qu'on n'a jamais faite et on se lance." },
      { icon: "dices", label: "Soirée jeux et crêpes", text: "Jeux de société, crêpes et revanches à n'en plus finir." },
      { icon: "clapperboard", label: "Ciné puis débrief au resto", text: "Film au choix, débat passionné au dessert." },
      { icon: "palette", label: "Expo puis goûter", text: "Un musée ou une expo, puis une pâtisserie pour se remettre." },
      { icon: "mic-vocal", label: "Karaoké", text: "On chante faux, on chante fort, on chante ensemble." },
      { icon: "moon-star", label: "Balade de nuit en ville", text: "Lumières, écharpes et grands bavardages." },
    ],
    sendText: "La roue a parlé ! Pour nos retrouvailles, je choisis : {idee}",
  },
  {
    date: "2027-01-05", type: "truefalse", icon: "scale", theme: "vinyle/melange", title: "Vrai ou faux ?",
    todo: "Ajoute 2 affirmations sur votre histoire",
    intro: `Petit vrai/faux sur notre histoire (et sur ce calendrier). Fie-toi à ton instinct.`,
    statements: [
      { s: "Ce calendrier contient exactement 36 cases.", answer: true, comment: "Du 21 décembre au 25 janvier, une par jour." },
      { s: "Le 14 janvier, on fêtera nos 7 mois.", answer: true, comment: "14 juin → 14 janvier. Note-le !" },
      { s: "[à compléter] Une affirmation sur votre premier rendez-vous.", answer: false, comment: "[à compléter] La vraie version de l'histoire." },
      { s: "[à compléter] Une affirmation sur une habitude à toi ou à elle.", answer: true, comment: "[à compléter]" },
      { s: "J'ai pensé à toi aujourd'hui.", answer: true, comment: "Celle-là, c'est vrai tous les jours." },
    ],
    results: [
      { min: 0, title: "Oups", text: "On reprendra tout ça de vive voix." },
      { min: 3, title: "Bien joué !", text: "Tu me connais (presque) par cœur." },
      { min: 5, title: "Sans faute", text: "Impressionnant. Je suis démasqué." },
    ],
    sendText: "Vrai/faux : {score}/{total} !",
  },
  {
    date: "2027-01-06", type: "coupon", icon: "crown", theme: "pastel/pois", title: "Épiphanie",
    text: `C'est l'Épiphanie ! Que tu aies eu la fève ou non, pour moi tu es déjà la reine. La preuve :`,
    coupon: { icon: "crown", title: "Être reine d'un jour", text: "Une journée où tout se décide selon tes envies. Je m'incline.", validity: "Valable une journée entière, à ton retour" },
  },
  {
    date: "2027-01-07", type: "memory", icon: "puzzle", theme: "cerise/noeuds", title: "Memory, le retour",
    intro: `Deuxième partie de memory, un peu plus corsée : dix paires cette fois. Tu bats ton record des fêtes ?`,
    pairs: ["coffee", "music", "plane", "camera", "sun", "umbrella", "book-open", "flower", "headphones", "map-pin"],
    cols: 4,
    winText: `Toujours aussi redoutable. Je note pour nos futures parties.`,
  },
  {
    date: "2027-01-08", type: "note", icon: "moon", theme: "pastel/vichy", title: "Juste un mot",
    text: `Rien de spécial aujourd'hui. Pas de jeu, pas de défi.

Juste ça : je pense à toi. Je me demande ce que tu fais, si tu as bien dormi, si tu ris. J'espère que oui.

Repose-toi, profite, et laisse-moi te manquer un tout petit peu.`,
  },
  {
    date: "2027-01-09", type: "place", icon: "map-pin", theme: "fraise/melange", title: "Un lieu pour nous",
    todo: "Choisis un vrai lieu",
    intro: `J'ai repéré un endroit que j'aimerais découvrir avec toi.`,
    kicker: "Lieu à découvrir ensemble",
    name: "[à compléter] Nom du lieu",
    address: "[à compléter] Adresse du lieu, Paris",
    photo: "media/lieu-1.jpg", // à compléter
    text: `[à compléter] Deux phrases sur pourquoi ce lieu : l'ambiance, ce qu'on y ferait, pourquoi tu as pensé à elle.`,
    wantLabel: "J'ai envie, on y va !",
  },
  {
    date: "2027-01-10", type: "wordle", icon: "type", theme: "cerise/vichy", title: "Revanche de mots",
    intro: `Le retour du mot mystère ! Plus court cette fois, mais tout aussi important.`,
    word: "CALIN",
    tries: 6,
    winText: `Exactement ce que je te dois à ton retour. Plusieurs, même. Beaucoup.`,
    loseText: `C'était CÂLIN. Exactement ce que je te dois à ton retour.`,
  },
  {
    date: "2027-01-11", type: "challenge", icon: "mic", theme: "fraise/notes", title: "Défi vocal",
    text: `Défi du jour : envoie-moi un **vocal de 30 secondes** pour me raconter ta journée comme si tu étais journaliste au JT de 20 h.

Ton sérieux, ton générique, ta voix de présentatrice. Je veux tout.`,
    sendLabel: "J'envoie mon vocal",
    sendText: "Flash spécial ! (vocal à suivre)",
  },
  {
    date: "2027-01-12", type: "poll", icon: "utensils", theme: "cerise/noeuds", title: "Sondage des retrouvailles",
    intro: `J'ai besoin de ton avis pour bien préparer ton retour. Réponds, et je recevrai tes choix.`,
    questions: [
      { q: "Notre premier repas ensemble, ce sera…", options: ["Fait maison par moi", "Resto", "Street food", "Brunch"], other: true },
      { q: "La première chose qu'on fait ?", options: ["Un câlin de 10 minutes", "Tout se raconter", "Une sieste", "Sortir direct"], multi: true },
      { q: "Le dessert idéal du moment ?", options: ["Chocolat", "Fruits", "Pâtisserie", "Glace"], other: true, otherLabel: "Une envie précise ?" },
    ],
    sendTitle: "Sondage des retrouvailles — mes réponses",
  },
  {
    date: "2027-01-13", type: "truefalse", icon: "circle-help", theme: "vinyle/vichy", title: "Vrai ou faux, le retour",
    todo: "Complète les affirmations sur elle",
    intro: `Deuxième round. Cette fois, c'est sur ce que je sais de toi. Voyons si je t'ai bien écoutée.`,
    statements: [
      { s: "[à compléter] Une affirmation sur un de ses goûts.", answer: true, comment: "[à compléter]" },
      { s: "[à compléter] Une affirmation sur une de ses manies.", answer: true, comment: "[à compléter]" },
      { s: "[à compléter] Une affirmation fausse, mais crédible.", answer: false, comment: "[à compléter]" },
      { s: "Tu me manques un peu.", answer: false, comment: "Faux : tu me manques énormément." },
    ],
    results: [
      { min: 0, title: "Hmm", text: "Bon, j'ai encore des choses à apprendre sur toi. Avec plaisir." },
      { min: 2, title: "Pas mal", text: "Je t'écoute plus que tu ne le crois." },
      { min: 4, title: "Parfait", text: "J'ai tout retenu. Tout." },
    ],
  },
  {
    date: "2027-01-14", type: "counter", icon: "hourglass", theme: "pastel/pois", title: "7 mois",
    text: `Joyeux 7 mois, mon Amour.

Sept mois que tu es entrée dans ma vie, et ça a déjà tout changé : ma façon de voir les journées, de sourire sans raison et d'avoir hâte de te retrouver. Même à distance, même pendant ces semaines, tu es là dans chaque journée…`,
    facts: [
      "**{jours}** jours à écrire notre histoire",
      "Soit **{semaines}** semaines, ou **{heures}** heures",
      "Environ **{battements}** battements de mon cœur, dont pas mal pour toi",
      "Plus que **{resteJours}** jours avant ton retour",
    ],
    after: `On fêtera ça comme il se doit dès que tu seras de retour.`,
  },
  {
    date: "2027-01-15", type: "clue", icon: "search", theme: "fraise/noeuds", title: "Premier indice",
    todo: "Écris tes vrais indices sur la soirée du 25",
    text: `Le 25 janvier au soir, je te prépare quelque chose. Jusque-là, chaque indice t'aidera à deviner… ou à te poser encore plus de questions.`,
    clueIcon: "shirt",
    clue: "[à compléter] Indice n°1 (ex. : « Prévois une tenue dans laquelle tu te sens belle. »)",
  },
  {
    date: "2027-01-16", type: "coupon", icon: "clapperboard", theme: "vinyle/melange", title: "Soirée cocooning",
    text: `Les vacances touchent à leur fin, alors voici de quoi atterrir en douceur.`,
    coupon: { icon: "popcorn", title: "Une soirée film, plaid et massage", text: "Tu choisis le film (même si c'est la 4e fois). Massage inclus, sans limite de temps.", validity: "Valable un soir de ton choix" },
  },
  {
    date: "2027-01-17", type: "poll", icon: "arrow-left-right", theme: "cerise/notes", title: "Tu préfères…",
    intro: `Petit jeu du « Tu préfères ». Pas de bonne réponse, mais je veux connaître les tiennes.`,
    questions: [
      { q: "Tu préfères…", options: ["Un voyage au soleil", "Un chalet sous la neige"], versus: true },
      { q: "Tu préfères…", options: ["Une soirée dehors", "Une soirée sous la couette"], versus: true },
      { q: "Tu préfères…", options: ["Que je cuisine pour toi", "Cuisiner ensemble"], versus: true },
      { q: "Tu préfères…", options: ["Une surprise", "Tout savoir à l'avance"], versus: true },
      { q: "Tu préfères…", options: ["Recevoir une lettre", "Recevoir un vocal"], versus: true },
    ],
    sendLabel: "Envoyer mes choix à {moi}",
    sendTitle: "Tu préfères… mes réponses",
  },
  {
    date: "2027-01-18", type: "note", icon: "calendar-days", theme: "vinyle/pois", title: "J-7",
    text: `**Une semaine.** Plus que sept dodos.

Je ne vais pas te mentir : la dernière ligne droite est la plus longue. Mais chaque case ouverte me rapproche un peu de toi.

Profite de ces derniers jours avec les tiens. Moi, je prépare la suite.`,
  },
  {
    date: "2027-01-19", type: "clue", icon: "compass", theme: "pastel/noeuds", title: "Deuxième indice",
    text: `Deuxième indice pour la soirée du 25. Tu chauffes ?`,
    clueIcon: "clock",
    clue: "[à compléter] Indice n°2 (ex. : « Ça commence quand le soleil se couche. »)",
  },
  {
    date: "2027-01-20", type: "scratch", icon: "image", theme: "vinyle/notes", title: "Souvenir caché",
    todo: "Ajoute une photo et un souvenir",
    intro: `Encore une carte à gratter. Dessous, un souvenir que j'adore.`,
    photo: "media/souvenir-2.jpg", // à compléter
    caption: "[à compléter] Légende",
    message: `[à compléter] Quelques mots sur ce souvenir : pourquoi tu l'aimes, ce que tu ressentais ce jour-là.`,
  },
  {
    date: "2027-01-21", type: "flipcards", icon: "calendar-heart", theme: "cerise/vichy", title: "Ce que j'ai hâte de faire avec toi",
    intro: `Quatre jours. J'ai fait une petite liste de tout ce que j'ai hâte de vivre avec toi. Retourne les cartes.`,
    frontLabel: "Envie",
    cards: [
      { icon: "heart", back: "Te serrer fort, très fort, pendant un temps indécent." },
      { icon: "messages-square", back: "T'écouter tout me raconter, dans l'ordre et dans le désordre." },
      { icon: "coffee", back: "Notre premier petit-déj ensemble de l'année." },
      { icon: "footprints", back: "Marcher sans but, main dans la main." },
      { icon: "camera", back: "Prendre notre première photo de 2027." },
      { icon: "moon", back: "M'endormir en sachant que tu es revenue." },
    ],
    allText: `Bref : toi. J'ai hâte de toi.`,
  },
  {
    date: "2027-01-22", type: "clue", icon: "lightbulb", theme: "vinyle/noeuds", title: "Troisième indice",
    text: `Avant-avant-dernier indice. Tu as une théorie ? Envoie-la moi, je ne dirai rien.`,
    clueIcon: "wine",
    clue: "[à compléter] Indice n°3 (ex. : « Garde un peu d'appétit. »)",
  },
  {
    date: "2027-01-23", type: "songs", icon: "list-music", theme: "pastel/notes", title: "Ta playlist pour moi",
    intro: `Pour une fois, on inverse les rôles : c'est toi qui me prépares une playlist.

Mets-moi **5 morceaux** que tu écoutes en ce moment, ou qui te font penser à nous. Je les écouterai tous avant de te retrouver, promis.`,
    count: 5,
    min: 3,
    placeholder: "Titre – artiste",
    whyPlaceholder: "Pourquoi celle-là ? (facultatif)",
    sendTitle: "Ma playlist pour toi",
    sentText: "Envoyé. {moi} les écoute avant le 25.",
  },
  {
    date: "2027-01-24", type: "clue", icon: "key-round", theme: "fraise/melange", title: "Dernier indice",
    text: `Veille du grand jour. Dernier indice, et après, place au vrai.`,
    clueIcon: "key-round",
    clue: "[à compléter] Indice n°4 (le plus révélateur)",
  },
  {
    date: "2027-01-25", type: "finale", icon: "heart", theme: "cerise/noeuds", title: "Te revoilà",
    // mini-jeu en tête de case (supprime ce bloc pour l'enlever)
    game: {
      title: "Cours, {nom} !",
      text: "Traverse les 10 zones de l'aéroport, évite les obstacles et ramasse un maximum de cœurs. Quelqu'un t'attend à l'arrivée.",
    },
    text: `{nom},

36 cases. 36 jours. On y est.

Merci d'avoir joué le jeu, ouvert chaque case, relevé les défis (presque tous). J'espère que ces petits rendez-vous t'ont fait sourire autant que j'ai aimé les préparer.

Aujourd'hui, tu rentres. Repose-toi, défais ta valise (ou pas), dors dans ton lit. Et dans quelques jours, plus d'écran entre nous : juste toi, moi, et tout ce qu'on a à se dire.

Bon retour à la maison.`,
    countdownLabel: "Avant ton retour",
    countdownDone: "Tu es rentrée.",
    buttonLabel: "Bienvenue à la maison",
    coupon: { icon: "heart", title: "Des câlins illimités", text: "Sans date d'expiration. Sans conditions. Sans modération.", validity: "Valable à vie, dès maintenant" },
  },
];
