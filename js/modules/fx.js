/* Modules visuels : scratch, fireworks, wheel, capsule, certificate */
(function () {
  const { h } = CAL, M = CAL.modules, C = CAL.config;
  const dprOf = () => Math.min(window.devicePixelRatio || 1, 2);

  /* ---------- Carte à gratter ---------- */
  M.scratch = function (root, d, ctx) {
    const st = ctx.state({ revealed: false });
    root.append(CAL.richEl(d.intro));
    const content = h("div", { class: "scratch-content" }, CAL.photo(d.photo, d.caption), h("div", { class: "letter" }, CAL.richEl(d.message), d.signature !== false ? h("p", { class: "signature" }, CAL.tpl(d.signature || "{moi}")) : null));
    const card = h("div", { class: "scratch" }, content);
    root.append(card);
    // vidéo (tuto…) : n'apparaît qu'une fois la carte grattée, pour ne rien dévoiler
    const extra = () => d.video ? h("div", { class: "video-block" },
      d.videoTitle ? h("p", { class: "eyebrow" }, CAL.tpl(d.videoTitle)) : null,
      d.videoText ? CAL.richEl(d.videoText) : null,
      CAL.embedEl(d.video)) : null;
    if (st.revealed) { const x = extra(); if (x) root.append(x); return; }
    const cv = h("canvas", { class: "scratch-canvas", "aria-label": "Zone à gratter" });
    const skip = h("button", { class: "linkish", onclick: () => reveal() }, "Pas la patience ? Tout révéler");
    card.append(cv);
    root.append(h("p", { class: "center" }, skip));
    const g = cv.getContext("2d");
    let started = false, moves = 0, last = null, done = false;
    function paint() {
      if (started) return;
      const r = card.getBoundingClientRect(), dpr = dprOf();
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const grd = g.createLinearGradient(0, 0, r.width, r.height);
      grd.addColorStop(0, "#D9B36A"); grd.addColorStop(0.5, "#D49AA2"); grd.addColorStop(1, "#B88A3A");
      g.fillStyle = grd; g.fillRect(0, 0, r.width, r.height);
      g.fillStyle = "rgba(255,255,255,.22)";
      for (let i = 0; i < 90; i++) { g.save(); g.translate(Math.random() * r.width, Math.random() * r.height); CAL.heartPath(g, 4 + Math.random() * 8); g.restore(); }
      g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "400 22px Gloock, Georgia, serif";
      g.fillText(CAL.tpl(d.coverText || "Gratte ici"), r.width / 2, r.height / 2);
      g.font = "500 14px Karla, sans-serif";
      g.fillText("avec le doigt ou la souris", r.width / 2, r.height / 2 + 26);
    }
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    function scratchTo(p) {
      g.globalCompositeOperation = "destination-out";
      g.lineWidth = 46; g.lineCap = g.lineJoin = "round";
      g.beginPath(); g.moveTo((last || p).x, (last || p).y); g.lineTo(p.x, p.y); g.stroke();
      last = p;
      if (++moves % 12 === 0) check();
    }
    function check() {
      const { width: w, height: hh } = cv, data = g.getImageData(0, 0, w, hh).data;
      let clear = 0, tot = 0;
      for (let i = 3; i < data.length; i += 4 * 24) { tot++; if (data[i] < 40) clear++; }
      if (clear / tot > (d.threshold || 0.5)) reveal();
    }
    function reveal() {
      if (done) return; done = true;
      st.revealed = true; ctx.save(st);
      cv.classList.add("gone"); skip.remove();
      setTimeout(() => cv.remove(), 700);
      CAL.confetti({ count: 150, hearts: 0.7 });
      const x = extra(); if (x) { x.classList.add("rise"); root.append(x); }
    }
    cv.addEventListener("pointerdown", (e) => { started = true; cv.setPointerCapture(e.pointerId); last = null; scratchTo(pos(e)); });
    cv.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "touch") { if (cv.hasPointerCapture(e.pointerId)) scratchTo(pos(e)); } });
    cv.addEventListener("pointerup", () => { last = null; check(); });
    requestAnimationFrame(paint);
    card.querySelectorAll("img").forEach((img) => img.addEventListener("load", paint));
    card.querySelectorAll("img").forEach((img) => img.addEventListener("error", () => setTimeout(paint, 30)));
    if (document.fonts) document.fonts.ready.then(paint);
  };

  /* ---------- Feux d'artifice + message vocal ---------- */
  M.fireworks = function (root, d, ctx) {
    const wrap = h("div", { class: "fw" });
    const cv = h("canvas");
    const over = h("div", { class: "fw-text" }, h("span", null, CAL.tpl(d.headline || "Bonne année")), h("small", null, CAL.tpl(d.subline || "Touche le ciel pour lancer une fusée")));
    wrap.append(cv, over);
    root.append(wrap);
    const g = cv.getContext("2d");
    let W, H, rockets = [], parts = [], raf, auto = 0;
    const colors = ["#FFD27A", "#F2A7B5", "#FFFFFF", "#C9475F", "#B7E3FF", "#D9B36A"];
    function size() { const r = wrap.getBoundingClientRect(), dpr = dprOf(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function launch(tx, ty) {
      const x = tx != null ? tx : W * (0.2 + Math.random() * 0.6);
      const y = ty != null ? ty : H * (0.15 + Math.random() * 0.35);
      rockets.push({ x, y: H, tx: x, ty: y, c: colors[(Math.random() * colors.length) | 0], heart: Math.random() < 0.3 });
    }
    function explode(r) {
      const n = 70;
      for (let i = 0; i < n; i++) {
        let vx, vy;
        if (r.heart) { const t = (i / n) * Math.PI * 2; vx = (16 * Math.sin(t) ** 3) / 5; vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 5; }
        else { const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 3.6; vx = Math.cos(a) * s; vy = Math.sin(a) * s; }
        parts.push({ x: r.x, y: r.y, vx, vy, life: 1, c: Math.random() < 0.2 ? "#fff" : r.c });
      }
    }
    function frame() {
      g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      rockets = rockets.filter((r) => {
        r.y -= Math.max(3, (r.y - r.ty) * 0.06);
        g.fillStyle = r.c; g.beginPath(); g.arc(r.x, r.y, 2.2, 0, 7); g.fill();
        if (r.y - r.ty < 6) { explode(r); return false; }
        return true;
      });
      parts = parts.filter((p) => {
        p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.035; p.x += p.vx; p.y += p.vy; p.life -= 0.011;
        g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 1.8, 0, 7); g.fill();
        return p.life > 0;
      });
      g.globalAlpha = 1;
      if (++auto % 42 === 0 && auto < 42 * 30) launch();
      raf = requestAnimationFrame(frame);
    }
    cv.addEventListener("pointerdown", (e) => { const r = cv.getBoundingClientRect(); launch(e.clientX - r.left, e.clientY - r.top); auto = Math.min(auto, 42 * 20); });
    requestAnimationFrame(() => { size(); launch(); setTimeout(() => launch(), 400); frame(); });
    addEventListener("resize", size);
    ctx.cleanup(() => { cancelAnimationFrame(raf); removeEventListener("resize", size); });

    root.append(CAL.richEl(d.text));
    if (d.audio) root.append(audioPlayer(d, ctx));
  };

  function audioPlayer(d, ctx) {
    const audio = new Audio(); audio.preload = "metadata"; audio.src = d.audio;
    const btn = h("button", { class: "ap-btn", "aria-label": "Lecture" }, CAL.icon("play", "ico-fill"));
    const bar = h("div", { class: "ap-bar" }, h("div", { class: "ap-fill" }));
    const time = h("span", { class: "ap-time" }, "0:00");
    const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00");
    const box = h("div", { class: "ap" }, btn, h("div", { class: "ap-mid" }, h("div", { class: "ap-label" }, CAL.tpl(d.audioLabel || "Message vocal de {moi}")), bar), time);
    const wrap = h("div", null, box);
    btn.onclick = () => (audio.paused ? audio.play().catch(() => {}) : audio.pause());
    audio.onplay = () => btn.replaceChildren(CAL.icon("pause", "ico-fill")); audio.onpause = () => btn.replaceChildren(CAL.icon("play", "ico-fill"));
    audio.ontimeupdate = () => { bar.firstChild.style.width = (audio.currentTime / (audio.duration || 1)) * 100 + "%"; time.textContent = fmt(audio.currentTime) + " / " + fmt(audio.duration); };
    audio.onloadedmetadata = () => (time.textContent = "0:00 / " + fmt(audio.duration));
    audio.onended = () => { btn.replaceChildren(CAL.icon("play", "ico-fill")); CAL.confetti({ count: 90, hearts: 0.9 }); };
    bar.onclick = (e) => { const r = bar.getBoundingClientRect(); if (audio.duration) audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration; };
    audio.onerror = () => { box.classList.add("missing"); btn.disabled = true; time.textContent = ""; if (d.transcript) wrap.append(h("div", { class: "letter" }, CAL.richEl(d.transcript))); else bar.replaceWith(h("small", { class: "muted" }, "Fichier audio à ajouter : " + d.audio)); };
    ctx.cleanup(() => audio.pause());
    return wrap;
  }

  /* ---------- Roue des idées de rendez-vous ---------- */
  M.wheel = function (root, d, ctx) {
    const st = ctx.state({ chosen: null, rot: 0 });
    const ideas = d.ideas.map((i) => (typeof i === "string" ? { label: i } : i));
    const N = ideas.length, seg = 360 / N;
    root.append(CAL.richEl(d.intro));
    const size = 300;
    const cv = h("canvas", { class: "wheel-canvas", width: size * 2, height: size * 2, style: { transform: `rotate(${st.rot}deg)` } });
    const result = h("div", { class: "wheel-result" });
    const spinBtn = h("button", { class: "btn btn-primary btn-big", onclick: spin }, "Lancer la roue");
    root.append(h("div", { class: "wheel" }, h("div", { class: "wheel-pointer" }), cv, h("div", { class: "wheel-hub" }, CAL.icon("heart", "ico-fill"))), h("div", { class: "center stack" }, spinBtn), result);
    const g = cv.getContext("2d"); g.scale(2, 2);
    const cs = getComputedStyle(document.documentElement), v = (n, f) => cs.getPropertyValue(n).trim() || f;
    const palette = [v("--rose", "#C9475F"), v("--rose-soft", "#F1D9DB"), v("--rose-deep", "#A83650"), "#FFFFFF"];
    const ink = ["#fff", "#2B1E23", "#fff", "#2B1E23"];
    function draw() {
      const R = size / 2, cx = R, cy = R;
      for (let i = 0; i < N; i++) {
        const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / N, a1 = a0 + (2 * Math.PI) / N;
        const k = N % palette.length === 1 && i === N - 1 ? 1 : i % palette.length;
        g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R - 4, a0, a1); g.closePath();
        g.fillStyle = palette[k]; g.fill(); g.strokeStyle = "rgba(46,26,36,.12)"; g.lineWidth = 1; g.stroke();
        g.save(); g.translate(cx, cy); g.rotate(a0 + Math.PI / N);
        g.fillStyle = ink[k]; g.textAlign = "right"; g.textBaseline = "middle";
        g.font = "600 13px Karla, sans-serif";
        let t = CAL.tpl(ideas[i].short || ideas[i].label);
        while (g.measureText(t).width > R - 46 && t.length > 4) t = t.slice(0, -2) + "…";
        g.fillText(t, R - 16, 0);
        g.restore();
      }
      g.beginPath(); g.arc(cx, cy, R - 4, 0, Math.PI * 2); g.strokeStyle = "#4E2638"; g.lineWidth = 3; g.stroke();
    }
    function showResult(i, animate) {
      const idea = ideas[i];
      const isChosen = st.chosen === idea.label;
      result.replaceChildren(h("div", { class: "panel" + (animate ? " pop" : "") },
        h("p", { class: "eyebrow" }, "La roue a parlé"),
        idea.icon ? h("div", { class: "wheel-ico" }, CAL.icon(idea.icon)) : null,
        h("h3", { class: "wheel-idea" }, CAL.tpl(idea.label)),
        idea.text ? CAL.richEl(idea.text) : null,
        h("div", { class: "actions" },
          h("button", { class: "btn btn-primary" + (isChosen ? " is-on" : ""), onclick: (e) => {
            st.chosen = idea.label; ctx.save(st);
            CAL.burstFrom(e.currentTarget, { count: 90 });
            CAL.notify((d.sendText || "Pour nos retrouvailles, je choisis : {idee} !").replace("{idee}", CAL.tpl(idea.label)));
            showResult(i);
          } }, isChosen ? CAL.label("Choisie (renvoyer)", "check") : CAL.label("C'est celle-là, je préviens {moi}", "send")))));
    }
    let spinning = false;
    function spin() {
      if (spinning) return; spinning = true; spinBtn.disabled = true;
      const i = Math.floor(Math.random() * N);
      const target = (360 - (i + 0.5) * seg + (Math.random() - 0.5) * seg * 0.6 + 360) % 360;
      const cur = ((st.rot % 360) + 360) % 360;
      st.rot = st.rot + 360 * 5 + ((target - cur + 360) % 360);
      cv.style.transition = "transform 4.6s cubic-bezier(.12,.7,.18,1)";
      cv.style.transform = `rotate(${st.rot}deg)`;
      setTimeout(() => { spinning = false; spinBtn.disabled = false; spinBtn.textContent = "Relancer"; st.last = i; ctx.save(st); showResult(i, true); }, 4700);
    }
    const list = h("details", { class: "wheel-list" }, h("summary", null, "Voir toutes les idées"),
      h("ul", null, ideas.map((idea, i) => h("li", null, h("button", { class: "linkish", onclick: () => showResult(i, true) }, CAL.tpl(idea.label))))));
    root.append(list);
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(draw);
    if (st.chosen) { const i = ideas.findIndex((x) => x.label === st.chosen); if (i >= 0) showResult(i); }
  };

  /* ---------- Capsule temporelle ---------- */
  M.capsule = function (root, d, ctx) {
    const unlock = CAL.parseDate(d.unlockDate || C.capsuleUnlock);
    const st = ctx.state({ text: "", sealedAt: null });
    const stage = h("div");
    root.append(stage);
    function render() {
      stage.replaceChildren();
      if (!st.sealedAt) {
        stage.append(CAL.richEl(d.intro));
        const ta = h("textarea", { class: "input capsule-ta", rows: 8, placeholder: CAL.tpl(d.placeholder || "Chère moi du 14 juin 2027…"), oninput: (e) => { st.text = e.target.value; ctx.save(st); cnt.textContent = st.text.length + " caractères"; } });
        ta.value = st.text;
        const cnt = h("small", { class: "muted" }, st.text.length + " caractères");
        let armed = false;
        const seal = h("button", { class: "btn btn-primary", onclick: () => {
          if (st.text.trim().length < 3) { CAL.toast("Écris d'abord quelques mots."); return; }
          if (!armed) { armed = true; seal.replaceChildren(...CAL.label("Sûre ? Plus de retouche après", "lock")); seal.classList.add("is-warn"); setTimeout(() => { armed = false; seal.replaceChildren(...CAL.label("Sceller la capsule", "mail")); seal.classList.remove("is-warn"); }, 4000); return; }
          st.sealedAt = CAL.now().toISOString(); st.unlockAt = unlock.toISOString(); ctx.save(st);
          CAL.confetti({ count: 120, colors: ["#B88A3A", "#D9B36A", "#6E3149", "#fff"] });
          render();
        } }, CAL.label("Sceller la capsule", "mail"));
        stage.append(h("p", { class: "muted small" }, "Ce que tu écris est gardé sur cet appareil (enregistrement automatique)."), ta, h("div", { class: "row-between" }, cnt, seal));
        return;
      }
      if (CAL.now() < unlock) {
        stage.append(h("div", { class: "capsule-sealed" },
          h("div", { class: "wax" }, CAL.icon("heart", "ico-fill")),
          h("p", { class: "eyebrow" }, "Capsule scellée le " + CAL.fmt(new Date(st.sealedAt), { year: true })),
          h("h3", null, "Ouverture le " + CAL.fmt(unlock, { year: true })),
          CAL.countdownEl(unlock, ctx, { small: true })));
        stage.append(CAL.richEl(d.sealedText));
        const his = h("p", { class: "muted small center" });
        stage.append(his);
        hisCapsule().then((c) => { if (c.sealed || c.text) his.textContent = CAL.tpl("{moi} t'a écrit lui aussi. Même date d'ouverture."); });
        if (d.allowBackup !== false) stage.append(h("div", { class: "center" }, h("button", { class: "btn btn-ghost btn-small", onclick: () =>
          CAL.notify(`CAPSULE TEMPORELLE de {nom}\nÀ NE PAS LIRE AVANT LE ${CAL.fmt(unlock, { year: true }).toUpperCase()}\n\n\n\n\n\n\n\n\n\n${st.text}`) },
          "Mettre une copie de secours à l'abri chez {moi}".replace("{moi}", C.myName))),
          h("p", { class: "muted small center" }, "Utile si tu changes de téléphone. Il promet de ne pas la lire."));
        return;
      }
      if (!st.text && st.locked) { stage.append(h("p", { class: "muted" }, "Ta capsule est en train d'arriver… recharge la page dans un instant.")); CAL.sync && CAL.sync.pull(); return; }
      stage.append(h("p", { class: "eyebrow" }, CAL.tpl(d.myLabel || "Ton message pour {moi}, écrit le ") + CAL.fmt(new Date(st.sealedAt), { year: true })),
        h("div", { class: "letter" }, h("p", { class: "capsule-text" }, st.text)));
      const hisBox = h("div");
      stage.append(hisBox);
      hisCapsule().then((c) => { if (c.text) hisBox.append(h("p", { class: "eyebrow" }, "Et voici le mot de " + C.myName), h("div", { class: "letter" }, h("p", { class: "capsule-text" }, c.text), h("p", { class: "signature" }, C.myName))); });
      setTimeout(() => CAL.confetti({ count: 200, hearts: 0.8 }), 300);
    }
    render();
  };
  /* message de Loïs : écrit depuis son tableau de bord, gardé sur le serveur (illisible avant la date) */
  let hisCache = null;
  function hisCapsule() {
    if (!hisCache) hisCache = (CAL.apiOK ? CAL.api("/capsule") : Promise.reject()).catch(() => ({}));
    return hisCache;
  }

  /* ---------- Attestation de fin de stage ---------- */
  M.certificate = function (root, d, ctx) {
    root.append(CAL.richEl(d.intro));
    const holder = h("div", { class: "cert" }, h("div", { class: "cert-loading" }, "Impression de l'attestation…"));
    const dl = h("a", { class: "btn btn-primary", download: d.fileName || "attestation-fin-de-stage.png", href: "#" }, ...CAL.label("Télécharger l'attestation", "download"));
    root.append(holder, h("div", { class: "actions" }, dl));
    if (d.coupon) root.append(h("p", { class: "eyebrow mt" }, "Et parce qu'une réussite, ça se fête…"), CAL.couponEl(d.coupon, `d${d.day}_0`));
    if (d.portfolio && d.portfolio.url) root.append(h("div", { class: "pf-gift" },
      h("p", { class: "eyebrow" }, CAL.tpl(d.portfolio.eyebrow || "Et pour la suite…")),
      CAL.richEl(d.portfolio.text),
      h("a", { class: "btn btn-primary", href: d.portfolio.url, target: "_blank", rel: "noopener" }, CAL.label(d.portfolio.label || "Découvrir ton portfolio", "arrow-up-right", true))));
    const W = 1600, H = 1130;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    const wrap = (text, x, y, maxW, lh) => {
      const words = text.split(" "); let line = "", lines = [];
      words.forEach((w) => { const t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
      lines.push(line); lines.forEach((l, i) => g.fillText(l, x, y + i * lh)); return lines.length * lh;
    };
    async function draw() {
      try { await Promise.all(["400 80px Gloock", "400 60px 'Marck Script'", "400 30px Karla", "italic 400 30px Karla", "700 30px Karla"].map((f) => document.fonts.load(f))); } catch (e) {}
      g.fillStyle = "#FFFBF4"; g.fillRect(0, 0, W, H);
      g.strokeStyle = "#B88A3A"; g.lineWidth = 6; g.strokeRect(40, 40, W - 80, H - 80);
      g.lineWidth = 2; g.strokeRect(60, 60, W - 120, H - 120);
      [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]].forEach(([x, y]) => { g.save(); g.translate(x, y); g.fillStyle = "#C9475F"; CAL.heartPath(g, 22); g.restore(); });
      g.textAlign = "center"; g.fillStyle = "#8C7B7F"; g.font = "500 26px Karla, sans-serif";
      g.fillText(CAL.tpl(d.kicker || "Calendrier de l'Après, diplôme officieux"), W / 2, 150);
      g.fillStyle = "#2B1E23"; g.font = "400 80px Gloock, Georgia, serif";
      g.fillText(CAL.tpl(d.certTitle || "Attestation de fin de stage"), W / 2, 260);
      g.fillStyle = "#8C7B7F"; g.font = "italic 400 32px Karla, sans-serif";
      g.fillText("décernée à", W / 2, 340);
      // destinataire, en gras
      g.fillStyle = "#C9475F"; g.strokeStyle = "#C9475F"; g.lineWidth = 2.5; g.lineJoin = "round";
      let rs = 92; g.font = `400 ${rs}px Gloock, Georgia, serif`;
      const rec = CAL.tpl(d.recipient || "{nom}");
      while (g.measureText(rec).width > 1200 && rs > 50) { rs -= 4; g.font = `400 ${rs}px Gloock, Georgia, serif`; }
      g.fillText(rec, W / 2, 450); g.strokeText(rec, W / 2, 450);
      g.fillStyle = "#2B1E23"; g.font = "400 31px Karla, sans-serif";
      wrap(CAL.tpl(d.body), W / 2, 535, 1180, 47);
      // sceau, en bas au centre
      const sx = W / 2, sy = H - 178;
      g.fillStyle = "#B88A3A"; g.beginPath();
      for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = i % 2 ? 76 : 85; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
      g.closePath(); g.fill();
      g.fillStyle = "#FFFBF4"; g.beginPath(); g.arc(sx, sy, 63, 0, 7); g.fill();
      g.fillStyle = "#B88A3A"; g.beginPath(); g.arc(sx, sy, 58, 0, 7); g.fill();
      g.fillStyle = "#fff";
      const words = CAL.tpl(d.mention || "Félicitations du jury").toUpperCase().split(" ");
      const lines = words.length < 2 ? words : [words[0], words.slice(1).join(" ")];
      let fs = 19; g.font = `700 ${fs}px Karla, sans-serif`;
      while (fs > 11 && Math.max(...lines.map((l) => g.measureText(l).width)) > 96) { fs--; g.font = `700 ${fs}px Karla, sans-serif`; }
      lines.forEach((l, i) => g.fillText(l, sx, sy + (i - (lines.length - 1) / 2) * (fs + 6) + fs / 3));
      // pied
      const fy = H - 150;
      g.textAlign = "left"; g.fillStyle = "#2B1E23"; g.font = "400 28px Karla, sans-serif";
      g.fillText(CAL.tpl(d.dateLine || "Fait le " + CAL.fmt(CAL.parseDate(d.date), { year: true })), 150, fy);
      g.textAlign = "right"; g.font = "400 58px 'Marck Script', cursive"; g.fillStyle = "#4E2638";
      g.fillText(CAL.tpl(d.signature || "{moi}"), W - 150, fy - 10);
      g.strokeStyle = "#4E2638"; g.lineWidth = 2; g.beginPath(); g.moveTo(W - 520, fy + 12); g.lineTo(W - 150, fy + 12); g.stroke();
      g.font = "400 22px Karla, sans-serif"; g.fillStyle = "#8C7B7F";
      g.fillText(CAL.tpl(d.signatureRole || "Président du jury, fan n°1"), W - 150, fy + 46);
      const url = cv.toDataURL("image/png");
      dl.href = url;
      holder.replaceChildren(h("img", { src: url, alt: "Attestation de fin de stage" }));
    }
    draw();
  };
})();