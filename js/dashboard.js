/* =====================================================================
   CALENDRIER DE L'APRÈS — TON TABLEAU DE BORD (mode test)
   Sa progression, ses réponses, le journal, et « Je pense à toi ».
   Ouvert depuis le panneau « Mode test ».
   ===================================================================== */
(function () {
  const CAL = window.CAL, C = CAL.config, h = CAL.h;
  const fmt = (iso) => { if (!iso) return ""; const d = new Date(iso); return d.toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
  const TEMP = { brulant: "Brûlant", chaud: "Chaud", tiede: "Tiède", froid: "Froid" };

  function list(items, empty) {
    if (!items.length) return h("p", { class: "dash-empty" }, empty || "Rien pour l'instant.");
    return h("ul", { class: "dash-list" }, items);
  }
  const li = (time, ...content) => h("li", null, time ? h("time", null, fmt(time)) : null, ...content);

  function summarizeCase(c, v) {
    if (!v) return null;
    switch (c.type) {
      case "quiz": case "truefalse": {
        const a = v.answers || []; const ok = a.filter(Boolean).length;
        return a.length ? `${ok}/${a.length} bonnes réponses${v.i >= (c.questions || c.statements || []).length ? " (terminé)" : ""}` : null;
      }
      case "poll": {
        if (!v.sent) return null;
        return (c.questions || []).map((q, i) => { let a = v.answers[i]; a = Array.isArray(a) ? a.join(", ") : a || ""; const o = v.answers[i + "_other"]; return `${CAL.tpl(q.q)} → ${[a, o].filter(Boolean).join(" + ")}`; }).join("\n");
      }
      case "bingo": return v.done && v.done.length ? `${v.done.length}/9 cochées, ${v.lines || 0} ligne(s)` : null;
      case "songs": return v.sent ? v.songs.filter((x) => x.t).map((x, i) => `${i + 1}. ${x.t}${x.why ? " (" + x.why + ")" : ""}`).join("\n") : null;
      case "clue": return v.guess ? `Sa théorie : « ${v.guess} »` : null;
      case "wheel": return v.chosen ? `Idée choisie : ${v.chosen}` : null;
      case "challenge": return v.done ? "Défi relevé" : null;
      case "capsule": return v.sealedAt ? (v.text && !v.locked ? `Sa capsule pour toi (écrite le ${fmt(v.sealedAt)}) :\n\n${v.text}` : `Capsule scellée le ${fmt(v.sealedAt)} (illisible avant le 14 juin 2027)`) : v.text ? "Capsule en cours d'écriture" : null;
      case "wordle": return v.done ? (v.won ? `Mot trouvé en ${v.guesses.length} essai(s)` : "Mot non trouvé") : v.guesses && v.guesses.length ? `${v.guesses.length} essai(s) en cours` : null;
      case "memory": return v.best ? `Record : ${v.best} coups` : null;
      case "flipcards": return v.seen && v.seen.length ? `${v.seen.length}/${c.cards.length} cartes retournées` : null;
      case "scratch": return v.revealed ? "Carte grattée" : null;
      case "note": return v.answer ? `Sa réponse : « ${v.answer} »` : null;
      case "finale": return v.game && v.game.plays ? `Course : ${v.game.plays} partie(s)${v.game.finishes ? `, terminée ${v.game.finishes} fois, record ${v.game.best} cœurs` : ", pas encore terminée"}` : null;
      case "place": return v.want ? "A dit « j'ai envie »" : null;
      default: return null;
    }
  }

  /** Ta capsule pour elle : écriture à partir du 31/12, scellée, lue par elle le 14/06/2027 */
  function myCapsule(it) {
    const sec = h("div", { class: "dash-sec" }, h("h3", null, CAL.icon("mail", "ico-accent"), "Ma capsule pour " + C.herName), h("p", { class: "muted small" }, "Chargement…"));
    const capCase = window.CAL_CASES.slice().sort((a, b) => a.date.localeCompare(b.date)).map((c, i) => Object.assign({ day: i + 1 }, c)).find((c) => c.type === "capsule");
    const hers = capCase && it["c_" + capCase.day] ? it["c_" + capCase.day].v : {};
    const herLine = () => h("p", { class: "muted small" }, hers && hers.sealedAt ? `${C.herName} a scellé la sienne le ${fmt(hers.sealedAt)}.` : `${C.herName} n'a pas encore scellé la sienne.`);
    CAL.api("/capsule").then((cap) => {
      const head = sec.firstChild;
      const unlock = CAL.fmt(CAL.parseDate(C.capsuleUnlock), { year: true });
      if (cap.sealed) {
        sec.replaceChildren(head,
          h("p", null, `Scellée le ${fmt(cap.sealedAt)}. ${C.herName} la lira le ${unlock}, en même temps que tu liras la sienne.`),
          h("details", null, h("summary", { class: "muted small" }, "Relire ce que j'ai écrit"), h("div", { class: "letter" }, h("p", { class: "capsule-text" }, cap.text))),
          herLine());
        return;
      }
      if (!cap.canWrite) {
        sec.replaceChildren(head,
          h("p", null, `Elle s'ouvre le ${capCase ? CAL.fmt(CAL.parseDate(capCase.date), { year: true }) : "31 décembre"}, le même jour que ${C.herName} écrira la sienne. Elle lira ton message le ${unlock}.`));
        return;
      }
      const ta = h("textarea", { class: "input capsule-ta", rows: 8, placeholder: `${C.herName}, le 14 juin 2027…` });
      ta.value = cap.text || "";
      const st = h("small", { class: "muted" }, cap.text ? "Brouillon enregistré" : "");
      let timer = null;
      ta.addEventListener("input", () => { st.textContent = "…"; clearTimeout(timer); timer = setTimeout(async () => {
        try { await CAL.api("/capsule", { text: ta.value }); st.textContent = "Brouillon enregistré"; } catch (e) { st.textContent = "Pas enregistré (connexion)"; }
      }, 900); });
      let armed = false;
      const seal = h("button", { class: "btn btn-primary", onclick: async () => {
        if (ta.value.trim().length < 3) { CAL.toast("Écris d'abord quelques mots."); return; }
        if (!armed) { armed = true; seal.replaceChildren(...CAL.label("Sûr ? Plus de retouche après", "lock")); seal.classList.add("is-warn"); setTimeout(() => { armed = false; seal.replaceChildren(...CAL.label("Sceller ma capsule", "mail")); seal.classList.remove("is-warn"); }, 4000); return; }
        clearTimeout(timer);
        try { await CAL.api("/capsule", { text: ta.value, seal: true }); CAL.confetti({ count: 120, colors: ["#B88A3A", "#D9B36A", "#6E3149", "#fff"] }); CAL.openDashboard(); }
        catch (e) { CAL.toast("Pas scellée : réessaie dans un instant"); }
      } }, CAL.label("Sceller ma capsule", "mail"));
      sec.replaceChildren(head,
        h("p", { class: "muted small" }, `Elle ne pourra pas la lire avant le ${unlock}. Le brouillon s'enregistre tout seul ; une fois scellée, plus de retouche.`),
        ta, h("div", { class: "row-between" }, st, seal), herLine());
    }).catch((e) => sec.replaceChildren(sec.firstChild, h("p", { class: "muted small" }, String(e.message) === "http-404" ? "La fonction api/capsule.js n'est pas encore en ligne." : "Capsule indisponible pour l'instant.")));
    return sec;
  }

  CAL.openDashboard = async function () {
    CAL.sheet("Mode test", "Tableau de bord", async (body) => {
      body.append(h("p", { class: "muted" }, "Chargement…"));
      let data;
      try { data = await CAL.api("/admin"); }
      catch (e) {
        const code = String(e.message || e);
        const why = {
          "http-404": "La fonction du tableau de bord n'est pas encore en ligne : vérifie que api/admin.js a bien été envoyé sur GitHub, puis attends la fin du déploiement Vercel.",
          "http-401": "Ton appareil n'est pas reconnu comme le tien : quitte le mode test (?dev=off), puis reviens par le petit point avec ta clé de test. Si ça persiste, vérifie la variable CAL_DEV_TOKENS dans Vercel, puis Redeploy.",
          "http-503": "Le serveur ne joint pas la base de données : vérifie qu'Upstash est bien connecté au projet, puis Redeploy.",
          "no-api": "Le serveur n'est pas disponible ici (aperçu ou fichier local).",
        }[code] || "Le serveur ne répond pas pour l'instant. Réessaie dans un instant.";
        body.replaceChildren(h("p", { class: "error" }, why), h("p", { class: "muted small" }, "Code : " + code),
          h("div", { class: "actions" }, h("button", { class: "btn btn-ghost", onclick: () => CAL.openDashboard() }, CAL.label("Réessayer", "refresh-cw"))));
        return;
      }
      const it = data.items || {}, v = (k, d) => (it[k] ? it[k].v : d);
      const teaser = v("teaser", { visits: [], guesses: [], answers: {}, word: { tries: [] } });
      const opened = v("opened", []), openedAt = v("openedAt", {});
      const visits = (teaser.visits || []).slice().sort();
      const lastLog = (data.log || [])[0];

      body.replaceChildren();
      /* Stats */
      body.append(h("div", { class: "dash-stats" },
        h("div", { class: "dash-stat" }, h("small", null, "Dernière activité"), h("b", null, lastLog ? fmt(new Date(lastLog.t).toISOString()) : visits.length ? visits[visits.length - 1] : "Aucune")),
        h("div", { class: "dash-stat" }, h("small", null, "Jours de visite (teaser)"), h("b", null, visits.length)),
        h("div", { class: "dash-stat" }, h("small", null, "Cases ouvertes"), h("b", null, `${opened.length}/36`)),
        h("div", { class: "dash-stat" }, h("small", null, "Ses rappels"), h("b", null, data.subs ? "Activés" : "Non activés")),
        h("div", { class: "dash-stat" }, h("small", null, "Elle pense à toi"), h("b", null, `${(data.log || []).filter((x) => x.kind === "love").reduce((a, x) => a + (x.count || 1), 0)} fois`)),
        h("div", { class: "dash-stat" }, h("small", null, "Dernier « je pense à toi »"), h("b", null, (() => { const l = (data.log || []).find((x) => x.kind === "love"); return l ? fmt(new Date(l.t).toISOString()) : "—"; })()))));

      /* Je pense à toi */
      const ta = h("textarea", { class: "input", rows: 3, maxlength: 240, placeholder: "Un petit mot, il arrivera en notification sur son téléphone…" });
      const status = h("p", { class: "muted small" }, data.subs ? "" : "Elle n'a pas encore activé les notifications : le mot ne pourra pas arriver pour l'instant.");
      body.append(h("div", { class: "dash-sec" }, h("h3", null, CAL.icon("heart", "ico-accent"), "Je pense à toi"),
        h("form", { class: "dash-love", onsubmit: async (e) => {
          e.preventDefault();
          const text = ta.value.trim(); if (!text) return;
          try {
            const r = await CAL.api("/send", { text });
            if (r.ok) { CAL.toast("Envoyé à " + C.herName); ta.value = ""; CAL.confetti({ count: 60, hearts: 1 }); }
            else CAL.toast("Pas envoyé : elle n'a pas encore activé les notifications");
          } catch (err) { CAL.toast("Erreur d'envoi"); }
        } }, ta, h("div", null, h("button", { class: "btn btn-primary", type: "submit" }, CAL.label("Envoyer", "send"))), status)));

      /* Ma capsule (même jour que Miyu) */
      body.append(myCapsule(it));

      /* Teaser */
      const w = teaser.word || { tries: [] };
      body.append(h("div", { class: "dash-sec" }, h("h3", null, CAL.icon("circle-help", "ico-accent"), "Ce qu'elle devine"),
        list((teaser.guesses || []).slice().reverse().map((g) => li(g.t, `« ${g.text} » `, h("b", null, TEMP[g.temp] || g.temp))), "Aucune proposition pour l'instant."),
        h("p", { class: "muted small", style: { marginTop: ".8rem" } }, w.found ? `Mot mystère trouvé le ${fmt(w.found)}.` : `Mot mystère pas encore trouvé (${(w.tries || []).length} tentative(s)).`),
        (w.tries || []).length ? list(w.tries.slice().reverse().map((x) => li(x.t, `« ${x.text} »${x.ok ? " (juste)" : ""}`))) : null));
      const ans = Object.entries(teaser.answers || {}).sort(([a], [b]) => b.localeCompare(a));
      body.append(h("div", { class: "dash-sec" }, h("h3", null, CAL.icon("message-circle-heart", "ico-accent"), "Ses réponses du jour"),
        list(ans.map(([d, x]) => li(x.t, h("span", { class: "muted" }, CAL.tpl(x.q)), h("br"), h("b", null, String(x.a)))), "Pas encore de réponse.")));

      /* Calendrier */
      const rows = [];
      window.CAL_CASES.forEach((c) => {
        const sum = summarizeCase(c, v("c_" + c.day, null));
        const op = opened.includes(c.day);
        if (op || sum) rows.push(li(openedAt[c.day], h("b", null, `Jour ${c.day} : ${CAL.tpl(c.title)}`), sum ? h("div", { style: { whiteSpace: "pre-line" } }, sum) : h("div", { class: "muted" }, "Ouverte")));
      });
      const claimed = Object.keys(it).filter((k) => k.startsWith("coupon_") && it[k].v).map((k) => li(it[k].v, `Bon réclamé (${k.replace("coupon_", "")})`));
      body.append(h("div", { class: "dash-sec" }, h("h3", null, CAL.icon("calendar-days", "ico-accent"), "Le calendrier"), list(rows.reverse(), "Le calendrier commence le 21 décembre."), claimed.length ? list(claimed) : null));

      /* Journal */
      body.append(h("div", { class: "dash-sec" }, h("h3", null, CAL.icon("activity", "ico-accent"), "Journal"),
        list((data.log || []).slice(0, 60).map((x) => li(new Date(x.t).toISOString(), x.text)), "Aucun événement.")));
      body.append(h("div", { class: "actions" }, h("button", { class: "btn btn-ghost", onclick: () => CAL.openDashboard() }, CAL.label("Actualiser", "refresh-cw"))));
    });
  };
})();