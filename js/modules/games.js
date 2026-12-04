/* Mini-jeux : wordle (Sutom), quiz, truefalse, memory, flipcards, poll */
(function () {
  const { h } = CAL, M = CAL.modules;
  const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z]/g, "");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- Devinette de mot (style Sutom : 1re lettre donnée) ---------- */
  M.wordle = function (root, d, ctx) {
    const word = norm(d.word), L = word.length, tries = d.tries || 6, giveFirst = d.revealFirst !== false;
    const st = ctx.state({ guesses: [], done: false, won: false });
    let cur = giveFirst ? word[0] : "", skipped = false;
    root.append(CAL.richEl(d.intro));
    root.append(h("p", { class: "muted small center" }, `${L} lettres · ${tries} essais${giveFirst ? " · la 1re lettre est offerte" : ""}`));
    const board = h("div", { class: "wd-board", style: { "--cols": L } });
    const kb = h("div", { class: "wd-kb" });
    const result = h("div", { class: "wd-result" });
    root.append(board, result, kb);

    const score = (g) => {
      const res = Array(L).fill("absent"), cnt = {};
      for (let i = 0; i < L; i++) if (g[i] === word[i]) res[i] = "correct"; else cnt[word[i]] = (cnt[word[i]] || 0) + 1;
      for (let i = 0; i < L; i++) if (res[i] !== "correct" && cnt[g[i]] > 0) { res[i] = "present"; cnt[g[i]]--; }
      return res;
    };
    const known = () => { const k = Array(L).fill(""); if (giveFirst) k[0] = word[0]; st.guesses.forEach((g) => score(g).forEach((r, i) => { if (r === "correct") k[i] = g[i]; })); return k; };

    function drawBoard(animateRow) {
      board.replaceChildren();
      const k = known();
      for (let r = 0; r < tries; r++) {
        const row = h("div", { class: "wd-row" });
        const g = st.guesses[r];
        const sc = g ? score(g) : null;
        for (let i = 0; i < L; i++) {
          let ch = "", cls = "wd-cell";
          if (g) { ch = g[i]; cls += " " + sc[i] + (r === animateRow ? " flip" : ""); }
          else if (r === st.guesses.length && !st.done) {
            if (cur[i]) { ch = cur[i]; cls += " typed"; } else if (k[i]) { ch = k[i]; cls += " hint"; }
          }
          row.append(h("div", { class: cls, style: { "--d": i * 90 + "ms" } }, ch));
        }
        board.append(row);
      }
    }
    function drawKb() {
      const best = {};
      const rank = { correct: 3, present: 2, absent: 1 };
      st.guesses.forEach((g) => score(g).forEach((r, i) => { if (!best[g[i]] || rank[r] > rank[best[g[i]]]) best[g[i]] = r; }));
      const rows = [[..."AZERTYUIOP"], [..."QSDFGHJKLM"], ["BACK", ..."WXCVBN", "ENTER"]];
      kb.replaceChildren(...rows.map((row) => h("div", { class: "wd-kb-row" },
        row.map((ch) => h("button", {
          class: "wd-key " + (best[ch] || "") + (ch.length > 1 ? " wide" : ""), type: "button",
          "aria-label": ch === "ENTER" ? "Valider" : ch === "BACK" ? "Effacer" : ch,
          onclick: () => press(ch),
        }, ch === "ENTER" ? CAL.icon("corner-down-left") : ch === "BACK" ? CAL.icon("delete") : ch)))));
      kb.hidden = st.done;
    }
    function drawResult() {
      result.replaceChildren();
      if (!st.done) return;
      result.append(h("div", { class: "panel" },
        h("p", { class: "eyebrow" }, st.won ? `Trouvé en ${st.guesses.length} essai${st.guesses.length > 1 ? "s" : ""} !` : `Le mot était ${word}`),
        CAL.richEl(st.won ? d.winText : d.loseText || d.winText)));
    }
    function press(key) {
      if (st.done) return;
      if (key === "BACK") { if (cur.length > (giveFirst ? 1 : 0)) cur = cur.slice(0, -1); if (cur.length <= 1) skipped = false; }
      else if (key === "ENTER") {
        if (cur.length < L) { board.children[st.guesses.length]?.classList.add("shake"); setTimeout(() => board.children[st.guesses.length]?.classList.remove("shake"), 500); CAL.toast("Il manque des lettres !"); return; }
        st.guesses.push(cur);
        const row = st.guesses.length - 1;
        if (cur === word) { st.done = st.won = true; }
        else if (st.guesses.length >= tries) st.done = true;
        ctx.save(st);
        cur = giveFirst ? word[0] : ""; skipped = false;
        drawBoard(row); drawKb();
        setTimeout(() => { drawResult(); if (st.won) CAL.confetti({ count: 180 }); }, L * 90 + 450);
        return;
      } else if (/^[A-Z]$/.test(key) && cur.length < L) { if (giveFirst && cur.length === 1 && key === word[0] && !skipped) { skipped = true; } else cur += key; }
      drawBoard();
    }
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "Enter") { e.preventDefault(); press("ENTER"); }
      else if (e.key === "Backspace") press("BACK");
      else { const k = norm(e.key); if (k.length === 1) press(k); }
    };
    document.addEventListener("keydown", onKey);
    ctx.cleanup(() => document.removeEventListener("keydown", onKey));
    drawBoard(); drawKb(); drawResult();
  };

  /* ---------- Quiz (QCM) ---------- */
  M.quiz = function (root, d, ctx) {
    const qs = d.questions;
    const st = ctx.state({ i: 0, answers: [] });
    root.append(CAL.richEl(d.intro));
    const stage = h("div", { class: "quiz" });
    root.append(stage);
    function render() {
      stage.replaceChildren();
      if (st.i >= qs.length) return renderEnd();
      const q = qs[st.i];
      const dots = h("div", { class: "quiz-dots" }, qs.map((_, k) => h("span", { class: k < st.i ? (st.answers[k] ? "ok" : "ko") : k === st.i ? "cur" : "" })));
      const comment = h("div", { class: "quiz-comment", hidden: true });
      const next = h("button", { class: "btn btn-primary", hidden: true, onclick: () => { st.i++; ctx.save(st); render(); } }, st.i === qs.length - 1 ? CAL.label("Voir mon score") : CAL.label("Question suivante", "arrow-right", true));
      const opts = h("div", { class: "quiz-opts" + (q.options.length === 2 ? " two" : "") }, q.options.map((o, k) => h("button", {
        class: "quiz-opt", onclick: (e) => {
          if (opts.dataset.locked) return;
          opts.dataset.locked = 1;
          const good = [].concat(q.answer);
          const ok = good.includes(k);
          st.answers[st.i] = ok;
          [...opts.children].forEach((b, j) => { if (good.includes(j)) b.classList.add("right"); else if (j === k) b.classList.add("wrong"); b.disabled = true; });
          comment.replaceChildren(h("strong", null, ok ? (q.yes || d.yes || "Bonne réponse ! ") : (q.no || d.no || "Raté… ")), " ", ...(q.comment ? [h("span", { html: CAL.rich(q.comment).replace(/^<p>|<\/p>$/g, "") })] : []));
          comment.hidden = false; next.hidden = false;
          if (ok) CAL.burstFrom(e.currentTarget, { count: 40, spread: 1 });
        },
      }, CAL.tpl(o))));
      stage.append(dots, h("p", { class: "quiz-count" }, `${d.label || "Question"} ${st.i + 1}/${qs.length}`), h("h3", { class: "quiz-q" }, CAL.tpl(q.q)), opts, comment, h("div", null, next));
    }
    function renderEnd() {
      const score = st.answers.filter(Boolean).length;
      const res = (d.results || []).slice().sort((a, b) => b.min - a.min).find((r) => score >= r.min);
      stage.append(h("div", { class: "panel" },
        h("p", { class: "eyebrow" }, "Ton score"),
        h("div", { class: "big-number" }, `${score}/${qs.length}`),
        res ? h("h3", { class: "quiz-res-title" }, CAL.tpl(res.title || "")) : null,
        res ? CAL.richEl(res.text) : null),
        h("div", { class: "actions" },
          h("button", { class: "btn btn-primary", onclick: () => CAL.notify((d.sendText || "J'ai eu {score}/{total} au quiz !").replace("{score}", score).replace("{total}", qs.length)) }, CAL.label("Envoyer mon score", "send")),
          h("button", { class: "btn btn-ghost", onclick: () => { st.i = 0; st.answers = []; ctx.save(st); render(); } }, "Rejouer")));
      if (score >= qs.length - 1) setTimeout(() => CAL.confetti({ count: 160 }), 200);
    }
    render();
  };

  /* ---------- Vrai / Faux (s'appuie sur le quiz) ---------- */
  M.truefalse = function (root, d, ctx) {
    M.quiz(root, Object.assign({ label: "Affirmation", yes: "Exact ! ", no: "Eh non ! " }, d, {
      questions: d.statements.map((s) => ({ q: s.s, options: ["Vrai", "Faux"], answer: s.answer ? 0 : 1, comment: s.comment })),
    }), ctx);
  };

  /* ---------- Memory ---------- */
  M.memory = function (root, d, ctx) {
    const st = ctx.state({ best: null });
    root.append(CAL.richEl(d.intro));
    const info = h("p", { class: "muted small center" });
    const grid = h("div", { class: "mem-grid", style: { "--cols": d.cols || 4 } });
    const end = h("div");
    root.append(info, grid, end);
    let deck, open, found, moves, lock;
    function start() {
      deck = shuffle([...d.pairs, ...d.pairs]); open = []; found = 0; moves = 0; lock = false; end.replaceChildren();
      grid.replaceChildren(...deck.map((sym, i) => {
        const card = h("button", { class: "mem-card", "aria-label": "Carte " + (i + 1), onclick: () => flip(card, i) },
          h("span", { class: "mem-back" }, CAL.icon(d.back || "heart")), h("span", { class: "mem-front" }, (window.CAL_ICONS || {})[sym] ? CAL.icon(sym) : sym));
        return card;
      }));
      upd();
    }
    const upd = () => (info.textContent = `${moves} coup${moves > 1 ? "s" : ""} · ${found}/${d.pairs.length} paires${st.best ? " · record : " + st.best : ""}`);
    function flip(card, i) {
      if (lock || card.classList.contains("up")) return;
      card.classList.add("up"); open.push([card, i]);
      if (open.length < 2) return;
      moves++;
      const [[c1, i1], [c2, i2]] = open;
      if (deck[i1] === deck[i2]) {
        found++; c1.classList.add("matched"); c2.classList.add("matched"); open = [];
        if (found === d.pairs.length) {
          if (!st.best || moves < st.best) { st.best = moves; ctx.save(st); }
          setTimeout(() => {
            CAL.confetti({ count: 160 });
            end.replaceChildren(h("div", { class: "panel" }, h("p", { class: "eyebrow" }, `Bravo, ${moves} coups !`), CAL.richEl(d.winText)),
              h("div", { class: "center" }, h("button", { class: "btn btn-ghost", onclick: start }, "Rejouer")));
          }, 450);
        }
      } else { lock = true; setTimeout(() => { c1.classList.remove("up"); c2.classList.remove("up"); open = []; lock = false; }, 850); }
      upd();
    }
    start();
  };

  /* ---------- Cartes retournables ---------- */
  M.flipcards = function (root, d, ctx) {
    const st = ctx.state({ seen: [] });
    root.append(CAL.richEl(d.intro));
    const count = h("p", { class: "muted small center" });
    const end = CAL.richEl(d.allText, "reveal");
    const upd = () => { count.textContent = `${st.seen.length}/${d.cards.length} découvertes`; if (end) end.hidden = st.seen.length < d.cards.length; };
    const grid = h("div", { class: "flip-grid" }, d.cards.map((c, i) => {
      const card = typeof c === "string" ? { back: c } : c;
      const el = h("button", { class: "flip" + (st.seen.includes(i) ? " seen" : ""), onclick: () => {
        el.classList.toggle("up");
        if (!st.seen.includes(i)) {
          st.seen.push(i); ctx.save(st); el.classList.add("seen"); upd();
          if (st.seen.length === d.cards.length) setTimeout(() => CAL.confetti({ count: 140, hearts: 0.8 }), 400);
        }
      } },
        h("span", { class: "flip-inner" },
          h("span", { class: "flip-front" }, h("small", null, CAL.tpl(card.front || `${d.frontLabel || "Raison"} n°${i + 1}`)), CAL.icon(card.icon || d.icon || "heart", "flip-ico")),
          h("span", { class: "flip-back" }, CAL.tpl(card.back))));
      return el;
    }));
    root.append(count, grid, end);
    upd();
  };

  /* ---------- Sondage / « Tu préfères » ---------- */
  M.poll = function (root, d, ctx) {
    const st = ctx.state({ answers: {}, sent: false });
    root.append(CAL.richEl(d.intro));
    const form = h("div", { class: "poll" });
    root.append(form);
    function render() {
      form.replaceChildren();
      d.questions.forEach((q, qi) => {
        const val = st.answers[qi] || (q.multi ? [] : "");
        const chips = h("div", { class: "chips" + (q.options.length === 2 && q.versus ? " versus" : "") }, q.options.map((o) => {
          const on = q.multi ? val.includes(o) : val === o;
          return h("button", { class: "chip" + (on ? " on" : ""), type: "button", onclick: () => {
            if (q.multi) { const a = (st.answers[qi] || []).slice(); const p = a.indexOf(o); p >= 0 ? a.splice(p, 1) : a.push(o); st.answers[qi] = a; }
            else st.answers[qi] = o;
            ctx.save(st); render();
          } }, CAL.tpl(o));
        }));
        const block = h("div", { class: "poll-q" }, h("p", { class: "poll-title" }, h("span", null, qi + 1), CAL.tpl(q.q), q.multi ? h("small", null, " (plusieurs choix)") : null), chips);
        if (q.other) {
          const other = h("input", { class: "input", placeholder: q.otherLabel || "Autre idée…", value: st.answers[qi + "_other"] || "", oninput: (e) => { st.answers[qi + "_other"] = e.target.value; ctx.save(st); } });
          block.append(other);
        }
        form.append(block);
      });
      form.append(h("div", { class: "actions" }, h("button", { class: "btn btn-primary", onclick: send }, st.sent ? CAL.label("Renvoyer mes réponses", "send") : CAL.label(d.sendLabel || "Envoyer mes réponses à {moi}", "send"))));
      if (st.sent) form.append(h("p", { class: "muted small center" }, "Réponses envoyées. Tu peux encore les modifier."));
    }
    function send(e) {
      const lines = d.questions.map((q, qi) => {
        let a = st.answers[qi]; a = Array.isArray(a) ? a.join(", ") : a || "";
        const o = (st.answers[qi + "_other"] || "").trim();
        return `- ${CAL.tpl(q.q)}\n   ${[a, o].filter(Boolean).join(" + ") || "(pas de réponse)"}`;
      });
      if (d.questions.some((q, qi) => !(st.answers[qi] && st.answers[qi].length) && !(st.answers[qi + "_other"] || "").trim())) { CAL.toast("Réponds à toutes les questions d'abord."); return; }
      st.sent = true; ctx.save(st);
      CAL.notify(`${CAL.tpl(d.sendTitle || "Mes réponses")}\n\n${lines.join("\n")}`);
      CAL.burstFrom(e.currentTarget, { count: 70 });
      render();
    }
    render();
  };
})();
