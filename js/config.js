/* =====================================================================
   CALENDRIER DE L'APRÈS — RÉGLAGES GÉNÉRAUX
   ---------------------------------------------------------------------
   Tout ce qui est "global" se règle ici. Le contenu des 36 cases est
   dans js/content.js.
   Les lignes marquées « À COMPLÉTER » sont à vérifier avant le lancement.
   ===================================================================== */

window.CAL_CONFIG = {
  // Prénoms : utilisables partout dans les textes avec {nom} et {moi}
  herName: "Miyu",
  myName: "Loïs", // À COMPLÉTER : comment elle t'appelle (signature des messages)

  // Dates (format AAAA-MM-JJ)
  togetherSince: "2026-06-14",          // début de votre histoire (compteur)
  reunion: "2027-01-25T00:00:00",       // À COMPLÉTER : jour + heure des retrouvailles (compte à rebours)
  capsuleUnlock: "2027-06-14",          // ouverture de la capsule temporelle (vos 1 an)

  // Heure à laquelle la case du jour se débloque (0 = minuit, 7 = 7h du matin…)
  unlockHour: 0,

  // Mot de passe : empreintes SHA-256 des réponses acceptées.
  // La saisie est nettoyée avant comparaison : minuscules, sans espaces,
  // sans / . - (donc "14/06/2026", "14.06.2026", "14 06 2026" → "14062026").
  // Pour changer de mot de passe : ouvre le site, console du navigateur,
  //   await CAL.hash("tonmotdepasse")   puis colle le résultat ci-dessous.
  passwordHashes: [
    "083db65f5a65ee223df51c65f04eab6ef51eb1b87cb9091e3aa0139a2998b254", // 14062026
    "a694be0662774c0e98048b07eefcaafb50ca741ef45cc8f895b8efc10edd69d0", // 140626
    "175f7657b5c519ef829f0d8dea141f81433979a9050b3f8ab9bc84b504e11913", // 14juin2026
  ],
  passwordHint: "Le jour où tout a commencé (JJ/MM/AAAA)",

  // Comment elle te prévient (idée de rendez-vous, sondage, défi, bon utilisé…)
  // method : "whatsapp" | "sms" | "email"
  notify: {
    method: "whatsapp",
    whatsapp: "33698960143",   // ton numéro au format international, sans + ni espaces
    sms: "",                   // ex. "+33600000000"
    email: "",                 // ex. "toi@mail.com"
  },

  // MODE TEST (pour toi uniquement)
  // Tape ta clé de test à la place du mot de passe (ou ?dev=CLÉ dans l'adresse).
  // Quitter : ?dev=off. Seule l'empreinte de la clé est stockée ici.
  // Nouvelle clé : console du navigateur → await CAL.hash("taclé") (puis me demander les jetons serveur)
  devKeyHash: "38964d7178899cee5f7140eb7958886a34d0e14a4cdf32839dd9dcb6c39d2531",

  // SERVEUR (Vercel) : heure fiable, sauvegarde, notifications
  api: true,
  vapidPublicKey: "BFS6t2Xxjzz8zuCdj09by_3Tqfrtx0GiHXG1jks0pgrLYmH7AZdj75VgQXtjE_0-0hTuWA6H9u_qdmKDtif9iZk",
  notifyOpenings: true,   // te prévenir quand elle ouvre une case
  reminderLabel: "vers 13 h", // affiché quand elle active les rappels

  // Page d'attente (jusqu'à l'ouverture de la première case)
  teaser: {
    theme: "teaser",                           // vichy, palette Vinyle rose, cœurs, marguerites, lys, nœuds
    title: "Quelque chose se prépare",
    hand: "pour toi",                          // écrit à la main sous le titre
    text: "Je ne peux rien te dire de plus. Rendez-vous le 21 décembre.",
    countdownLabel: "Ouverture dans",

    /* ----- LA BOX DU JOUR (une raison de revenir chaque jour) ----- */
    start: "2026-12-04",                        // premier jour de la box
    // 1) Le mot mystère : une lettre de plus chaque jour, dans le désordre.
    //    Elle peut tenter de le deviner à tout moment.
    word: "UNE SURPRISE PAR JOUR",
    wordTriesPerDay: 3,                         // essais par jour pour le mot (non cumulables)
    wordFirstLetters: true,                     // la 1re lettre de chaque mot est offerte
    wordHint: "Indice : c'est ce qui t'attend à partir du 21 décembre.",
    // 2) « Que penses-tu que c'est ? » : 3 essais par jour, réponse chaud / froid.
    //    Mots-clés repérés dans sa proposition (accents et majuscules ignorés).
    guessesPerDay: 3,
    hotcold: {
      brulant: ["calendrier", "calendrier de l'avent", "case", "cases", "une surprise par jour", "surprise par jour", "chaque jour", "tous les jours", "36", "trente-six", "appli", "application", "site"],
      chaud: ["jeu", "jeux", "quiz", "defi", "defis", "bon", "bons", "lettre", "lettres", "mot", "mots", "message", "messages", "surprises", "cadeaux", "petits cadeaux", "jours"],
      tiede: ["cadeau", "surprise", "voyage", "sortie", "restaurant", "resto", "photo", "photos", "video", "musique", "playlist", "chanson", "film", "souvenir", "souvenirs"],
    },
    // 3) La question du jour (choice = boutons, scale = note de 1 à 10, text = réponse libre)
    questions: {
      "2026-12-04": { type: "choice", q: "Devant un cadeau, tu es plutôt du genre à…", options: ["Le secouer", "Attendre sagement", "Chercher où il était caché", "Tout deviner avant"] },
      "2026-12-05": { type: "scale", q: "Ton niveau de curiosité, là, tout de suite ?" },
      "2026-12-06": { type: "text", q: "Décris la surprise en trois mots, au pif." },
      "2026-12-07": { type: "choice", q: "Selon toi, c'est plutôt…", options: ["Quelque chose à ouvrir", "Quelque chose à écouter", "Quelque chose à vivre", "Quelque chose à garder"] },
      "2026-12-08": { type: "text", q: "Ton souvenir préféré de nous, en une phrase ?" },
      "2026-12-09": { type: "choice", q: "Ça tient dans…", options: ["Une boîte", "Une enveloppe", "Un téléphone", "Un cœur"] },
      "2026-12-10": { type: "scale", q: "Combien de fois es-tu venue voir cette page ? (sois honnête)" },
      "2026-12-11": { type: "text", q: "Si tu pouvais choisir la surprise, ce serait quoi ?" },
      "2026-12-12": { type: "choice", q: "Ta couleur du jour ?", options: ["Rose", "Rouge", "Blanc", "Doré"] },
      "2026-12-13": { type: "text", q: "Une chanson qui te fait penser à moi ?" },
      "2026-12-14": { type: "text", q: "Aujourd'hui, ça fait 6 mois. Un mot pour l'occasion ?" },
      "2026-12-15": { type: "scale", q: "Ton impatience, de 1 à 10 ?" },
      "2026-12-16": { type: "choice", q: "Ton pari : la surprise dure…", options: ["Un jour", "Une semaine", "Un mois", "Tout l'hiver"] },
      "2026-12-17": { type: "text", q: "Qu'est-ce que tu as le plus hâte de faire pendant tes vacances ?" },
      "2026-12-18": { type: "choice", q: "Prête pour le 21 ?", options: ["Pas du tout", "Un peu", "Carrément", "Je ne dors plus"] },
      "2026-12-19": { type: "text", q: "Ta dernière théorie avant la révélation ?" },
      "2026-12-20": { type: "text", q: "Demain, c'est le grand jour. Un dernier mot avant ?" },
    },
    // 4) La série : si elle passe chaque jour jusqu'au 20, une récompense l'attend le 21.
    streakMin: 7,                               // jours d'affilée minimum pour la récompense
    reward: { icon: "crown", title: "La récompense de ta patience", text: "Une soirée entièrement à ton image : tu choisis tout, je m'occupe de tout.", validity: "Débloqué pour être venue chaque jour" },

    // si elle trouve la page de connexion et entre le bon mot de passe trop tôt :
    oupsTitle: "Oups, pas avant",
    oupsHand: "mon amour",
    oupsText: "Bien essayé. Mais il va falloir attendre encore un peu.",
    doneTitle: "C'est l'heure",
    doneButton: "Ouvrir mon calendrier",
  },

  // Mot d'accueil : s'affiche une fois, à la première ouverture du calendrier (le 21)
  intro: {
    text: `Bonjour {nom},

Comme nous allons être éloignés pendant un certain temps, j'ai pensé à créer ce calendrier pour continuer à faire partie de ton quotidien, même à distance.

**Comment ça fonctionne ?**

Il y a une case pour chaque jour qui nous sépare. Comme dans le mot mystère du teaser, tu auras donc une surprise par jour. Si tu actives les notifications, tu recevras un rappel tous les jours à 13h, histoire de te laisser faire la grasse mat.

En bas à droite de l'écran, il y a un petit cœur qui m'envoie une notification à chaque fois que tu penses à moi. Donc si tu veux me spammer, n'hésite surtout pas à appuyer dessus.

Tu recevras des bons tout au long de ton séjour : réclame-les, comme ça tu sais déjà ce qui t'attendra à ton retour.

Sur ce, je te souhaite d'excellentes vacances. Profite bien, et à très bientôt au téléphone.

Je t'aime.`,
    signature: "{moi}",
    button: "C'est parti",
  },

  // Préfixe de stockage local (change-le pour repartir de zéro chez elle)
  storagePrefix: "cda1_",
};