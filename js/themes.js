/* =====================================================================
   CALENDRIER DE L'APRÈS — THÈMES DU JOUR
   ---------------------------------------------------------------------
   Chaque case a un champ `theme` dans content.js :
     "palette/motif"  ex. "cerise/noeuds"
     ou un thème spécial : "noel", "nouvel-an"
   Le fond du site prend le thème de la case du jour.
   Palettes : fraise, cerise, pastel, vinyle
   Motifs   : pois, noeuds, vichy, notes, melange
   ===================================================================== */
(function () {
  const CAL = (window.CAL = window.CAL || {});

  /* ---------- Palettes ----------
     bg    : dégradé du fond         onBg  : texte posé sur le fond
     acc   : couleur principale      deep  : version foncée (survol, titres)
     soft  : fond des cases ouvertes paper : fond des fenêtres
     ex    : couleur d'appoint (nœud de la case du jour, détails)        */
  const PALETTES = {
    fraise: { name: "Lait fraise", bg: "linear-gradient(180deg,#FFD9E6 0%,#FFEFF4 55%,#FFF7E8 100%)", onBg: "#6E2142", acc: "#E2557F", deep: "#B8345E", soft: "#FFD3E0", paper: "#FFFAFC", ex: "#FFFFFF", line: "#F2D3DD" },
    cerise: { name: "Rose et cerise", bg: "linear-gradient(165deg,#FFFFFF 0%,#FFE4EC 50%,#FFC4D4 100%)", onBg: "#3D1A24", acc: "#D62845", deep: "#A91B35", soft: "#FFD8E1", paper: "#FFFFFF", ex: "#FFFFFF", line: "#F3D5DC" },
    pastel: { name: "Pastel pop", bg: "linear-gradient(160deg,#FFD3E6 0%,#EAD9FF 52%,#D6EBFF 100%)", onBg: "#30244A", acc: "#EC4C93", deep: "#C22F73", soft: "#F9D2E6", paper: "#FFFBFE", ex: "#FFFFFF", line: "#EBD7EA" },
    vinyle: { name: "Vinyle rose", bg: "linear-gradient(180deg,#F6B3C8 0%,#EE9DB7 50%,#D97F9E 100%)", onBg: "#3A1430", acc: "#B11F57", deep: "#8C1644", soft: "#FAD3DF", paper: "#FFF5F8", ex: "#F2CB78", line: "#F0D0DA" },
    /* spéciaux */
    noel: { name: "Noël", bg: "linear-gradient(180deg,#FFF6F7 0%,#FFE1E7 60%,#F9C9D3 100%)", onBg: "#4A1420", acc: "#C8102E", deep: "#9C0C24", soft: "#FFD9DF", paper: "#FFFFFF", ex: "#FFFFFF", line: "#F2D2D8" },
    minuit: { name: "Minuit rose", bg: "linear-gradient(180deg,#24102B 0%,#4B1D45 45%,#9C3F6E 85%,#D9729A 100%)", onBg: "#FFE9F1", acc: "#E2557F", deep: "#B8345E", soft: "#FAD3DF", paper: "#FFF8FB", ex: "#F2CB78", line: "#F0D0DA" },
  };

  /* ---------- Formes (fond fixe + chute) ---------- */
  const SHAPES = {
    bow: (c) => `<g fill="${c}"><path d="M12 12C8 7 3 7 3 11s5 4 9 1z"/><path d="M12 12c4-5 9-5 9-1s-5 4-9 1z"/><circle cx="12" cy="12" r="2.2"/><path d="M11 13l-3 6h2l2-5zM13 13l3 6h-2l-2-5z"/></g>`,
    note: (c) => `<g fill="${c}" stroke="${c}"><ellipse cx="7" cy="17" rx="3.2" ry="2.3" transform="rotate(-20 7 17)"/><path d="M10 17V4" stroke-width="1.6" fill="none"/><path d="M10 4c3 1 5 3 4 7" stroke-width="1.6" fill="none"/></g>`,
    heart: (c) => `<path fill="${c}" d="M12 20C5 15 3 11 3 8.5a4.5 4.5 0 0 1 9-1.5 4.5 4.5 0 0 1 9 1.5C21 11 19 15 12 20z"/>`,
    star: (c) => `<path fill="${c}" d="M12 3l2.6 5.6 6 .6-4.5 4 1.3 6L12 16l-5.4 3.2 1.3-6-4.5-4 6-.6z"/>`,
    dot: (c) => `<circle cx="12" cy="12" r="4" fill="${c}"/>`,
    flake: (c) => `<g stroke="${c}" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2"/></g>`,
    sparkle: (c) => `<path fill="${c}" d="M12 2c.6 4.6 2.4 6.9 7 8-4.6 1.1-6.4 3.4-7 8-.6-4.6-2.4-6.9-7-8 4.6-1.1 6.4-3.4 7-8z"/>`,
    daisy: () => `<g>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="12" cy="6.3" rx="2.2" ry="4.4" transform="rotate(${a} 12 12)" fill="#FFFFFF" stroke="#00000014" stroke-width=".4"/>`).join("")}<circle cx="12" cy="12" r="2.9" fill="#F2C14E"/></g>`,
    lily: (c) => `<g fill="${c}"><path d="M12 2.5c2.2 4 2.4 8.6 0 13-2.4-4.4-2.2-9 0-13z"/><path d="M12 15.5C8.6 14 5.2 10.6 3.5 6.8c4 .6 7.2 3.6 8.5 8.7z"/><path d="M12 15.5c3.4-1.5 6.8-4.9 8.5-8.7-4 .6-7.2 3.6-8.5 8.7z"/></g><path d="M12 15.5v6" stroke="#6E9B5E" stroke-width="1.4" stroke-linecap="round"/>`,
  };
  const g = (shape, color, x, y, k, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r} 12 12) scale(${k})">${SHAPES[shape](color)}</g>`;
  const svgUrl = (w, h, inner) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${inner}</svg>`)}")`;

  /* ---------- Motifs ----------
     css(p)  : motif fixe du fond        fall : formes qui tombent         */
  const W = "#ffffffb0";
  const MOTIFS = {
    pois: { name: "Pois", css: () => "radial-gradient(circle,rgba(255,255,255,.7) 2.2px,transparent 2.6px) 0 0/18px 18px", fall: ["dot", "bow"] },
    noeuds: { name: "Petits nœuds", css: (p) => svgUrl(90, 90, g("bow", p.acc + "33", 8, 6, 1) + g("bow", p.acc + "26", 52, 48, 0.85, 8) + g("bow", W, 56, 4, 0.6, -10) + g("bow", W, 10, 56, 0.55, 6)) + " 0 0/90px 90px", fall: ["bow"] },
    vichy: { name: "Vichy", css: (p) => `repeating-linear-gradient(0deg,${p.acc}14 0 9px,transparent 9px 18px),repeating-linear-gradient(90deg,${p.acc}14 0 9px,transparent 9px 18px)`, fall: ["bow", "heart"] },
    notes: { name: "Notes de musique", css: (p) => svgUrl(96, 96, g("note", p.acc + "30", 6, 8, 1, -10) + g("note", W, 54, 10, 0.8, 12) + g("note", p.acc + "24", 48, 54, 1.1, 8) + g("note", W, 10, 58, 0.7, -14)) + " 0 0/96px 96px", fall: ["note"] },
    melange: { name: "Mélange doux", css: (p) => svgUrl(110, 110, g("heart", p.acc + "2e", 6, 8, 0.8) + g("star", W, 58, 6, 0.7) + g("bow", p.acc + "2a", 62, 58, 0.8) + g("heart", W, 12, 64, 0.6) + g("star", p.acc + "24", 40, 40, 0.5)) + " 0 0/110px 110px", fall: ["heart", "star", "bow"] },
    /* spéciaux */
    flocons: { name: "Flocons", css: (p) => svgUrl(100, 100, g("flake", p.acc + "2a", 8, 8, 0.9) + g("flake", W, 58, 14, 0.7, 20) + g("star", p.acc + "22", 52, 60, 0.7) + g("flake", W, 12, 62, 0.6, 10)) + " 0 0/100px 100px", fall: ["flake", "bow"] },
    jardin: { name: "Vichy fleuri", css: (p) => `repeating-linear-gradient(0deg,${p.acc}1c 0 11px,transparent 11px 22px),repeating-linear-gradient(90deg,${p.acc}1c 0 11px,transparent 11px 22px)`, fall: ["heart", "daisy", "lily", "bow"] },
    paillettes: { name: "Paillettes", css: () => svgUrl(110, 110, g("sparkle", "#F2CB7855", 8, 8, 0.8) + g("sparkle", "#ffffff40", 64, 18, 0.5) + g("star", "#F2CB7840", 54, 64, 0.6) + g("sparkle", "#ffffff33", 14, 70, 0.45)) + " 0 0/110px 110px", fall: ["sparkle", "star"] },
  };

  const SPECIAL = { noel: ["noel", "flocons"], "nouvel-an": ["minuit", "paillettes"], teaser: ["vinyle", "jardin"] };
  CAL.themes = { PALETTES, MOTIFS, SPECIAL, SHAPES };

  CAL.resolveTheme = function (name) {
    const [pk, mk] = SPECIAL[name] || String(name || "fraise/noeuds").split("/");
    const p = PALETTES[pk] || PALETTES.fraise, m = MOTIFS[mk] || MOTIFS.noeuds;
    return { p, m, background: `${m.css(p)}, ${p.bg}` };
  };

  /** Applique un thème à toute la page */
  CAL.applyTheme = function (name) {
    const { p, m, background } = CAL.resolveTheme(name);
    const r = document.documentElement.style;
    r.setProperty("--rose", p.acc); r.setProperty("--rose-deep", p.deep); r.setProperty("--rose-soft", p.soft);
    r.setProperty("--paper", p.paper); r.setProperty("--on-bg", p.onBg); r.setProperty("--ex", p.ex); r.setProperty("--line-th", p.line);
    r.setProperty("--plum", p.onBg === "#FFE9F1" ? "#4B1D45" : p.onBg);
    const bd = document.querySelector(".backdrop");
    if (bd) bd.style.background = background;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", p.onBg === "#FFE9F1" ? "#24102B" : "#FFE4EC");
    CAL.fall.set(m.fall, p.ex === "#FFFFFF" ? [p.acc, "#FFFFFF", p.soft] : [p.acc, p.ex, "#FFFFFF", p.soft]);
  };

  /* ---------- Chute lente des formes ---------- */
  CAL.fall = (function () {
    let cv, ctx, parts = [], raf = null, shapes = ["bow"], colors = ["#E2557F", "#FFFFFF"], imgs = {};
    const reduced = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    function sprite(shape, color) {
      const key = shape + color;
      if (!imgs[key]) { const im = new Image(); im.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24">${SHAPES[shape](color)}</svg>`)}`; imgs[key] = im; }
      return imgs[key];
    }
    function spawn(top) {
      const W = innerWidth, H = innerHeight, s = 14 + Math.random() * 14;
      return { x: Math.random() * W, y: top ? -30 : Math.random() * H, s, vy: 0.25 + Math.random() * 0.45, sway: 0.6 + Math.random() * 1.2, ph: Math.random() * 6.28, r: (Math.random() - 0.5) * 0.6, vr: (Math.random() - 0.5) * 0.006, a: 0.45 + Math.random() * 0.4, img: sprite(shapes[(Math.random() * shapes.length) | 0], colors[(Math.random() * colors.length) | 0]) };
    }
    function size() { const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function frame(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of parts) {
        p.y += p.vy; p.ph += 0.01; p.r += p.vr;
        const x = p.x + Math.sin(p.ph) * p.sway * 10;
        if (p.y > innerHeight + 30) Object.assign(p, spawn(true));
        if (!p.img.complete) continue;
        ctx.save(); ctx.globalAlpha = p.a; ctx.translate(x, p.y); ctx.rotate(p.r + Math.sin(p.ph) * 0.25);
        ctx.drawImage(p.img, -p.s / 2, -p.s / 2, p.s, p.s); ctx.restore();
      }
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (reduced()) return;
      cv = document.querySelector(".fall");
      if (!cv) return;
      ctx = cv.getContext("2d"); size();
      const n = Math.round(Math.min(30, Math.max(16, (innerWidth * innerHeight) / 26000)));
      parts = Array.from({ length: n }, () => spawn(false));
      if (!raf) raf = requestAnimationFrame(frame);
    }
    addEventListener("resize", () => cv && size());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = null; } else if (cv && !raf && !reduced()) raf = requestAnimationFrame(frame);
    });
    return { set(sh, col) { shapes = sh; colors = col; start(); } };
  })();
})();
