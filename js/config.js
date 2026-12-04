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
    giftPrompt: "Tu peux secouer le paquet, si tu veux.",
    hints: [                                   // une phrase par secousse (sans rien dévoiler)
      "Ça fait un petit bruit…",
      "C'est plus léger que ça en a l'air.",
      "Il y a quelque chose qui bouge là-dedans.",
      "Non, toujours pas.",
      "Tu vas finir par l'abîmer.",
      "Patience, mon amour.",
    ],
    countdownLabel: "Ouverture dans",
    // si elle trouve la page de connexion et entre le bon mot de passe trop tôt :
    oupsTitle: "Oups, pas avant",
    oupsHand: "mon amour",
    oupsText: "Bien essayé. Mais il va falloir attendre encore un peu.",
    doneTitle: "C'est l'heure",
    doneButton: "Ouvrir mon calendrier",
  },

  // Préfixe de stockage local (change-le pour repartir de zéro chez elle)
  storagePrefix: "cda1_",
};
