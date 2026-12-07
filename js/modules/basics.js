/* Modules "simples" : welcome, note, challenge, coupon, playlist, place, counter, clue, finale
   Chaque module reçoit (root, data, ctx) :
   - root : l'élément où afficher la case
   - data : l'objet de la case dans content.js
   - ctx  : outils (ctx.state(défauts), ctx.save(), ctx.cleanup(fn))            */
(function () {
  const { h } = CAL, M = CAL.modules, C = CAL.config;

  /* ---------- Ouverture : mot + compte à rebours + bouton festif ---------- */
  M.welcome = function (root, d, ctx) {
    root.append(CAL.richEl(d.text));
    root.append(h("div", { class: "panel" },
      h("p", { class: "eyebrow" }, CAL.tpl(d.countdownLabel || "Avant nos retrouvailles")),
      CAL.countdownEl(CAL.parseDateTime(d.target || C.reunion), ctx, { doneText: d.countdownDone })));
    const after = CAL.richEl(d.afterButton, "reveal");
    if (after) after.hidden = true;
    let n = 0;
    const btn = h("button", { class: "btn btn-primary btn-big", onclick: () => {
      CAL.burstFrom(btn, { count: 200 });
      n++;
      if (after) after.hidden = false;
      btn.replaceChildren(...CAL.label(n === 1 ? (d.buttonAgain || "Encore !") : ["Encore !", "Toujours plus", "OK, t'as compris le principe", "Encore !"][n % 4], "party-popper"));
    } }, CAL.label(d.buttonLabel || "Que la fête commence", "party-popper"));
    root.append(h("div", { class: "stack" }, btn), after);
  };

  /* ---------- Mot doux / anecdote ---------- */
  M.note = function (root, d, ctx) {
    if (d.photo) root.append(CAL.photo(d.photo, d.caption));
    root.append(h("div", { class: "letter" }, CAL.richEl(d.text), d.signature !== false ? h("p", { class: "signature" }, CAL.tpl(d.signature || "{moi}")) : null));
    if (d.ps) root.append(CAL.richEl(d.ps, "muted small"));
    if (!d.ask) return;
    // question posée à la fin du mot : sa réponse t'est envoyée
    const st = ctx.state({ answer: "", sentAt: 0 });
    const ta = h("textarea", { class: "input", rows: 3, placeholder: CAL.tpl(d.ask.placeholder || "Ta réponse…") });
    ta.value = st.answer || "";
    const sentNote = h("p", { class: "muted small center" });
    const showSent = () => { sentNote.textContent = st.sentAt ? `Envoyé à ${C.myName} le ${CAL.fmt(new Date(st.sentAt))}. Tu peux encore la modifier.` : ""; };
    const btn = h("button", { class: "btn btn-primary", onclick: (e) => {
      const v = ta.value.trim(); if (!v) { ta.focus(); return; }
      st.answer = v; st.sentAt = Date.now(); ctx.save(st); showSent();
      CAL.notify(`${C.herName} répond à « ${CAL.tpl(d.ask.question)} » : ${v}`, { kind: "answer" });
      CAL.burstFrom(e.currentTarget, { count: 60 });
    } }, CAL.label(d.ask.button || "Envoyer à {moi}", "send"));
    showSent();
    root.append(h("div", { class: "panel ask" }, h("p", { class: "ask-q" }, CAL.tpl(d.ask.question)), ta, h("div", { class: "actions" }, btn), sentNote));
  };

  /* ---------- Défi (photo, vocal, petit message…) ---------- */
  M.challenge = function (root, d, ctx) {
    const st = ctx.state({ done: false });
    root.append(CAL.richEl(d.text));
    if (d.ideas) root.append(h("ul", { class: "chips-list" }, d.ideas.map((i) => typeof i === "string" ? h("li", null, CAL.tpl(i)) : h("li", null, CAL.icon(i.icon, "ico-accent"), h("span", null, CAL.tpl(i.text))))));
    if (d.rule) root.append(h("p", { class: "muted small center" }, CAL.tpl(d.rule)));
    const doneBtn = h("button", { class: "btn btn-ghost" + (st.done ? " is-on" : ""), onclick: (e) => {
      st.done = !st.done; ctx.save(st);
      doneBtn.classList.toggle("is-on", st.done);
      doneBtn.replaceChildren(...(st.done ? CAL.label("Défi relevé", "check") : CAL.label("Marquer comme relevé")));
      if (st.done) CAL.burstFrom(e.currentTarget, { count: 80 });
    } }, st.done ? CAL.label("Défi relevé", "check") : CAL.label("Marquer comme relevé"));
    root.append(h("div", { class: "actions" },
      h("button", { class: "btn btn-primary", onclick: () => CAL.notify(d.sendText || "Défi relevé !") }, CAL.label(d.sendLabel || "Envoyer à {moi}", "send")),
      doneBtn));
  };

  /* ---------- Bon(s) ---------- */
  M.coupon = function (root, d) {
    root.append(CAL.richEl(d.text));
    (d.coupons || [d.coupon]).forEach((cp, i) => root.append(CAL.couponEl(cp, `d${d.day}_${i}`)));
    root.append(h("p", { class: "muted small center" }, "Retrouve tous tes bons avec le bouton ", CAL.icon("ticket", "ico-sm"), " en haut."));
  };

  /* ---------- Playlist ---------- */
  M.playlist = function (root, d) {
    root.append(CAL.richEl(d.text));
    if (d.url) root.append(CAL.embedEl(d.url, d.height));
    if (d.tracks) root.append(h("ol", { class: "tracks" }, d.tracks.map((t) => h("li", null, CAL.tpl(t)))));
    if (d.url && !/\[à compléter/i.test(d.url)) root.append(h("div", { class: "center" }, h("a", { class: "btn btn-ghost", href: d.url, target: "_blank", rel: "noopener" }, CAL.label(d.linkLabel || "Ouvrir dans l'appli", "arrow-up-right", true))));
    if (d.after) root.append(h("div", { class: "letter" }, CAL.richEl(d.after), d.signature ? h("p", { class: "signature" }, CAL.tpl(d.signature)) : null));
  };

  /* ---------- Lieu à découvrir ---------- */
  M.place = function (root, d, ctx) {
    const st = ctx.state({ want: false });
    root.append(CAL.richEl(d.intro));
    const map = d.mapUrl || (d.address ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(d.address) : null);
    const want = h("button", { class: "btn btn-primary" + (st.want ? " is-on" : ""), onclick: (e) => {
      st.want = true; ctx.save(st);
      want.classList.add("is-on"); want.replaceChildren(...CAL.label("Noté", "heart"));
      CAL.burstFrom(e.currentTarget, { count: 70 });
      CAL.notify(d.sendText || `J'ai trop envie qu'on aille à ${CAL.tpl(d.name)} !`);
    } }, st.want ? CAL.label("Noté", "heart") : CAL.label(d.wantLabel || "J'ai envie, on y va !", "heart"));
    root.append(h("article", { class: "place" },
      CAL.photo(d.photo, null, "place-photo"),
      h("div", { class: "place-body" },
        h("p", { class: "eyebrow" }, CAL.tpl(d.kicker || "Lieu à découvrir ensemble")),
        h("h3", { class: "place-name" }, CAL.tpl(d.name)),
        d.address ? h("p", { class: "muted small with-ico" }, CAL.icon("map-pin", "ico-sm"), CAL.tpl(d.address)) : null,
        CAL.richEl(d.text))),
      h("div", { class: "actions" }, want, map ? h("a", { class: "btn btn-ghost", href: map, target: "_blank", rel: "noopener" }, CAL.label("Voir sur la carte", "arrow-up-right", true)) : null));
  };

  /* ---------- Compteur de jours ensemble ---------- */
  M.counter = function (root, d, ctx) {
    const since = CAL.parseDateTime(d.since || C.togetherSince);
    if (d.photo) root.append(CAL.photo(d.photo, d.caption));
    root.append(CAL.richEl(d.text));
    const big = h("div", { class: "big-number" });
    const sub = h("div", { class: "counter-sub" });
    const facts = h("ul", { class: "facts" });
    root.append(h("div", { class: "panel" }, h("p", { class: "eyebrow" }, "Ensemble depuis le " + CAL.fmt(since, { year: true })), big, sub), facts);
    const tick = () => {
      const now = CAL.now(), ms = now - since;
      const days = Math.floor(ms / 864e5);
      big.textContent = days.toLocaleString("fr-FR");
      sub.textContent = `jours, ${Math.floor(ms / 36e5) % 24} h ${String(Math.floor(ms / 6e4) % 60).padStart(2, "0")} min ${String(Math.floor(ms / 1e3) % 60).padStart(2, "0")} s`;
      const vars = {
        jours: days, semaines: Math.floor(days / 7), heures: Math.floor(ms / 36e5).toLocaleString("fr-FR"),
        minutes: Math.floor(ms / 6e4).toLocaleString("fr-FR"), battements: Math.floor((ms / 6e4) * 70).toLocaleString("fr-FR"),
        resteJours: Math.max(0, CAL.daysBetween(CAL.today(), CAL.parseDateTime(C.reunion))),
      };
      const fill = (s) => CAL.tpl(s).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
      facts.replaceChildren(...(d.facts || []).map((f) => h("li", { html: CAL.rich(fill(f)).replace(/^<p>|<\/p>$/g, "") })));
    };
    tick();
    const id = setInterval(tick, 1000);
    ctx.cleanup(() => clearInterval(id));
    if (d.after) root.append(CAL.richEl(d.after));
  };

  /* ---------- Indice sur la soirée du 25 ---------- */
  M.clue = function (root, d, ctx) {
    const clues = ctx.cases.filter((c) => c.type === "clue");
    const n = clues.indexOf(d) + 1;
    root.append(CAL.richEl(d.text));
    root.append(h("div", { class: "clue-card" },
      h("div", { class: "clue-num" }, `Indice ${n}/${clues.length}`),
      h("div", { class: "clue-ico" }, CAL.icon(d.clueIcon || "search")),
      h("p", { class: "clue-text" }, CAL.tpl(d.clue))));
    const before = clues.filter((c) => c !== d && CAL.isUnlocked(c) && c.date < d.date);
    if (before.length) root.append(h("div", { class: "clue-history" },
      h("p", { class: "eyebrow" }, "Indices déjà trouvés"),
      h("ol", null, before.map((c) => h("li", null, CAL.icon(c.clueIcon || "search", "ico-sm ico-accent"), h("span", null, CAL.tpl(c.clue)))))));
    const st = ctx.state({ guess: "" });
    if (d.allowGuess !== false) {
      const inp = h("input", { class: "input", placeholder: "Ta théorie…", value: st.guess, maxlength: 140 });
      root.append(h("form", { class: "guess-row", onsubmit: (e) => {
        e.preventDefault();
        if (!inp.value.trim()) return;
        st.guess = inp.value.trim(); ctx.save(st);
        CAL.notify(`Ma théorie après l'indice ${n} : « ${st.guess} »`);
      } }, inp, h("button", { class: "btn btn-ghost", type: "submit" }, CAL.label("Envoyer ma théorie", "send"))));
    }
  };

  /* ---------- Final : 25 janvier ---------- */
  M.finale = function (root, d, ctx) {
    if (d.game && CAL.runnerEl) root.append(CAL.runnerEl(d.game, ctx));
    if (d.photo) root.append(CAL.photo(d.photo, d.caption));
    root.append(h("div", { class: "letter" }, CAL.richEl(d.text), h("p", { class: "signature" }, CAL.tpl(d.signature || "{moi}"))));
    root.append(h("div", { class: "panel" },
      h("p", { class: "eyebrow" }, CAL.tpl(d.countdownLabel || "Avant de te serrer dans mes bras")),
      CAL.countdownEl(CAL.parseDateTime(d.target || C.reunion), ctx, { doneText: d.countdownDone || "Tu es là." })));
    const btn = h("button", { class: "btn btn-primary btn-big", onclick: () => CAL.confetti({ count: 260, hearts: 0.7 }) }, CAL.label(d.buttonLabel || "Bienvenue à la maison", "heart"));
    root.append(h("div", { class: "stack" }, btn));
    if (d.coupon) root.append(CAL.couponEl(d.coupon, `d${d.day}_0`));
    const unused = CAL.allCoupons().filter(({ id, c }) => c !== d && !CAL.store.get("coupon_" + id, null));
    if (unused.length) root.append(h("div", { class: "panel" },
      h("p", { class: "eyebrow" }, "Tes bons encore à réclamer"),
      h("ul", { class: "facts" }, unused.map(({ cp }) => h("li", { class: "with-ico" }, CAL.icon(cp.icon || "ticket", "ico-accent"), h("span", null, CAL.tpl(cp.title)))))));
    const capsule = ctx.cases.find((c) => c.type === "capsule");
    if (capsule && CAL.store.get("c_" + capsule.day, {}).sealedAt)
      root.append(h("p", { class: "muted small center" }, `Ta capsule temporelle dort bien au chaud jusqu'au ${CAL.fmt(CAL.parseDate(capsule.unlockDate || C.capsuleUnlock), { year: true })}.`));
    setTimeout(() => CAL.confetti({ count: 120, hearts: 0.8 }), 500);
  };

  /* ---------- Bingo des vacances (cochable pendant tout le séjour) ---------- */
  M.bingo = function (root, d, ctx) {
    const st = ctx.state({ done: [], lines: 0, full: false });
    const N = 3, cells = d.missions.slice(0, 9);
    const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    root.append(CAL.richEl(d.intro));
    const grid = h("div", { class: "bingo" });
    const meta = h("div", { class: "bingo-meta" });
    const banner = h("div");
    root.append(grid, meta, banner);
    const send = h("button", { class: "btn btn-ghost", onclick: () => CAL.notify(`Bingo des vacances : ${st.done.length}/9\n` + st.done.map((i) => "- " + CAL.tpl(cells[i])).join("\n")) }, CAL.label(d.sendLabel || "Envoyer ma grille à {moi}", "send"));
    root.append(h("div", { class: "actions" }, send));
    if (d.after) root.append(CAL.richEl(d.after, "muted small"));
    const lineList = () => LINES.filter((l) => l.every((i) => st.done.includes(i)));
    function render() {
      const ls = lineList(), inLine = new Set(ls.flat());
      grid.replaceChildren(...cells.map((txt, i) => h("button", {
        class: "bingo-cell" + (st.done.includes(i) ? " on" : "") + (inLine.has(i) ? " line" : ""),
        "aria-pressed": st.done.includes(i) ? "true" : "false",
        onclick: (e) => toggle(i, e.currentTarget),
      }, CAL.tpl(txt))));
      meta.replaceChildren(h("span", null, `${st.done.length}/9 cochées`), h("span", null, ls.length ? `${ls.length} ligne${ls.length > 1 ? "s" : ""}` : "Aucune ligne pour l'instant"));
    }
    function toggle(i, el) {
      const k = st.done.indexOf(i);
      if (k >= 0) st.done.splice(k, 1); else { st.done.push(i); CAL.sound("tick"); }
      const ls = lineList().length;
      if (ls > st.lines) {
        CAL.burstFrom(el, { count: 120 });
        CAL.sound("tada");
        banner.replaceChildren(h("p", { class: "bingo-banner" }, "Bingo !"));
        CAL.notify(`${CAL.config.herName} a fait une ligne au bingo des vacances (${ls} au total).`, { silent: true, kind: "bingo" });
      }
      if (st.done.length === 9 && !st.full) {
        st.full = true;
        setTimeout(() => CAL.confetti({ count: 260, hearts: 0.7 }), 300);
        banner.replaceChildren(h("p", { class: "bingo-banner" }, "Carton plein !"), CAL.richEl(d.fullText));
        CAL.notify(`Carton plein ! ${CAL.config.herName} a coché les 9 cases du bingo.`, { silent: true, kind: "bingo" });
      }
      st.lines = ls; ctx.save(st); render();
    }
    render();
  };

  /* ---------- Ta playlist pour moi (elle t'envoie ses morceaux) ---------- */
  M.songs = function (root, d, ctx) {
    const n = d.count || 5;
    const st = ctx.state({ songs: Array.from({ length: n }, () => ({ t: "", why: "" })), sent: false });
    root.append(CAL.richEl(d.intro));
    const list = h("div", { class: "songs" });
    st.songs.forEach((sg, i) => {
      const t = h("input", { class: "input", placeholder: d.placeholder || "Titre – artiste", value: sg.t, maxlength: 120, oninput: (e) => { sg.t = e.target.value; ctx.save(st); } });
      const w = h("input", { class: "input why", placeholder: d.whyPlaceholder || "Pourquoi celle-là ? (facultatif)", value: sg.why, maxlength: 160, oninput: (e) => { sg.why = e.target.value; ctx.save(st); } });
      list.append(h("div", { class: "song" }, h("span", { class: "song-n" }, i + 1), t, w));
    });
    const status = h("p", { class: "muted small" });
    const btn = h("button", { class: "btn btn-primary", onclick: async (e) => {
      const filled = st.songs.filter((x) => x.t.trim());
      if (filled.length < (d.min || 3)) { CAL.toast(`Mets-en au moins ${d.min || 3}.`); return; }
      const txt = `${CAL.tpl(d.sendTitle || "Ma playlist pour toi")}\n\n` + filled.map((x, i) => `${i + 1}. ${x.t.trim()}${x.why.trim() ? "\n   " + x.why.trim() : ""}`).join("\n");
      st.sent = true; ctx.save(st);
      CAL.burstFrom(e.currentTarget, { count: 80 });
      await CAL.notify(txt, { kind: "songs" });
      status.textContent = CAL.tpl(d.sentText || "Envoyé. {moi} les écoute ce soir.");
      btn.replaceChildren(...CAL.label("Renvoyer ma playlist", "send"));
    } }, st.sent ? CAL.label("Renvoyer ma playlist", "send") : CAL.label(d.sendLabel || "Envoyer ma playlist à {moi}", "send"));
    if (st.sent) status.textContent = CAL.tpl(d.sentText || "Envoyé. {moi} les écoute ce soir.");
    root.append(list, h("div", { class: "actions" }, btn), status);
    if (d.after) root.append(h("div", { class: "letter" }, CAL.richEl(d.after), h("p", { class: "signature" }, CAL.tpl(d.signature || "{moi}"))));
  };
})();