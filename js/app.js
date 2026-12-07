/* =====================================================================
   CALENDRIER DE L'APRÈS — MOTEUR
   Pas besoin de modifier ce fichier pour changer le contenu.
   ===================================================================== */
(function () {
  "use strict";
  const C = window.CAL_CONFIG;
  const CAL = (window.CAL = window.CAL || {});
  CAL.config = C;
  CAL.modules = CAL.modules || {};
  const P = C.storagePrefix || "cda_";

  /* ---------- Stockage (local + synchronisé avec le serveur) ---------- */
  // Clés propres à cet appareil, jamais envoyées au serveur
  CAL.LOCAL_KEYS = /^(auth|dev|simDate|unlockAll|skipTeaser|devOpen|sound|installSeen|pushAsked|installDismissed|clockOffset|token|lovePending|_meta)$/;
  const raw = {
    get(k, d) { try { const v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(P + k); } catch (e) {} },
  };
  const stamp = (k) => {
    if (CAL.LOCAL_KEYS.test(k)) return;
    const m = raw.get("_meta", {}); m[k] = Date.now() + (CAL.clockOffset || 0); raw.set("_meta", m);
    if (CAL.sync) CAL.sync.queue(k);
  };
  CAL.store = {
    get: raw.get,
    set(k, v) { raw.set(k, v); stamp(k); },
    del(k) { raw.del(k); stamp(k); },
    /** écrit une valeur venue du serveur sans la renvoyer */
    applyRemote(k, v, t) {
      if (v === null || v === undefined) raw.del(k); else raw.set(k, v);
      const m = raw.get("_meta", {}); m[k] = t; raw.set("_meta", m);
    },
    meta: () => raw.get("_meta", {}),
    keys() {
      try { return Object.keys(localStorage).filter((k) => k.startsWith(P)).map((k) => k.slice(P.length)).filter((k) => !CAL.LOCAL_KEYS.test(k)); } catch (e) { return []; }
    },
    resetProgress() {
      try {
        Object.keys(localStorage)
          .filter((k) => k.startsWith(P) && !/^(auth|dev|simDate|unlockAll|token|devOpen|sound|clockOffset)$/.test(k.slice(P.length)))
          .forEach((k) => localStorage.removeItem(k));
      } catch (e) {}
      if (CAL.sync) CAL.sync.reset();
    },
  };

  /* ---------- DOM ---------- */
  const h = (CAL.h = function (tag, attrs, ...children) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "style" && typeof v === "object") {
        for (const [sk, sv] of Object.entries(v)) sk.startsWith("--") ? el.style.setProperty(sk, sv) : (el.style[sk] = sv);
      } else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat(Infinity)) {
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  });

  CAL.tpl = (s) => String(s == null ? "" : s).replace(/\{nom\}/g, C.herName).replace(/\{moi\}/g, C.myName);
  CAL.rich = function (s) {
    const esc = CAL.tpl(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const inline = (t) => t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>");
    return esc.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${inline(p)}</p>`).join("");
  };
  CAL.richEl = (s, cls) => (s ? h("div", { class: "rich " + (cls || ""), html: CAL.rich(s) }) : null);

  /** Icône (Lucide, voir js/icons.js). CAL.icon("heart", "ico-lg") */
  CAL.icon = function (name, cls) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "ico" + (cls ? " " + cls : ""));
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "none"); svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2"); svg.setAttribute("stroke-linecap", "round"); svg.setAttribute("stroke-linejoin", "round");
    const node = (window.CAL_ICONS || {})[name] || (window.CAL_ICONS || {}).heart || [];
    node.forEach(([tag, attrs]) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); svg.append(el); });
    return svg;
  };
  /** Contenu de bouton : libellé + icône (à gauche par défaut, à droite si right=true) */
  CAL.label = (text, icon, right) => (icon ? (right ? [CAL.tpl(text), CAL.icon(icon)] : [CAL.icon(icon), CAL.tpl(text)]) : [CAL.tpl(text)]);

  /** Image avec repli élégant si le fichier n'existe pas encore */
  CAL.photo = function (src, caption, cls) {
    if (!src) return null;
    const fig = h("figure", { class: "photo " + (cls || "") });
    const img = h("img", { src, alt: caption || "", loading: "lazy" });
    img.addEventListener("error", () => {
      img.replaceWith(h("div", { class: "photo-missing" }, CAL.icon("image-plus", "ico-xl"), h("small", null, "Photo à ajouter : " + src)));
    });
    fig.append(img);
    if (caption) fig.append(h("figcaption", null, CAL.tpl(caption)));
    return fig;
  };

  /* ---------- Dates ---------- */
  const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  CAL.parseDate = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  CAL.parseDateTime = (s) => (s.length > 10 ? new Date(s) : CAL.parseDate(s));
  CAL.iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  CAL.fmt = (d, opts = {}) => {
    const day = d.getDate() === 1 ? "1er" : d.getDate();
    return `${opts.weekday ? DAYS[d.getDay()] + " " : ""}${day} ${MONTHS[d.getMonth()]}${opts.year ? " " + d.getFullYear() : ""}`;
  };
  CAL.daysBetween = (a, b) => Math.round((CAL.parseDate(CAL.iso(b)) - CAL.parseDate(CAL.iso(a))) / 864e5);

  /* ---------- Mode test ---------- */
  const qs = new URLSearchParams(location.search);
  if (qs.has("dev")) {
    if (sha256js(qs.get("dev")) === C.devKeyHash) { CAL.store.set("dev", true); CAL.store.set("auth", true); CAL.store.set("skipTeaser", true); CAL.store.set("token", sha256js("cda-token:" + qs.get("dev"))); }
    if (qs.get("dev") === "off") ["dev", "simDate", "unlockAll", "skipTeaser"].forEach(CAL.store.del);
  }
  CAL.dev = !!CAL.store.get("dev", false);
  if (CAL.dev && qs.has("date")) CAL.store.set("simDate", qs.get("date"));
  if (qs.has("dev") || qs.has("date")) {
    qs.delete("dev"); qs.delete("date");
    const q = qs.toString();
    history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
  }

  CAL.clockOffset = CAL.store.get("clockOffset", 0);
  CAL.now = () => {
    const n = new Date(Date.now() + (CAL.clockOffset || 0));
    const sim = CAL.dev && CAL.store.get("simDate", null);
    if (!sim) return n;
    const d = CAL.parseDate(sim);
    d.setHours(n.getHours(), n.getMinutes(), n.getSeconds());
    return d;
  };
  CAL.today = () => {
    const n = new Date(CAL.now().getTime() - (C.unlockHour || 0) * 3600e3);
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  };
  CAL.unlockAll = () => CAL.dev && CAL.store.get("unlockAll", false);
  CAL.isUnlocked = (c) => CAL.unlockAll() || CAL.parseDate(c.date) <= CAL.today();
  CAL.hasTodo = (c) => !!c.todo || /\[à compléter/i.test(JSON.stringify(c));

  /* ---------- Hachage (mot de passe) ---------- */
  function sha256js(str) {
    let ascii = unescape(encodeURIComponent(str));
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const maxWord = 2 ** 32, words = [], bitLen = ascii.length * 8;
    let hash = [], k = [], pc = 0; const comp = {};
    for (let cand = 2; pc < 64; cand++) {
      if (!comp[cand]) {
        for (let i = 0; i < 313; i += cand) comp[i] = cand;
        hash[pc] = (Math.pow(cand, 0.5) * maxWord) | 0;
        k[pc++] = (Math.pow(cand, 1 / 3) * maxWord) | 0;
      }
    }
    hash = hash.slice(0, 8);
    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) words[i >> 2] |= ascii.charCodeAt(i) << (((3 - i) % 4) * 8);
    words[words.length] = (bitLen / maxWord) | 0;
    words[words.length] = bitLen;
    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16)), old = hash;
      hash = hash.slice(0, 8);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        const t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
          (w[i] = i < 16 ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash);
        hash[4] = (hash[4] + t1) | 0;
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
    }
    let out = "";
    for (let i = 0; i < 8; i++) for (let j = 3; j + 1; j--) { const b = (hash[i] >> (j * 8)) & 255; out += (b < 16 ? "0" : "") + b.toString(16); }
    return out;
  }
  CAL.hash = async function (s) {
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
        return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    } catch (e) {}
    return sha256js(s);
  };
  CAL._sha256js = sha256js;
  const normPwd = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[\s/.\-_,]/g, "");

  /* ---------- Notifications (WhatsApp / SMS / mail) ---------- */
  /** Ouvre WhatsApp / SMS / mail avec le message prérempli (elle appuie sur Envoyer) */
  CAL.openMessage = function (msg, subject) {
    const n = C.notify || {};
    let url;
    if (n.method === "sms") url = `sms:${n.sms || ""}${/iPhone|iPad/.test(navigator.userAgent) ? "&" : "?"}body=${encodeURIComponent(msg)}`;
    else if (n.method === "email") url = `mailto:${n.email || ""}?subject=${encodeURIComponent(CAL.tpl(subject || "Calendrier de l'Après"))}&body=${encodeURIComponent(msg)}`;
    else url = `https://wa.me/${String(n.whatsapp || "").replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
    const a = h("a", { href: url, target: n.method === "whatsapp" || !n.method ? "_blank" : null, rel: "noopener" });
    document.body.append(a); a.click(); a.remove();
  };

  /** Te prévient. Par le serveur si possible (elle n'a rien à faire),
      sinon en ouvrant WhatsApp avec le message prérempli.
      opts.silent : seulement par le serveur, sans rien afficher (ex. « elle a ouvert une case ») */
  CAL.notify = async function (text, opts = {}) {
    if (typeof opts === "string") opts = { subject: opts };
    const msg = CAL.tpl(text);
    if (!CAL.apiOK) { if (!opts.silent) CAL.openMessage(msg, opts.subject); return false; }
    try {
      const r = await CAL.api("/notify", { text: msg, kind: opts.kind || "message" });
      if (r && r.sent) { if (!opts.silent) CAL.toast(`Envoyé à ${C.myName}`); return true; }
    } catch (e) {}
    if (!opts.silent) CAL.toastAction(`Envoie-le à ${C.myName} ${CAL.notifyLabel()}`, "Envoyer", () => CAL.openMessage(msg, opts.subject));
    return false;
  };
  CAL.notifyLabel = () => ({ sms: "par SMS", email: "par mail" }[(C.notify || {}).method] || "sur WhatsApp");

  /* ---------- Toast ---------- */
  CAL.toast = function (msg, ms = 2600) {
    document.querySelectorAll(".toast").forEach((x) => x.remove());
    const t = h("div", { class: "toast", role: "status" }, CAL.tpl(msg));
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 400); }, ms);
  };
  CAL.toastAction = function (msg, label, fn, ms = 8000) {
    document.querySelectorAll(".toast").forEach((x) => x.remove());
    const t = h("div", { class: "toast toast-action", role: "status" }, h("span", null, CAL.tpl(msg)),
      h("button", { class: "toast-btn", onclick: () => { fn(); t.remove(); } }, label));
    document.body.append(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 400); }, ms);
  };

  /* ---------- Effets ---------- */
  const reduced = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  CAL.heartPath = function (ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 0.95, -s * 0.25, -s * 0.38, -s * 0.98, 0, -s * 0.4);
    ctx.bezierCurveTo(s * 0.38, -s * 0.98, s * 0.95, -s * 0.25, 0, s * 0.35);
    ctx.fill();
  };
  CAL.confetti = function (opts = {}) {
    if (CAL.sound && !opts.quiet) CAL.sound("sparkle");
    const cv = h("canvas", { class: "fx-canvas" });
    document.body.append(cv);
    const ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
    const W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
    const colors = opts.colors || ["#D9546F", "#F2A7B5", "#C9973A", "#F3E3C3", "#7A3558", "#FFFFFF"];
    const N = reduced() ? 40 : opts.count || 170;
    const ox = opts.x != null ? opts.x : W / 2, oy = opts.y != null ? opts.y : H * 0.65;
    const ps = Array.from({ length: N }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * (opts.spread || 1.7), v = 7 + Math.random() * 11;
      return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: colors[i % colors.length], heart: Math.random() < (opts.hearts != null ? opts.hearts : 0.4) };
    });
    const t0 = performance.now();
    (function frame(t) {
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of ps) {
        p.vy += 0.25; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        if (p.y < H + 30) {
          alive++;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.heart ? Math.sin(p.r) * 0.4 : p.r); ctx.fillStyle = p.c;
          if (p.heart) CAL.heartPath(ctx, p.s * 1.2); else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
          ctx.restore();
        }
      }
      if (alive && t - t0 < 7000) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  };
  CAL.burstFrom = (el, opts = {}) => {
    const r = el.getBoundingClientRect();
    CAL.confetti(Object.assign({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, opts));
  };

  /* ---------- Compte à rebours réutilisable ---------- */
  CAL.countdownEl = function (target, ctx, opts = {}) {
    const units = [["j", "j"], ["h", "h"], ["m", "min"], ["s", "s"]];
    const cells = units.map(([k, l]) => h("div", { class: "cd-cell" }, h("b", { "data-k": k }, "–"), h("span", null, l)));
    const wrap = h("div", { class: "countdown" + (opts.small ? " small" : "") }, cells);
    const done = h("div", { class: "cd-done", hidden: true }, CAL.tpl(opts.doneText || "C'est le moment."));
    const box = h("div", null, wrap, done);
    const tick = () => {
      let diff = Math.max(0, target - CAL.now());
      if (diff <= 0) { wrap.hidden = true; done.hidden = false; return; }
      const v = { j: Math.floor(diff / 864e5), h: Math.floor(diff / 36e5) % 24, m: Math.floor(diff / 6e4) % 60, s: Math.floor(diff / 1e3) % 60 };
      wrap.querySelectorAll("b").forEach((b) => (b.textContent = String(v[b.dataset.k]).padStart(b.dataset.k === "j" ? 1 : 2, "0")));
      wrap.firstChild.hidden = v.j === 0;
    };
    tick();
    const id = setInterval(tick, 1000);
    if (ctx && ctx.cleanup) ctx.cleanup(() => clearInterval(id)); else box._stop = () => clearInterval(id);
    return box;
  };

  /* ---------- Lecteurs intégrés (Spotify, Deezer, YouTube, Apple Music) ---------- */
  CAL.toEmbed = function (url) {
    if (!url) return null;
    let m;
    if (/open\.spotify\.com\/embed/.test(url)) return url;
    if ((m = url.match(/open\.spotify\.com\/(?:intl-\w+\/)?(playlist|album|track|episode)\/([\w]+)/))) return `https://open.spotify.com/embed/${m[1]}/${m[2]}`;
    if ((m = url.match(/youtube\.com\/playlist\?list=([\w-]+)/))) return `https://www.youtube-nocookie.com/embed/videoseries?list=${m[1]}`;
    if ((m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/))) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
    if ((m = url.match(/deezer\.com\/(?:\w\w\/)?(playlist|album|track)\/(\d+)/))) return `https://widget.deezer.com/widget/auto/${m[1]}/${m[2]}`;
    if (/music\.apple\.com/.test(url)) return url.replace("music.apple.com", "embed.music.apple.com");
    return url;
  };
  CAL.embedEl = function (url, height) {
    const src = CAL.toEmbed(url);
    if (!src || /\[à compléter/i.test(src)) return h("div", { class: "embed-missing" }, CAL.icon("headphones", "ico-xl"), h("span", null, "Lien de la playlist à ajouter dans content.js"));
    const isSpotify = src.includes("spotify"), isYT = src.includes("youtube");
    return h("div", { class: "embed" + (isYT ? " embed-video" : "") },
      h("iframe", { src, height: isYT ? null : height || (isSpotify ? 352 : 300), loading: "lazy", allow: "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture", allowfullscreen: true, title: "Playlist" }));
  };

  /* ---------- Bons (coupons) ---------- */
  CAL.couponEl = function (cp, id) {
    const key = "coupon_" + id;
    const used = () => CAL.store.get(key, null);
    const el = h("div", { class: "coupon" });
    const render = () => {
      const u = used();
      el.className = "coupon" + (u ? " used" : "");
      el.replaceChildren(
        h("div", { class: "coupon-left" }, CAL.icon(cp.icon || "ticket", "coupon-ico")),
        h("div", { class: "coupon-body" },
          h("div", { class: "coupon-kicker" }, "Bon pour"),
          h("div", { class: "coupon-title" }, CAL.tpl(cp.title)),
          cp.text ? h("div", { class: "coupon-text" }, CAL.tpl(cp.text)) : null,
          cp.validity ? h("div", { class: "coupon-validity" }, CAL.tpl(cp.validity)) : null,
          u
            ? h("div", { class: "coupon-stamp" }, "Réclamé le " + CAL.fmt(new Date(u)))
            : h("button", { class: "btn btn-small btn-ghost", onclick: (e) => {
                CAL.store.set(key, CAL.now().toISOString());
                CAL.notify(cp.sendText || `Je réclame mon bon : « ${CAL.tpl(cp.title)} » !`);
                CAL.burstFrom(e.currentTarget, { count: 60 });
                render();
              } }, CAL.label("Réclamer ce bon", "arrow-right", true))
        )
      );
    };
    render();
    return el;
  };
  CAL.allCoupons = () => {
    const out = [];
    if (C.teaser && C.teaser.reward && CAL.teaserRewardEarned && CAL.teaserRewardEarned() && CAL.isUnlocked(window.CAL_CASES[0]))
      out.push({ cp: C.teaser.reward, id: "teaser_reward", c: Object.assign({}, window.CAL_CASES[0], { day: 1 }) });
    window.CAL_CASES.forEach((c) => {
      if (!CAL.isUnlocked(c)) return;
      const list = c.coupons || (c.coupon ? [c.coupon] : []);
      list.forEach((cp, i) => out.push({ cp, id: `d${c.day}_${i}`, c }));
    });
    return out;
  };

  /* =================================================================
     APPLICATION
     ================================================================= */
  const CASES = window.CAL_CASES.slice().sort((a, b) => a.date.localeCompare(b.date));
  CASES.forEach((c, i) => (c.day = i + 1));
  const first = CAL.parseDate(CASES[0].date), last = CAL.parseDate(CASES[CASES.length - 1].date);
  const opened = () => CAL.store.get("opened", []);
  const markOpened = (d) => {
    const o = opened();
    if (!o.includes(d)) {
      o.push(d); CAL.store.set("opened", o);
      const at = CAL.store.get("openedAt", {}); at[d] = CAL.now().toISOString(); CAL.store.set("openedAt", at);
    }
  };

  const app = document.getElementById("app");

  /** Case dont le thème habille la page : celle du jour (ou la plus proche) */
  function themeCase() {
    const t = CAL.today();
    let cur = CASES[0];
    CASES.forEach((x) => { if (CAL.parseDate(x.date) <= t) cur = x; });
    return cur;
  }

  /* ---------- Écran d'accueil / mot de passe ---------- */
  function renderLogin() {
    const early = tooEarly();
    document.body.className = "is-login";
    CAL.applyTheme(early ? (C.teaser || {}).theme || themeCase().theme : themeCase().theme);
    let fails = 0;
    const input = h("input", { type: "password", class: "pwd-input", placeholder: "JJ/MM/AAAA", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Mot de passe", inputmode: "text" });
    const hint = h("p", { class: "pwd-hint", hidden: true }, CAL.tpl(C.passwordHint));
    const form = h("form", { class: "pwd-form", onsubmit: async (e) => {
      e.preventDefault();
      const rawIn = input.value.trim();
      if (!rawIn) return;
      if ((await CAL.hash(rawIn)) === C.devKeyHash) { CAL.store.set("dev", true); CAL.store.set("auth", true); CAL.store.set("skipTeaser", true); CAL.store.set("token", await CAL.hash("cda-token:" + rawIn)); location.reload(); return; }
      const norm = normPwd(rawIn);
      const hsh = await CAL.hash(norm);
      if (C.passwordHashes.includes(hsh)) {
        CAL.store.set("auth", true);
        CAL.store.set("token", await CAL.hash("cda-token:" + norm));
        if (CAL.sync) await CAL.sync.pull();
        if (tooEarly()) { renderOups(); return; }
        card.classList.add("opening");
        setTimeout(renderApp, 900);
      } else {
        fails++;
        form.classList.remove("shake"); void form.offsetWidth; form.classList.add("shake");
        input.value = "";
        if (fails >= 2) hint.hidden = false;
      }
    } }, input, h("button", { class: "btn btn-primary", type: "submit" }, "Ouvrir"));
    const card = h("div", { class: "login-card" },
      h("div", { class: "envelope" }, h("div", { class: "env-flap" }), h("div", { class: "env-seal" }, CAL.icon("heart"))),
      h("p", { class: "eyebrow" }, "Pour " + C.herName),
      early ? h("h1", { class: "login-title" }, "Chut…") : h("h1", { class: "login-title" }, "Calendrier de ", h("span", { class: "u" }, "l'Après")),
      h("p", { class: "login-sub" }, early ? "Réservé à une seule personne." : "36 petits rendez-vous en attendant le grand."),
      form, hint,
      early ? h("p", null, h("button", { class: "linkish", type: "button", onclick: () => renderTeaser() }, "Retour")) : null
    );
    app.replaceChildren(h("main", { class: "login" }, card));
    setTimeout(() => input.focus({ preventScroll: true }), 300);
  }

  /* ---------- Grille ---------- */
  function renderApp() {
    document.body.className = "is-app" + (CAL.dev ? " is-dev" : "");
    CAL.applyTheme(themeCase().theme);
    const today = CAL.today();
    const idx = CAL.daysBetween(first, today) + 1; // jour courant (1..36)
    const reunion = CAL.parseDateTime(C.reunion);
    const leftDays = Math.max(0, CAL.daysBetween(today, reunion));
    const unlockedCount = CASES.filter(CAL.isUnlocked).length;

    let status;
    if (idx < 1) status = idx === 0 ? "La première case s'ouvre demain." : `La première case s'ouvre dans ${1 - idx} jours.`;
    else if (today > last) status = "Toutes les cases sont ouvertes. Merci d'avoir joué le jeu.";
    else if (today >= CAL.parseDate(CAL.iso(reunion))) status = "C'est aujourd'hui. Enfin.";
    else status = `Jour ${Math.min(idx, CASES.length)} sur ${CASES.length}, ${leftDays <= 1 ? "plus qu'un dodo" : "encore " + leftDays + " dodos"}`;

    const header = h("header", { class: "top" },
      h("div", { class: "top-row" },
        h("div", null,
          h("p", { class: "eyebrow" }, "Pour " + C.herName),
          h("h1", { class: "brand" }, "Calendrier de ", h("span", { class: "u" }, "l'Après"))),
        h("div", { class: "top-btns" },
          h("button", { class: "wallet-btn", "aria-label": CAL.soundOn() ? "Couper le son" : "Activer le son", onclick: (e) => {
            const on = CAL.toggleSound(); e.currentTarget.replaceChildren(CAL.icon(on ? "volume-2" : "volume-x"));
            e.currentTarget.setAttribute("aria-label", on ? "Couper le son" : "Activer le son"); if (on) CAL.sound("tick");
          } }, CAL.icon(CAL.soundOn() ? "volume-2" : "volume-x")),
          h("button", { class: "wallet-btn", onclick: openWallet, "aria-label": "Mes bons" }, CAL.icon("ticket"), h("span", { class: "wallet-count" }, CAL.allCoupons().length || "")))
      ),
      h("p", { class: "status" }, status),
      h("div", { class: "progress", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": CASES.length, "aria-valuenow": unlockedCount },
        h("div", { class: "progress-fill", style: { width: (unlockedCount / CASES.length) * 100 + "%" } })),
      bannerEl(),
      souvenirEl(today)
    );

    const months = {};
    CASES.forEach((c) => { const d = CAL.parseDate(c.date); const k = d.getFullYear() + "-" + d.getMonth(); (months[k] = months[k] || []).push(c); });
    const o = opened();
    const sections = Object.values(months).map((list) => {
      const d0 = CAL.parseDate(list[0].date);
      return h("section", { class: "month" },
        h("h2", { class: "month-title" }, MONTHS[d0.getMonth()], h("span", null, " " + d0.getFullYear())),
        h("div", { class: "grid" }, list.map((c) => tileEl(c, o, today))));
    });

    app.replaceChildren(header, loveButton(), h("main", { class: "board" }, sections),
      h("footer", { class: "foot" }, "Fait à la main par " + C.myName + ", une case à la fois.", C.intro ? [h("br"), h("button", { class: "linkish", onclick: () => showIntro(true) }, "Relire le mot d'accueil")] : null));
    if (CAL.dev) renderDevPanel();

    const m = location.hash.match(/^#j(\d+)$/);
    if (m) { const c = CASES[+m[1] - 1]; if (c && CAL.isUnlocked(c)) openCase(c, true); }
    else if (CAL.isUnlocked(CASES[0])) setTimeout(() => showIntro(false), 500);
    // cœurs restés en attente (appli fermée trop tôt)
    const lp = CAL.store.get("lovePending", null);
    if (lp && lp.count) { if (Date.now() - lp.last > LOVE_DELAY) loveFlush(false); else loveSchedule(); }
  }

  /** Bouton cœur « Je pense à toi » (côté Miyu, dans le calendrier uniquement).
      Elle peut appuyer autant qu'elle veut : tu reçois une synthèse
      « Miyu a pensé à toi X fois… » 5 minutes après son dernier appui. */
  const LOVE_DELAY = 5 * 60 * 1000;
  let loveTimer = null;
  function loveFlush(beacon) {
    const p = CAL.store.get("lovePending", null);
    if (!p || !p.count) return;
    CAL.store.del("lovePending");
    clearTimeout(loveTimer); loveTimer = null;
    const n = p.count;
    const mins = Math.max(5, Math.ceil((p.last - p.first) / 60000));
    const text = n === 1 ? `${C.herName} a pensé à toi.` : `${C.herName} a pensé à toi ${n} fois ces ${mins} dernières minutes.`;
    if (!CAL.apiOK) { CAL.store.set("lovePending", p); return; }
    CAL.api("/notify", { text, kind: "love", count: n }, null, beacon).catch(() => {
      const q = CAL.store.get("lovePending", { count: 0, first: p.first, last: p.last });
      q.count += n; CAL.store.set("lovePending", q);
    });
  }
  CAL.loveFlush = loveFlush;
  function loveSchedule() {
    clearTimeout(loveTimer);
    const p = CAL.store.get("lovePending", null);
    if (!p) return;
    const wait = Math.max(0, p.last + LOVE_DELAY - Date.now());
    loveTimer = setTimeout(() => loveFlush(false), wait);
  }
  document.addEventListener("visibilitychange", () => {
    // si elle quitte l'appli, on envoie tout de suite (sinon le minuteur serait perdu)
    if (document.hidden) loveFlush(true); else loveSchedule();
  });
  function loveButton() {
    const btn = h("button", { class: "love-btn", "aria-label": `Dire à ${C.myName} que je pense à lui`, onclick: () => {
      btn.classList.remove("beat"); void btn.offsetWidth; btn.classList.add("beat");
      const wrap = btn.closest(".love-wrap"); wrap.classList.add("beat"); clearTimeout(wrap._t); wrap._t = setTimeout(() => wrap.classList.remove("beat"), 1600);
      const r = btn.getBoundingClientRect();
      CAL.confetti({ count: 22, x: r.left + r.width / 2, y: r.top, hearts: 1, spread: 1.1, quiet: true, colors: ["#E2557F", "#F2A7B5", "#FFFFFF"] });
      CAL.sound("pop");
      const now = Date.now();
      const p = CAL.store.get("lovePending", null) || { count: 0, first: now, last: now };
      if (!p.count) CAL.toast(`Chaque cœur compte. ${C.myName} les recevra tous d'un coup.`);
      p.count++; p.last = now; CAL.store.set("lovePending", p);
      badge.textContent = p.count; badge.hidden = false;
      loveSchedule();
    } }, CAL.icon("heart", "ico-fill"));
    const pend = CAL.store.get("lovePending", null);
    const badge = h("span", { class: "love-badge", hidden: !(pend && pend.count) }, pend ? pend.count : "");
    return h("div", { class: "love-wrap" }, h("span", { class: "love-btn-box" }, btn, badge), h("span", { class: "love-label" }, "Je pense à toi"));
  }

  /** Mot d'accueil (une seule fois, à la première ouverture du calendrier) */
  function showIntro(force) {
    const I = C.intro;
    if (!I || (!force && (CAL.store.get("introSeen", false) || CAL.dev))) return false;
    const close = () => { CAL.store.set("introSeen", true); ov.classList.remove("show"); setTimeout(() => ov.remove(), 350); };
    const ov = h("div", { class: "modal-overlay", onclick: (e) => { if (e.target === ov) close(); } },
      h("div", { class: "modal intro", role: "dialog", "aria-modal": "true" },
        h("button", { class: "sheet-close", "aria-label": "Fermer", onclick: close }, CAL.icon("x")),
        h("div", { class: "letter" }, CAL.richEl(I.text), h("p", { class: "signature" }, CAL.tpl(I.signature || "{moi}"))),
        h("div", { class: "actions" }, h("button", { class: "btn btn-primary btn-big", onclick: () => { close(); CAL.confetti({ count: 120, hearts: 0.7 }); } }, CAL.label(I.button || "C'est parti", "heart")))));
    document.body.append(ov);
    requestAnimationFrame(() => ov.classList.add("show"));
    return true;
  }
  CAL.showIntro = showIntro;

  /** Après le dernier jour : mode souvenir, prochain rendez-vous la capsule */
  function souvenirEl(today) {
    if (today <= last) return null;
    const cap = CASES.find((c) => c.type === "capsule");
    const unlock = CAL.parseDate((cap && cap.unlockDate) || C.capsuleUnlock);
    const n = CAL.daysBetween(today, unlock);
    return h("div", { class: "souvenir" }, CAL.icon("mail"),
      h("span", null, n > 0 ? `Le calendrier est terminé, mais il reste un rendez-vous : ta capsule s'ouvre dans ${n} jour${n > 1 ? "s" : ""}.` : "Ta capsule temporelle est ouverte."),
      cap ? h("button", { class: "banner-btn", onclick: () => openCase(cap) }, n > 0 ? "La voir" : "L'ouvrir") : null);
  }

  /** Bandeau : installer l'appli, ou activer les rappels */
  function bannerEl() {
    const d = CAL.device;
    if (!d || CAL.dev) return null;
    if (d.mobile && !d.standalone() && !CAL.store.get("installDismissed", false)) {
      return h("div", { class: "banner" }, CAL.icon("smartphone"),
        h("span", null, "Installe le calendrier sur ton écran d'accueil pour ne rien perdre."),
        h("button", { class: "banner-btn", onclick: () => CAL.showInstallHelp() }, "Comment ?"),
        h("button", { class: "banner-x", "aria-label": "Masquer", onclick: (e) => { CAL.store.set("installDismissed", true); e.currentTarget.parentNode.remove(); } }, CAL.icon("x")));
    }
    if (d.standalone() && !CAL.store.get("pushAsked", false) && CAL.push && CAL.push.permission() === "default") {
      return h("div", { class: "banner" }, CAL.icon("bell"),
        h("span", null, `Je te fais signe chaque jour ${C.reminderLabel || ""} quand ta case est prête ?`),
        h("button", { class: "banner-btn", onclick: () => CAL.showInstallHelp() }, "Oui"),
        h("button", { class: "banner-x", "aria-label": "Masquer", onclick: (e) => { CAL.store.set("pushAsked", true); e.currentTarget.parentNode.remove(); } }, CAL.icon("x")));
    }
    return null;
  }

  function tileEl(c, o, today) {
    const d = CAL.parseDate(c.date);
    const unlocked = CAL.isUnlocked(c), isToday = +d === +today, wasOpened = o.includes(c.day);
    const cls = ["tile", unlocked ? (wasOpened ? "opened" : "ready") : "locked", isToday ? "today" : ""].join(" ");
    const b = h("button", { class: cls, "aria-label": `Jour ${c.day}, ${CAL.fmt(d)}${unlocked ? "" : " (verrouillé)"}`, style: { "--i": c.day } },
      h("span", { class: "tile-num" }, c.day),
      h("span", { class: "tile-date" }, isToday ? "aujourd'hui" : `${DAYS[d.getDay()].slice(0, 3)}. ${d.getDate()}`),
      isToday && !wasOpened ? h("span", { class: "tile-wrap", "aria-hidden": "true" }, h("span", { class: "rib rib-v" }), h("span", { class: "rib rib-h" })) : null,
      isToday && !wasOpened ? h("span", { class: "tile-bow", "aria-hidden": "true", html: `<svg viewBox="0 0 24 24">${CAL.themes.SHAPES.bow("currentColor")}</svg>` }) : null,
      CAL.dev && CAL.hasTodo(c) ? h("span", { class: "tile-todo", title: "Contenu à personnaliser" }, CAL.icon("pencil")) : null
    );
    b.addEventListener("click", () => {
      if (!unlocked) {
        b.classList.remove("nope"); void b.offsetWidth; b.classList.add("nope");
        const n = CAL.daysBetween(today, d);
        CAL.sound("locked");
        CAL.toast(n === 1 ? "Patience… celle-ci s'ouvre demain." : `Pas encore ! Rendez-vous dans ${n} jours.`);
        return;
      }
      if (isToday && !wasOpened) {
        if (b.classList.contains("unwrapping")) return;
        // Déballage : le nœud saute, les rubans glissent, puis la case s'ouvre
        b.classList.add("unwrapping");
        CAL.sound("pop");
        setTimeout(() => CAL.sound("sparkle"), 380);
        setTimeout(() => { CAL.burstFrom(b, { count: 70, spread: 2.4 }); openCase(c); }, 820);
        return;
      }
      openCase(c);
    });
    return b;
  }

  /* ---------- Fenêtre d'une case ---------- */
  let current = null;
  function closeSheet(fromPop) {
    if (!current) return;
    const { overlay, cleanups } = current;
    cleanups.forEach((f) => { try { f(); } catch (e) {} });
    overlay.classList.remove("show");
    document.body.classList.remove("sheet-open");
    setTimeout(() => overlay.remove(), 350);
    current = null;
    if (!fromPop && /^#j\d+$|^#bons$/.test(location.hash)) history.back();
    refreshTiles();
  }
  function refreshTiles() { if (document.body.classList.contains("is-app")) { const y = scrollY; renderApp(); scrollTo(0, y); } }
  window.addEventListener("popstate", () => { if (current) closeSheet(true); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && current) closeSheet(); });

  function sheet(eyebrow, title, buildBody, footer, theme) {
    if (current) { current.cleanups.forEach((f) => { try { f(); } catch (e) {} }); current.overlay.remove(); current = null; }
    const cleanups = [];
    const body = h("div", { class: "sheet-body" });
    const panel = h("div", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": title },
      theme ? h("div", { class: "sheet-band", style: { background: CAL.resolveTheme(theme).background } }) : null,
      h("div", { class: "sheet-grip" }),
      h("button", { class: "sheet-close", "aria-label": "Fermer", onclick: () => closeSheet() }, CAL.icon("x")),
      h("div", { class: "sheet-head" }, h("p", { class: "eyebrow" }, eyebrow), h("h2", { class: "sheet-title" }, title)),
      body, footer || null);
    const overlay = h("div", { class: "overlay", onclick: (e) => { if (e.target === overlay) closeSheet(); } }, panel);
    document.body.append(overlay);
    document.body.classList.add("sheet-open");
    requestAnimationFrame(() => overlay.classList.add("show"));
    current = { overlay, cleanups };
    buildBody(body, cleanups);
  }

  CAL.sheet = (eyebrow, title, build) => { history.pushState(null, "", "#bons"); sheet(eyebrow, title, build); };

  function openCase(c, fromHash) {
    const firstTime = !opened().includes(c.day);
    markOpened(c.day);
    CAL.sound("chime");
    if (firstTime && C.notifyOpenings && !CAL.dev) CAL.notify(`${C.herName} vient d'ouvrir le jour ${c.day} : ${CAL.tpl(c.title)}`, { silent: true, kind: "open" });
    if (!fromHash) history.pushState(null, "", "#j" + c.day);
    const d = CAL.parseDate(c.date);
    const prev = CASES[c.day - 2], next = CASES[c.day];
    const nav = h("div", { class: "sheet-nav" },
      prev ? h("button", { class: "btn btn-ghost btn-small", onclick: () => switchTo(prev) }, CAL.label("Jour " + prev.day, "arrow-left")) : h("span"),
      next && CAL.isUnlocked(next) ? h("button", { class: "btn btn-ghost btn-small", onclick: () => switchTo(next) }, CAL.label("Jour " + next.day, "arrow-right", true)) : h("span", { class: "nav-hint" }, next ? "La suite demain" : "")
    );
    sheet(`Jour ${c.day}, ${CAL.fmt(d, { weekday: true })}`, CAL.tpl(c.title), (body, cleanups) => {
      const mod = CAL.modules[c.type];
      const key = "c_" + c.day;
      const ctx = {
        case: c, day: c.day, cases: CASES,
        cleanup: (f) => cleanups.push(f),
        state(def) { const s = Object.assign({}, def, CAL.store.get(key, {})); ctx._s = s; return s; },
        save(s) { CAL.store.set(key, s || ctx._s); },
      };
      if (!mod) { body.append(h("p", null, `Type de case inconnu : "${c.type}"`)); return; }
      try { mod(body, c, ctx); } catch (err) { console.error(err); body.append(h("p", { class: "error" }, "Oups, cette case a un souci : " + err.message)); }
    }, nav, c.theme);
  }
  function switchTo(c) { history.replaceState(null, "", "#j" + c.day); openCase(c, true); }

  function openWallet() {
    history.pushState(null, "", "#bons");
    sheet("Tes bons à réclamer", "Mes bons", (body) => {
      const list = CAL.allCoupons();
      if (!list.length) { body.append(h("p", { class: "muted center" }, "Aucun bon pour l'instant… mais ça ne saurait tarder.")); return; }
      body.append(h("p", { class: "muted" }, `Chaque bon se réclame une fois : il me prévient ${CAL.notifyLabel()}.`));
      list.forEach(({ cp, id, c }) => body.append(h("div", { class: "wallet-item" }, h("small", { class: "muted" }, `Jour ${c.day}, ${CAL.fmt(CAL.parseDate(c.date))}`), CAL.couponEl(cp, id))));
    }, null, null);
  }

  /* ---------- Panneau du mode test ---------- */
  function renderDevPanel() {
    const sim = CAL.store.get("simDate", null);
    const dateIn = h("input", { type: "date", value: CAL.iso(CAL.today()), onchange: (e) => { if (e.target.value) { CAL.store.set("simDate", e.target.value); renderApp(); } } });
    const shift = (n) => { const d = CAL.today(); d.setDate(d.getDate() + n); CAL.store.set("simDate", CAL.iso(d)); renderApp(); };
    const todos = CASES.filter(CAL.hasTodo);
    const phone = String((C.notify || {}).whatsapp || "");
    const warn = [];
    if ((C.notify || {}).method === "whatsapp" && /^3360+$/.test(phone)) warn.push("Numéro WhatsApp à renseigner dans config.js");
    const open = CAL.store.get("devOpen", false);
    const panel = h("div", { class: "dev" + (open ? " open" : "") },
      h("button", { class: "dev-toggle", onclick: () => { CAL.store.set("devOpen", !open); renderApp(); } }, CAL.icon("wrench"), "Mode test" + (sim ? " · " + CAL.fmt(CAL.parseDate(sim)) : "")),
      h("div", { class: "dev-body" },
        h("label", null, "Date simulée"),
        h("div", { class: "dev-row" },
          h("button", { onclick: () => shift(-1) }, "−1 j"), dateIn, h("button", { onclick: () => shift(1) }, "+1 j")),
        h("div", { class: "dev-row" },
          h("button", { onclick: () => { CAL.store.set("simDate", CASES[0].date); renderApp(); } }, "21 déc."),
          h("button", { onclick: () => { CAL.store.set("simDate", CASES[CASES.length - 1].date); renderApp(); } }, "25 janv."),
          h("button", { onclick: () => { CAL.store.del("simDate"); renderApp(); } }, "Date réelle")),
        h("label", { class: "dev-check" },
          h("input", { type: "checkbox", checked: CAL.unlockAll(), onchange: (e) => { CAL.store.set("unlockAll", e.target.checked); renderApp(); } }),
          " Tout débloquer"),
        h("div", { class: "dev-row" },
          h("button", { onclick: () => { CAL.store.resetProgress(); CAL.toast("Progression remise à zéro"); renderApp(); } }, "Réinitialiser la progression"),
          h("button", { onclick: () => { CAL.store.del("auth"); location.reload(); } }, "Voir l'accueil"),
          h("button", { onclick: () => {
            // garde la date simulée si elle tombe avant l'ouverture, sinon la date réelle, sinon la veille de l'ouverture
            CAL.store.del("skipTeaser");
            const open = CAL.parseDate(CASES[0].date);
            if (CAL.today() >= open) {
              const real = new Date(Date.now() + (CAL.clockOffset || 0));
              const eve = new Date(open); eve.setDate(eve.getDate() - 1);
              CAL.store.set("simDate", CAL.iso(real < open ? real : eve));
            }
            location.reload();
          } }, "Voir la page d'attente")),
        h("div", { class: "dev-row" }, h("button", { class: "dev-dash", onclick: () => CAL.openDashboard && CAL.openDashboard() }, "Tableau de bord"), h("button", { onclick: () => showIntro(true) }, "Mot d'accueil")),
        h("label", null, "Serveur et notifications"),
        h("p", { class: "dev-note" }, CAL.apiOK ? "Serveur connecté (heure, sauvegarde, notifications)." : "Serveur non joignable : le site fonctionne en local (normal dans l'aperçu ou en local)."),
        h("div", { class: "dev-row" },
          h("button", { onclick: async () => { try { const r = await CAL.push.enable(); CAL.toast(r.ok ? "Tu recevras ses notifications sur cet appareil" : "Impossible : " + (r.reason || "erreur")); } catch (e) { CAL.toast("Impossible : " + e.message); } } }, "Recevoir ses notifications ici"),
          h("button", { onclick: async () => { const ok = await CAL.notify("Ceci est un test du Calendrier de l'Après.", { silent: true, kind: "test" }); CAL.toast(ok ? "Notification envoyée" : "Aucun canal serveur actif (CallMeBot ou push)"); } }, "Tester")),
        warn.map((w) => h("p", { class: "dev-warn" }, "Attention : " + w)),
        h("p", { class: "dev-todo" }, CAL.icon("pencil", "ico-sm"), todos.length ? ` ${todos.length} cases à personnaliser : jours ${todos.map((c) => c.day).join(", ")}` : " Aucun contenu à compléter"),
        h("p", { class: "dev-note" }, "Quitter le mode test : ajoute ?dev=off à l'adresse.")
      )
    );
    document.querySelector(".dev")?.remove();
    document.body.append(panel);
  }

  /* ---------- Démarrage ---------- */
  /* ---------- Page d'attente (avant l'ouverture de la première case) ---------- */
  const openingAt = () => { const d = CAL.parseDate(CASES[0].date); d.setHours(C.unlockHour || 0, 0, 0, 0); return d; };
  const tooEarly = () => CAL.now() < openingAt() && !(CAL.dev && CAL.store.get("skipTeaser", false));
  function enter() { if (CAL.store.get("auth", false)) renderApp(); else renderLogin(); }
  const T = C.teaser || {};
  let waitTimer = null, waitStop = null;
  function stopWait() { clearInterval(waitTimer); waitTimer = null; if (waitStop) waitStop(); waitStop = null; }

  /** Texte « 16 j 3 h 12 min » jusqu'à l'ouverture */
  function remainingText() {
    let ms = Math.max(0, openingAt() - CAL.now());
    const d = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5) % 24, mm = Math.floor(ms / 6e4) % 60, ss = Math.floor(ms / 1e3) % 60;
    if (d > 0) return `${d} j ${hh} h ${String(mm).padStart(2, "0")} min`;
    if (hh > 0) return `${hh} h ${String(mm).padStart(2, "0")} min`;
    return `${mm} min ${String(ss).padStart(2, "0")} s`;
  }

  /** Passe à « C'est l'heure » à minuit, sans recharger */
  function watchOpening(card) {
    waitTimer = setInterval(() => {
      if (CAL.now() < openingAt()) return;
      stopWait();
      CAL.confetti({ count: 220, hearts: 0.7 });
      card.replaceChildren(...[
        h("div", { class: "envelope" }, h("div", { class: "env-flap" }), h("div", { class: "env-seal" }, CAL.icon("heart"))),
        h("h1", { class: "login-title" }, CAL.tpl(T.doneTitle || "C'est l'heure")),
        T.oupsHand ? h("p", { class: "teaser-hand" }, CAL.tpl(T.oupsHand)) : null,
        h("div", { class: "actions" }, h("button", { class: "btn btn-primary btn-big", onclick: enter }, CAL.label(T.doneButton || "Ouvrir mon calendrier", "arrow-right", true)))
      ].filter(Boolean));
    }, 500);
  }

  // Le paquet : on peut le secouer, il lâche une phrase à chaque fois (sans rien dévoiler)
  function giftEl(hints) {
    let i = 0;
    const bubble = hints.length ? h("p", { class: "gift-hint", "aria-live": "polite" }, CAL.tpl(T.giftPrompt || "")) : null;
    const box = h("button", { class: "gift", "aria-label": "Secouer le paquet", onclick: () => {
      box.classList.remove("shake-gift"); void box.offsetWidth; box.classList.add("shake-gift");
      CAL.sound(i % 3 === 2 ? "pop" : "tick");
      if (hints.length) { bubble.textContent = CAL.tpl(hints[i % hints.length]); }
      if (++i % 6 === 0) { const r = box.getBoundingClientRect(); CAL.confetti({ count: 40, x: r.left + r.width / 2, y: r.top, quiet: true }); }
    } },
      h("span", { class: "gift-lid" }), h("span", { class: "gift-body" }), h("span", { class: "gift-rib" }),
      h("span", { class: "gift-bow", html: `<svg viewBox="0 0 24 24">${CAL.themes.SHAPES.bow("currentColor")}</svg>` }));
    return bubble ? h("div", { class: "gift-row" }, box, bubble) : box;
  }

  // Accès discret (pour toi) : un point presque invisible en bas à droite → page de connexion
  const secretDot = () => h("button", { class: "secret-dot", "aria-label": "Accès", onclick: () => { stopWait(); renderLogin(); } });

  /** Mode test sur la page d'attente : changer de jour pour voir la box évoluer */
  function teaserDevBar() {
    const shift = (n) => { const d = CAL.today(); d.setDate(d.getDate() + n); CAL.store.set("simDate", CAL.iso(d)); tooEarly() ? renderTeaser() : enter(); };
    const di = CAL.daysBetween(CAL.parseDate(T.start || CAL.iso(CAL.today())), CAL.today()) + 1;
    return h("div", { class: "dev open" },
      h("div", { class: "dev-toggle" }, CAL.icon("wrench"), `Mode test · ${CAL.fmt(CAL.today())} (jour ${di} de la box)`),
      h("div", { class: "dev-body" },
        h("div", { class: "dev-row" },
          h("button", { onclick: () => shift(-1) }, "−1 j"),
          h("button", { onclick: () => shift(1) }, "+1 j"),
          h("button", { onclick: () => { CAL.store.del("simDate"); tooEarly() ? renderTeaser() : enter(); } }, "Aujourd'hui")),
        h("div", { class: "dev-row" },
          h("button", { onclick: () => { CAL.store.del("teaser"); renderTeaser(); CAL.toast("Box remise à zéro (espace test)"); } }, "Réinitialiser la box"),
          h("button", { onclick: () => { CAL.store.set("skipTeaser", true); stopWait(); enter(); } }, "Retour au calendrier"))));
  }

  function renderTeaser() {
    stopWait();
    document.body.className = "is-login is-teaser" + (CAL.dev ? " is-dev" : "");
    CAL.applyTheme(T.theme || CASES[0].theme);
    const card = h("div", { class: "login-card teaser" },
      h("p", { class: "eyebrow" }, "Pour " + C.herName),
      h("h1", { class: "login-title" }, CAL.tpl(T.title || "Quelque chose se prépare")),
      T.hand ? h("p", { class: "teaser-hand" }, CAL.tpl(T.hand)) : null,
      h("p", { class: "login-sub" }, CAL.tpl(T.text || "")),
      h("div", { class: "teaser-cd" },
        h("div", null, h("p", { class: "eyebrow" }, CAL.tpl(T.countdownLabel || "Ouverture dans")),
          CAL.countdownEl(openingAt(), { cleanup: (f) => (waitStop = f) }, { doneText: " " })),
        giftEl([])),
      CAL.teaserBox ? CAL.teaserBox() : null);
    app.replaceChildren(h("main", { class: "login" }, card), CAL.dev ? teaserDevBar() : secretDot());
    const needHelp = !CAL.store.get("installSeen", false) || (CAL.device && CAL.device.standalone() && !CAL.store.get("pushAsked", false) && CAL.push.permission() === "default");
    if (needHelp && !CAL.dev && CAL.showInstallHelp) setTimeout(() => { if (document.body.classList.contains("is-teaser")) CAL.showInstallHelp({ doneLabel: "C'est noté" }); }, 2500);
    watchOpening(card);
  }

  /** Elle a trouvé la connexion et entré le bon mot de passe… trop tôt */
  function renderOups() {
    stopWait();
    document.body.className = "is-login is-teaser";
    CAL.applyTheme(T.theme || CASES[0].theme);
    const left = h("span", { class: "oups-left" }, remainingText());
    const card = h("div", { class: "login-card teaser oups" },
      h("div", { class: "envelope sealed" }, h("div", { class: "env-flap" }), h("div", { class: "env-seal" }, CAL.icon("lock"))),
      h("h1", { class: "login-title" }, CAL.tpl(T.oupsTitle || "Oups, pas avant"), " ", left),
      T.oupsHand ? h("p", { class: "teaser-hand" }, CAL.tpl(T.oupsHand)) : null,
      h("p", { class: "login-sub" }, CAL.tpl(T.oupsText || "")),
      h("p", null, h("button", { class: "linkish", onclick: renderTeaser }, "Retour")));
    app.replaceChildren(h("main", { class: "login" }, card));
    CAL.sound("locked");
    const tick = setInterval(() => { if (!document.body.contains(left)) return clearInterval(tick); left.textContent = remainingText(); }, 1000);
    watchOpening(card);
  }

  CAL.start = function () {
    if (tooEarly()) renderTeaser(); else enter();
    // Rafraîchit à minuit (si l'appli reste ouverte)
    let lastDay = CAL.iso(CAL.today());
    setInterval(() => { const t = CAL.iso(CAL.today()); if (t !== lastDay) { lastDay = t; if (!current) refreshTiles(); } }, 30000);
  };
})();