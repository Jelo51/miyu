/* =====================================================================
   CALENDRIER DE L'APRÈS — LA BOX DU JOUR (pendant le teaser)
   Chaque jour jusqu'au 20 décembre :
   - le mot mystère gagne une lettre ;
   - 3 nouveaux essais « Que penses-tu que c'est ? » (chaud / froid) ;
   - une question du jour ;
   - la série de visites (récompense le 21 si elle vient chaque jour).
   Tout est enregistré (clé "teaser") et visible dans ton tableau de bord.
   Réglages : config.js → teaser
   ===================================================================== */
(function () {
  const CAL = window.CAL, C = CAL.config, h = CAL.h, T = C.teaser || {};
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, " ").replace(/[^a-z0-9 -]/g, " ").replace(/\s+/g, " ").trim();
  const letters = (s) => norm(s).replace(/[^a-z0-9]/g, "");

  const endDate = () => { const d = CAL.parseDate(window.CAL_CASES[0].date); d.setDate(d.getDate() - 1); return d; };
  const startDate = () => CAL.parseDate(T.start || CAL.iso(CAL.today()));
  const totalDays = () => Math.max(1, CAL.daysBetween(startDate(), endDate()) + 1);
  const dayIndex = () => Math.min(totalDays() - 1, Math.max(0, CAL.daysBetween(startDate(), CAL.today())));

  const load = () => Object.assign({ visits: [], guesses: [], answers: {}, word: { tries: [], found: null } }, CAL.store.get("teaser", {}));
  const save = (st) => CAL.store.set("teaser", st);

  /* ---------- Série ---------- */
  function streak(visits) {
    const set = new Set(visits);
    let n = 0; const d = CAL.today();
    while (set.has(CAL.iso(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  /** Récompense : venue chaque jour depuis sa première visite jusqu'au 20, au moins streakMin jours */
  CAL.teaserRewardEarned = function () {
    const st = load();
    if (!st.visits.length) return false;
    const first = CAL.parseDate(st.visits.slice().sort()[0]), end = endDate(), set = new Set(st.visits);
    let n = 0;
    for (const d = new Date(first); d <= end; d.setDate(d.getDate() + 1)) { if (!set.has(CAL.iso(d))) return false; n++; }
    return n >= (T.streakMin || 7);
  };

  /* ---------- Chaud / froid ---------- */
  function temperature(guess) {
    const g = " " + norm(guess) + " ";
    const has = (list) => (list || []).some((k) => g.includes(" " + norm(k) + " "));
    const hc = T.hotcold || {};
    if (has(hc.brulant)) return "brulant";
    if (has(hc.chaud)) return "chaud";
    if (has(hc.tiede)) return "tiede";
    return "froid";
  }
  const TEMP = {
    brulant: { label: "Brûlant !", icon: "flame", say: ["Tu brûles. Vraiment.", "Aïe, ça chauffe trop.", "Là, tu y es presque."] },
    chaud: { label: "Chaud", icon: "flame", say: ["Ça chauffe…", "Tu te rapproches.", "Pas loin du tout."] },
    tiede: { label: "Tiède", icon: "thermometer", say: ["Tiède. Continue.", "Mmh, pas complètement à côté.", "Il y a une idée."] },
    froid: { label: "Froid", icon: "snowflake", say: ["Froid, très froid.", "Brrr. Rien à voir.", "Non, vraiment pas."] },
  };

  /* ---------- Mot mystère ---------- */
  function wordOrder(n) {
    // ordre de révélation fixe (pseudo-aléatoire), le même chaque jour
    let seed = 1406; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    const idx = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx;
  }

  CAL.teaserBox = function () {
    const st = load(), today = CAL.iso(CAL.today());
    if (!st.visits.includes(today)) { st.visits.push(today); save(st); }
    const box = h("section", { class: "tbox" });
    const di = dayIndex(), total = totalDays();

    /* En-tête : jour + série */
    const s = streak(st.visits);
    box.append(h("div", { class: "tbox-head" },
      h("div", null, h("p", { class: "tbox-kicker" }, "La box du jour"), h("p", { class: "tbox-day" }, `Jour ${di + 1} sur ${total}`)),
      h("div", { class: "tbox-streak", title: "Jours d'affilée" }, CAL.icon("flame"), h("b", null, s), h("span", null, s > 1 ? "jours d'affilée" : "jour"))));
    box.append(h("p", { class: "tbox-note" }, `Reviens chaque jour : une lettre de plus, de nouveaux essais, une nouvelle question. Viens tous les jours jusqu'au 20, et une récompense t'attend le 21.`));

    /* 1. Mot mystère (façon Tusmo) */
    const W = String(T.word || "UNE SURPRISE").toUpperCase();
    const words = W.split(/\s+/).filter(Boolean).map((w) => letters(w).toUpperCase());
    const A = words.join("");                                   // réponse, lettres seules
    const starts = []; words.reduce((o, w) => { starts.push(o); return o + w.length; }, 0);
    const startSet = new Set(T.wordFirstLetters === false ? [] : starts);
    const rest = A.split("").map((_, i) => i).filter((i) => !startSet.has(i));
    const order = wordOrder(rest.length).map((k) => rest[k]);
    const daily = st.word.found ? rest.length : Math.min(rest.length, Math.ceil((rest.length * (di + 1)) / total));
    // tentative → couleurs (bien placée / mal placée / absente), doublons gérés comme Tusmo
    const score = (g) => {
      const res = Array(A.length).fill("no"), cnt = {};
      for (let i = 0; i < A.length; i++) { if (g[i] === A[i]) res[i] = "ok"; else cnt[A[i]] = (cnt[A[i]] || 0) + 1; }
      for (let i = 0; i < A.length; i++) if (res[i] !== "ok" && g[i] && cnt[g[i]] > 0) { res[i] = "mis"; cnt[g[i]]--; }
      return res;
    };
    const tries = st.word.tries.map((x) => ({ ...x, g: letters(x.text).toUpperCase().slice(0, A.length) }));
    // lettres connues : 1re lettre de chaque mot + lettres du jour + lettres bien placées trouvées par elle
    const known = new Map();
    startSet.forEach((i) => known.set(i, "given"));
    order.slice(0, daily).forEach((i) => known.set(i, "given"));
    tries.forEach((x) => score(x.g).forEach((r, i) => { if (r === "ok" && !known.has(i)) known.set(i, "found"); }));
    if (st.word.found) A.split("").forEach((_, i) => known.set(i, known.get(i) || "found"));
    const absent = new Set(); tries.forEach((x) => [...x.g].forEach((c) => { if (!A.includes(c)) absent.add(c); }));

    const row = (fill, cls) => h("div", { class: "mw-tiles " + (cls || "") }, words.map((w, wi) =>
      h("span", { class: "mw-word" }, [...w].map((_, k) => { const i = starts[wi] + k; const t = fill(i); return h("span", { class: "mw-tile " + (t.cls || "") }, t.c || ""); }))));
    const grid = row((i) => (known.has(i) ? { c: A[i], cls: "on" } : {}), "mw-main");

    const wMax = T.wordTriesPerDay || 3;
    const dayOf = (x) => x.d || CAL.iso(new Date(x.t));
    const wLeft = st.word.found ? 0 : Math.max(0, wMax - st.word.tries.filter((x) => dayOf(x) === today).length);
    const live = row(() => ({}), "mw-live");
    const counter = h("span", { class: "mw-count" }, `0/${A.length}`);
    const paint = () => {
      const g = letters(wInput.value).toUpperCase();
      live.querySelectorAll(".mw-tile").forEach((el, i) => { el.textContent = g[i] || ""; el.className = "mw-tile" + (g[i] ? " typed" : ""); });
      counter.textContent = `${Math.min(g.length, 99)}/${A.length}`;
      counter.classList.toggle("full", g.length === A.length);
      counter.classList.toggle("over", g.length > A.length);
    };
    const wInput = h("input", { class: "input", placeholder: wLeft ? "Tape ta phrase ici" : "Reviens demain", maxlength: 60, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", disabled: wLeft === 0, oninput: paint });
    const wMsg = h("p", { class: "tbox-msg" });
    const wForm = h("form", { class: "tbox-row", onsubmit: (e) => {
      e.preventDefault();
      const v = wInput.value.trim(); if (!v || wLeft === 0) return;
      const g = letters(v).toUpperCase();
      if (g.length !== A.length) { wMsg.textContent = `Il faut exactement ${A.length} lettres (les espaces ne comptent pas). Là, tu en as ${g.length}.`; CAL.sound("locked"); return; }
      const ok = g === A;
      st.word.tries.push({ d: today, t: CAL.now().toISOString(), text: v, ok });
      if (ok) {
        st.word.found = CAL.now().toISOString(); save(st);
        CAL.confetti({ count: 220, hearts: 0.6 }); CAL.sound("tada");
        CAL.notify(`${C.herName} a trouvé le mot mystère : « ${v} »`, { silent: true, kind: "teaser" });
        renderAgain();
      } else {
        save(st);
        const r = score(g), good = r.filter((x) => x === "ok").length, mis = r.filter((x) => x === "mis").length;
        CAL.sound(good ? "tick" : "locked");
        CAL.notify(`${C.herName} tente le mot mystère : « ${v} » (${good} bien placée${good > 1 ? "s" : ""}, ${mis} mal placée${mis > 1 ? "s" : ""})`, { silent: true, kind: "teaser" });
        const n = wLeft - 1;
        renderAgain(n > 0 ? `${good} bien placée${good > 1 ? "s" : ""}, ${mis} mal placée${mis > 1 ? "s" : ""}. Encore ${n} essai${n > 1 ? "s" : ""} aujourd'hui.` : "Pas encore… Une lettre de plus demain, et trois nouveaux essais.", 0);
      }
    } }, wInput, h("button", { class: "btn btn-primary", type: "submit", disabled: wLeft === 0 }, "Valider"));

    const history = tries.slice(-6).reverse().map((x) => { const r = score(x.g); return row((i) => ({ c: x.g[i] || "", cls: x.g[i] ? r[i] : "" }), "mw-try"); });
    const help = h("details", { class: "mw-help", open: !st.word.tries.length },
      h("summary", null, "Comment jouer ?"),
      h("ul", null,
        h("li", null, `Trouve la phrase cachée : ${words.length} mots, ${words.map((w) => w.length).join(" · ")} lettres.`),
        h("li", null, startSet.size ? "La première lettre de chaque mot est offerte, et une nouvelle lettre apparaît chaque jour." : "Une nouvelle lettre apparaît chaque jour."),
        h("li", null, `Tape une phrase de ${A.length} lettres en tout (les espaces ne comptent pas), puis valide.`),
        h("li", null, h("span", { class: "mw-dot ok" }), " bonne lettre au bon endroit, ", h("span", { class: "mw-dot mis" }), " bonne lettre mal placée, ", h("span", { class: "mw-dot no" }), " lettre absente."),
        h("li", null, `${wMax} essais par jour. Les lettres bien placées restent affichées dans la grille.`)));

    box.append(h("div", { class: "tbox-block" },
      h("h3", { class: "tbox-title" }, "Le mot mystère"),
      T.wordHint ? h("p", { class: "mw-hint" }, CAL.tpl(T.wordHint)) : null,
      grid,
      st.word.found ? h("p", { class: "tbox-msg ok" }, "Trouvé ! Tu as tout compris… ou presque.") : [
        help,
        h("p", { class: "muted small" }, wLeft ? `Encore ${wLeft} essai${wLeft > 1 ? "s" : ""} aujourd'hui.` : "Plus d'essais pour aujourd'hui : trois nouveaux demain."),
        wLeft ? h("div", { class: "mw-live-wrap" }, live, counter) : null,
        wForm, wMsg,
        absent.size ? h("p", { class: "mw-absent" }, "Pas dans la phrase : ", h("b", null, [...absent].sort().join(" "))) : null],
      history.length ? h("div", { class: "mw-history" }, h("p", { class: "muted small" }, "Tes derniers essais"), history) : null));

    /* 2. Que penses-tu que c'est ? */
    const max = T.guessesPerDay || 3;
    const todays = st.guesses.filter((g) => g.d === today);
    const left = Math.max(0, max - todays.length);
    const gInput = h("input", { class: "input", placeholder: "Je pense que c'est…", maxlength: 120, autocomplete: "off", disabled: left === 0 });
    const gHist = h("ul", { class: "temp-list" }, st.guesses.slice(-6).reverse().map((g) => h("li", { class: "temp t-" + g.temp }, CAL.icon(TEMP[g.temp].icon), h("span", null, g.text), h("b", null, TEMP[g.temp].label))));
    const gMsg = h("p", { class: "tbox-msg" });
    const gForm = h("form", { class: "tbox-row", onsubmit: (e) => {
      e.preventDefault();
      const v = gInput.value.trim(); if (!v || left === 0) return;
      const temp = temperature(v);
      st.guesses.push({ d: today, t: CAL.now().toISOString(), text: v, temp }); save(st);
      const say = TEMP[temp].say[Math.floor(Math.random() * TEMP[temp].say.length)];
      if (temp === "brulant") { CAL.confetti({ count: 90, quiet: true }); CAL.sound("pop"); } else CAL.sound(temp === "froid" ? "locked" : "tick");
      CAL.notify(`${C.herName} devine : « ${v} » (${TEMP[temp].label.replace(" !", "")})`, { silent: true, kind: "teaser" });
      renderAgain(say, 1);
    } }, gInput, h("button", { class: "btn btn-primary", type: "submit", disabled: left === 0 }, "Essayer"));
    box.append(h("div", { class: "tbox-block" },
      h("h3", { class: "tbox-title" }, CAL.icon("circle-help", "ico-accent"), "Que penses-tu que c'est ?"),
      h("p", { class: "muted small" }, left ? `Encore ${left} essai${left > 1 ? "s" : ""} aujourd'hui. Je te dis si c'est chaud ou froid.` : "Plus d'essais pour aujourd'hui. Trois nouveaux demain."),
      gForm, gMsg, st.guesses.length ? gHist : null));

    /* 3. Question du jour */
    const Q = (T.questions || {})[today];
    if (Q) {
      const prev = st.answers[today];
      const qBox = h("div", { class: "tbox-block" }, h("h3", { class: "tbox-title" }, CAL.icon("message-circle-heart", "ico-accent"), "La question du jour"), h("p", { class: "tbox-q" }, CAL.tpl(Q.q)));
      const send = (val) => {
        st.answers[today] = { q: Q.q, a: val, t: CAL.now().toISOString() }; save(st);
        CAL.sound("sparkle");
        CAL.notify(`Question du jour — ${CAL.tpl(Q.q)}\n→ ${val}`, { silent: true, kind: "teaser" });
        renderAgain();
      };
      if (prev) qBox.append(h("p", { class: "tbox-msg ok" }, "Ta réponse : ", h("b", null, String(prev.a))), h("p", { class: "muted small" }, "Merci. Nouvelle question demain."));
      else if (Q.type === "choice") qBox.append(h("div", { class: "chips" }, Q.options.map((o) => h("button", { class: "chip", type: "button", onclick: () => send(o) }, CAL.tpl(o)))));
      else if (Q.type === "scale") qBox.append(h("div", { class: "scale" }, Array.from({ length: 10 }, (_, i) => h("button", { class: "scale-n", type: "button", onclick: () => send(String(i + 1)) }, i + 1))));
      else {
        const ta = h("textarea", { class: "input", rows: 2, maxlength: 300, placeholder: "Ta réponse…" });
        qBox.append(h("form", { class: "tbox-col", onsubmit: (e) => { e.preventDefault(); if (ta.value.trim()) send(ta.value.trim()); } }, ta, h("div", null, h("button", { class: "btn btn-ghost", type: "submit" }, CAL.label("Répondre", "send")))));
      }
      box.append(qBox);
    }

    let host = null;
    // which : 0 = message sous le mot mystère, 1 = sous « Que penses-tu que c'est ? »
    function renderAgain(msg, which) {
      const fresh = CAL.teaserBox();
      if (msg) {
        const blocks = fresh.querySelectorAll(".tbox-block");
        const m = blocks[which || 0] && blocks[which || 0].querySelector(".tbox-msg:not(.ok)");
        if (m) m.textContent = msg;
      }
      box.replaceWith(fresh);
    }
    return box;
  };
})();