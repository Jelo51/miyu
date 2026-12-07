/* =====================================================================
   MINI-JEU « Cours, Miyu ! » (case du 25/01)
   Course en 2D vue de dos, 3 couloirs, à travers 10 zones d'aéroport.
   - Glisser à gauche / droite : changer de couloir
   - Glisser vers le haut : sauter   - vers le bas : se baisser
   - Clavier : flèches ou ZQSD, espace pour sauter
   3 vies par zone ; si elle les perd toutes, elle reprend au début de la
   zone. À la fin, Loïs l'attend à l'arrivée.
   ===================================================================== */
(function () {
  const h = (...a) => CAL.h(...a);

  /* ---------- Les 10 zones ---------- */
  const ZONES = [
    { name: "Hall des départs", floor: "#E7E1D8", floor2: "#DDD5CA", wall: "#F3EFE8", ceil: "#E3DDD3", deco: "windows", sky: "#BFD8EC", trim: "#C9A46B", low: "suitcase", full: "trolley", sign: "DÉPARTS", signBg: "#22324A" },
    { name: "Enregistrement", floor: "#D8DDE2", floor2: "#CDD3D9", wall: "#EEF2F5", ceil: "#E2E7EB", deco: "counters", sky: "#BFD8EC", trim: "#3F6FB0", low: "suitcase", full: "trolley", sign: "ENREGISTREMENT", signBg: "#3F6FB0" },
    { name: "Contrôle de sécurité", floor: "#C8CDD2", floor2: "#BEC4CA", wall: "#E4E8EB", ceil: "#D7DCE0", deco: "panels", sky: "#BFD8EC", trim: "#5B6672", low: "tray", full: "scanner", sign: "CONTRÔLE", signBg: "#2F3A46" },
    { name: "Duty free", floor: "#F1E8E0", floor2: "#E8DDD3", wall: "#3A2A3C", ceil: "#2C2030", deco: "shops", sky: "#F6C9D4", trim: "#E8A0B4", low: "bag", full: "display", sign: "DUTY FREE", signBg: "#B0476A" },
    { name: "Porte d'embarquement", floor: "#E9E3DA", floor2: "#DFD8CD", wall: "#F4F0E9", ceil: "#E6E0D6", deco: "windows", sky: "#F3C9A8", trim: "#2F4B6E", low: "suitcase", full: "trolley", sign: "PORTE B12", signBg: "#2F4B6E", plane: true },
    { name: "Passerelle", floor: "#6F7C8B", floor2: "#66727F", wall: "#D9DDE1", ceil: "#CDD2D7", deco: "ribs", sky: "#BFD8EC", trim: "#9AA4AE", low: "suitcase", full: "foodcart", sign: "BIENVENUE À BORD", signBg: "#1F3B63" },
    { name: "Dans l'avion", floor: "#3F5078", floor2: "#38486D", wall: "#F4F3F0", ceil: "#E9E8E4", deco: "portholes", sky: "#9CC7EA", trim: "#C9CDD6", low: "bag", full: "foodcart", sign: "CEINTURES", signBg: "#1F3B63" },
    { name: "Tapis à bagages", floor: "#DEDAD3", floor2: "#D3CEC6", wall: "#E8E3DA", ceil: "#DCD6CC", deco: "carousel", sky: "#BFD8EC", trim: "#E2B84A", low: "suitcase", full: "trolley", sign: "BAGAGES", signBg: "#E2B84A", signInk: "#2A2A2A" },
    { name: "Douane", floor: "#D2D8DE", floor2: "#C7CED5", wall: "#E1E6EB", ceil: "#D5DBE1", deco: "panels", sky: "#BFD8EC", trim: "#22406E", low: "cone", full: "scanner", sign: "DOUANE", signBg: "#22406E" },
    { name: "Hall des arrivées", floor: "#F2E9E2", floor2: "#E9DED5", wall: "#FAF3EE", ceil: "#F0E6DE", deco: "windows", sky: "#F5D0DA", trim: "#D9708F", low: "suitcase", full: "trolley", sign: "ARRIVÉES", signBg: "#C94F73" },
  ];
  const SUITCASES = ["#E2557F", "#3F6FB0", "#F2B33D", "#4E9A7A", "#8C6BC2", "#E07B4F", "#2F3A46"];

  /* ---------- Réglages du jeu ---------- */
  const ZONE_TIME = 15;            // secondes par zone
  const D = 5;                     // distance de la caméra (perspective)
  const PZ = 1.1;                  // position du joueur (profondeur)
  const SPAWN_Z = 58;
  const LIVES = 3;

  function speedFor(zone) { return 15 + zone * 1.25; }
  function gapFor(zone) { return Math.max(10.5, 21 - zone * 1.05); }

  CAL.runnerEl = function (cfg, ctx) {
    cfg = cfg || {};
    const st = ctx.state({});
    const G = (st.game = Object.assign({ best: 0, plays: 0, finishes: 0, last: 0 }, st.game || {}));
    const wrap = h("div", { class: "runner" });
    const cv = h("canvas", { class: "runner-canvas", "aria-label": "Mini-jeu de course" });
    const overlay = h("div", { class: "runner-ov" });
    wrap.append(cv, overlay);

    const g = cv.getContext("2d");
    let W = 360, H = 560, U = 100, HOR = 180, dpr = 1;
    function resize() {
      const r = wrap.getBoundingClientRect();
      W = Math.max(280, r.width); H = Math.round(Math.min(W * 1.55, window.innerHeight * 0.74, 720));
      wrap.style.height = H + "px";
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      HOR = H * 0.3; U = W / 3.3;
    }

    /* ---------- projection ---------- */
    const sc = (z) => D / (Math.max(z, -D + 0.3) + D);
    const P = (x, y, z) => { const s = sc(z); return [W / 2 + x * U * s, HOR + (H - HOR) * s - y * U * s, s]; };

    /* ---------- état de partie ---------- */
    let S = null;
    function newRun(fromZone = 0, keepScore = 0) {
      S = {
        phase: "count", count: 3, countT: 0,
        t: fromZone * ZONE_TIME, zone: fromZone, zoneStartScore: keepScore, banner: 2.4,
        dist: 0, v: speedFor(fromZone), next: 14,
        lane: 0, x: 0, y: 0, vy: 0, slide: 0, run: 0,
        lives: LIVES, inv: 0, shake: 0, flash: 0,
        score: keepScore, objs: [], fx: [], lois: null, endT: 0, hits: 0,
      };
    }

    /* ---------- génération des obstacles ---------- */
    const rnd = (a, b) => a + Math.random() * (b - a);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    function heartsTrain(lane, z0, n, arcOver) {
      for (let i = 0; i < n; i++) {
        const z = z0 + i * 1.7;
        let y = 0.35;
        if (arcOver != null) { const d = (z - arcOver) / 2.6; y = Math.abs(d) < 1 ? 0.35 + 1.05 * (1 - d * d) : 0.35; }
        S.objs.push({ kind: "heart", lane, z, pz: z, y, phase: Math.random() * 6 });
      }
    }
    function obstacle(type, lane, z) {
      const Z = ZONES[S.zone];
      const o = { kind: type, lane, z, pz: z };
      if (type === "low") { o.variant = Z.low; o.color = pick(SUITCASES); }
      if (type === "full") { o.variant = Z.full; o.color = pick(SUITCASES); }
      if (type === "high") { o.text = Z.sign; o.bg = Z.signBg; o.ink = Z.signInk || "#fff"; }
      S.objs.push(o);
    }
    function spawnRow() {
      const z = SPAWN_Z, lanes = [-1, 0, 1].sort(() => Math.random() - 0.5);
      const lvl = S.zone;
      const r = Math.random();
      const kindFor = () => { const k = Math.random(); return k < 0.42 ? "low" : k < 0.72 ? "full" : "high"; };
      if (lvl >= 2 && r < 0.18 + lvl * 0.02) {
        // trois couloirs occupés : au moins un franchissable (saut ou glissade)
        const pass = Math.random() < 0.5 ? "low" : "high";
        obstacle(pass, lanes[0], z); obstacle("full", lanes[1], z); obstacle(Math.random() < 0.5 ? "full" : pass, lanes[2], z);
        if (pass === "low") heartsTrain(lanes[0], z - 3.4, 5, z);
      } else if (r < 0.62) {
        obstacle(kindFor(), lanes[0], z); obstacle(kindFor(), lanes[1], z);
        heartsTrain(lanes[2], z - 4, 6);
      } else {
        const k = kindFor();
        obstacle(k, lanes[0], z);
        if (k === "low" && Math.random() < 0.6) heartsTrain(lanes[0], z - 3.4, 5, z);
        else heartsTrain(lanes[1], z - 2, 7);
      }
    }

    /* ---------- commandes ---------- */
    function act(a) {
      if (!S || S.phase !== "play") return;
      if (a === "left") S.lane = Math.max(-1, S.lane - 1);
      if (a === "right") S.lane = Math.min(1, S.lane + 1);
      if (a === "up" && S.y <= 0.001) { S.vy = 5.6; S.slide = 0; CAL.sound("paper"); }
      if (a === "down") { if (S.y > 0) S.vy = -9; S.slide = 0.62; }
    }
    const onKey = (e) => {
      if (!wrap.isConnected) return;
      const k = e.key;
      const map = { ArrowLeft: "left", q: "left", a: "left", ArrowRight: "right", d: "right", ArrowUp: "up", z: "up", w: "up", " ": "up", ArrowDown: "down", s: "down" };
      if (map[k] && S && S.phase === "play") { e.preventDefault(); act(map[k]); }
    };
    window.addEventListener("keydown", onKey);
    let t0 = null;
    cv.addEventListener("touchstart", (e) => { const t = e.touches[0]; t0 = { x: t.clientX, y: t.clientY, used: false }; }, { passive: true });
    cv.addEventListener("touchmove", (e) => {
      if (S && S.phase === "play") e.preventDefault();
      if (!t0 || t0.used) return;
      const t = e.touches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      t0.used = true;
      act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    }, { passive: false });
    cv.addEventListener("touchend", () => { t0 = null; });
    // souris (ordinateur) : glisser aussi
    let m0 = null;
    cv.addEventListener("mousedown", (e) => { m0 = { x: e.clientX, y: e.clientY }; });
    window.addEventListener("mouseup", (e) => {
      if (!m0) return; const dx = e.clientX - m0.x, dy = e.clientY - m0.y; m0 = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    });

    /* ---------- boucle ---------- */
    let raf = 0, last = 0, running = false;
    function loop(ts) {
      if (!wrap.isConnected) { stop(); return; }
      const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts;
      if (!document.hidden) { update(dt); draw(); }
      raf = requestAnimationFrame(loop);
    }
    function start() { if (running) return; running = true; last = 0; raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); window.removeEventListener("keydown", onKey); }
    ctx.cleanup && ctx.cleanup(stop);

    function update(dt) {
      if (!S) return;
      S.run += dt * (S.phase === "end" ? 0 : 1);
      S.flash = Math.max(0, S.flash - dt * 2.5); S.shake = Math.max(0, S.shake - dt * 3);
      S.fx = S.fx.filter((f) => (f.t += dt) < f.life);
      if (S.phase === "count") {
        S.countT += dt;
        if (S.countT >= 0.75) { S.countT = 0; S.count--; CAL.sound(S.count > 0 ? "tick" : "chime"); if (S.count <= 0) S.phase = "play"; }
        return;
      }
      if (S.phase === "dead" || S.phase === "end") return;

      // temps et zones
      if (S.phase === "play") {
        S.t += dt;
        const z = Math.min(9, Math.floor(S.t / ZONE_TIME));
        if (z !== S.zone) { S.zone = z; S.zoneStartScore = S.score; S.banner = 2.4; S.lives = Math.min(LIVES, S.lives + 1); CAL.sound("sparkle"); }
        S.v += (speedFor(S.zone) - S.v) * Math.min(1, dt * 1.5);
        if (S.t >= ZONE_TIME * 10) { S.phase = "arrive"; S.arriveT = 0; }
      }
      if (S.phase === "arrive") {
        S.arriveT += dt;
        if (!S.lois && S.arriveT > 1.6) S.lois = { z: SPAWN_Z * 0.8 };
        if (S.lois) {
          S.lane = -0.38; // elle se décale pour arriver à côté de lui
          if (S.lois.z < PZ + 7) S.v = Math.max(0, S.v - dt * 22);
          if (S.lois.z <= PZ + 0.9 || S.v <= 0.2) { S.v = 0; if (!S.endT) { S.endT = 0.001; CAL.sound("tada"); for (let i = 0; i < 22; i++) S.fx.push({ type: "love", x: rnd(-0.9, 0.9), y: rnd(1.9, 2.3), vx: rnd(-0.8, 0.8), vy: rnd(0.6, 1.6), t: 0, life: rnd(1.4, 2.4) }); } }
        }
        if (S.endT) { S.endT += dt; if (S.endT > 2.2) finish(); }
      }
      S.banner = Math.max(0, S.banner - dt);
      S.inv = Math.max(0, S.inv - dt);

      // déplacements
      const step = S.v * dt;
      S.dist += step;
      S.x += (S.lane - S.x) * Math.min(1, dt * 16);
      if (S.y > 0 || S.vy > 0) { S.vy -= 18 * dt; S.y = Math.max(0, S.y + S.vy * dt); if (S.y === 0) S.vy = 0; }
      S.slide = Math.max(0, S.slide - dt);
      if (S.lois) S.lois.z -= step;

      // apparition
      if (S.phase === "play" && S.t < ZONE_TIME * 10 - 2.2) {
        S.next -= step;
        if (S.next <= 0) { spawnRow(); S.next = gapFor(S.zone) * rnd(0.9, 1.15); }
      }

      // objets + collisions
      const lanePos = Math.round(S.x), centered = Math.abs(S.x - lanePos) < 0.42;
      for (const o of S.objs) {
        o.pz = o.z; o.z -= step;
        if (o.dead) continue;
        const cross = o.pz >= PZ - 0.5 && o.z <= PZ + 0.5;
        if (!cross || !centered || o.lane !== lanePos) continue;
        if (o.kind === "heart") {
          const high = o.y > 0.8;
          if ((high && S.y > 0.45) || (!high && S.y < 0.9)) {
            o.dead = true; S.score++;
            S.fx.push({ type: "plus", x: o.lane, y: 1.5, t: 0, life: 0.6 });
            if (S.score % 2 === 0) CAL.sound("tick");
          }
          continue;
        }
        if (S.inv > 0) continue;
        let hit = false;
        if (o.kind === "full") hit = true;
        if (o.kind === "low") hit = S.y < 0.5;
        if (o.kind === "high") hit = S.slide <= 0;
        if (hit) {
          o.dead = true; S.hits++;
          S.lives--; S.inv = 1.4; S.shake = 1; S.flash = 1;
          S.score = Math.max(0, S.score - 5);
          CAL.sound("locked");
          if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {}
          if (S.lives <= 0) { S.phase = "dead"; showDead(); }
        }
      }
      S.objs = S.objs.filter((o) => o.z > -3 && !(o.dead && o.kind === "heart"));
    }

    /* ---------- dessin ---------- */
    function mix(a, b, k) {
      const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
      const r = Math.round(((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k);
      const gg = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k);
      const bb = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
      return `rgb(${r},${gg},${bb})`;
    }
    function quad(a, b, c, d, fill) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fillStyle = fill; g.fill(); }
    function rr(x, y, w, hh, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, hh, r); else g.rect(x, y, w, hh); }
    function heart(x, y, s, fill) {
      g.save(); g.translate(x, y); g.scale(s / 10, s / 10);
      g.beginPath(); g.moveTo(0, 3); g.bezierCurveTo(0, 0, -5, -1, -5, -4.5); g.bezierCurveTo(-5, -8, -1, -8.5, 0, -5.5); g.bezierCurveTo(1, -8.5, 5, -8, 5, -4.5); g.bezierCurveTo(5, -1, 0, 0, 0, 3); g.closePath();
      g.fillStyle = fill; g.fill(); g.restore();
    }

    const RW = 1.5, WH = 2.5, CH = 4.4; // demi-largeur du sol, hauteur des murs, plafond
    function drawWorld() {
      const Z = ZONES[S.zone];
      // fond (au loin)
      g.fillStyle = Z.ceil; g.fillRect(0, 0, W, H);
      const far = 70;
      // plafond
      quad(P(-RW - 0.3, CH, -0.5), P(RW + 0.3, CH, -0.5), P(RW + 0.3, CH, far), P(-RW - 0.3, CH, far), Z.ceil);
      // murs
      quad(P(-RW - 0.3, 0, -0.5), P(-RW - 0.3, CH, -0.5), P(-RW - 0.3, CH, far), P(-RW - 0.3, 0, far), Z.wall);
      quad(P(RW + 0.3, 0, -0.5), P(RW + 0.3, CH, -0.5), P(RW + 0.3, CH, far), P(RW + 0.3, 0, far), Z.wall);
      // fond du couloir
      const a = P(-RW - 0.3, CH, far), b = P(RW + 0.3, 0, far);
      g.fillStyle = mix(Z.wall, "#FFFFFF", 0.35); g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
      // sol
      quad(P(-RW - 0.3, 0, -0.5), P(RW + 0.3, 0, -0.5), P(RW + 0.3, 0, far), P(-RW - 0.3, 0, far), Z.floor);
      // bandes du sol
      const T = 3, off = S.dist % T;
      for (let k = 0; k < far / T; k++) {
        const z1 = k * T - off, z2 = z1 + T / 2;
        if (z2 < -0.5) continue;
        quad(P(-RW - 0.3, 0, Math.max(z1, -0.5)), P(RW + 0.3, 0, Math.max(z1, -0.5)), P(RW + 0.3, 0, z2), P(-RW - 0.3, 0, z2), Z.floor2);
      }
      // lignes des couloirs
      g.strokeStyle = "rgba(255,255,255,.55)";
      for (const lx of [-0.5, 0.5]) {
        for (let k = 0; k < far / 4; k++) {
          const z1 = k * 4 - (S.dist % 4), z2 = z1 + 1.6;
          if (z2 < -0.4) continue;
          const p1 = P(lx, 0, Math.max(z1, -0.4)), p2 = P(lx, 0, z2);
          g.lineWidth = Math.max(1, 3 * p2[2]); g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke();
        }
      }
      // plinthes
      for (const sx of [-1, 1]) {
        const x = sx * (RW + 0.3);
        quad(P(x, 0, -0.5), P(x, 0.12, -0.5), P(x, 0.12, far), P(x, 0, far), Z.trim);
      }
      // décor des murs (du plus loin au plus près)
      const PER = 6, o2 = S.dist % PER;
      for (let k = Math.ceil(far / PER); k >= 0; k--) {
        const z = k * PER - o2;
        if (z < -2) continue;
        for (const sx of [-1, 1]) wallDeco(Z, sx, z, k);
      }
      // lumières au plafond
      for (let k = Math.ceil(far / 5); k >= 0; k--) {
        const z = k * 5 - (S.dist % 5); if (z < -0.5) continue;
        quad(P(-0.5, CH - 0.01, z), P(0.5, CH - 0.01, z), P(0.5, CH - 0.01, z + 1.2), P(-0.5, CH - 0.01, z + 1.2), "rgba(255,255,255,.75)");
      }
    }
    function wallDeco(Z, sx, z, k) {
      const x = sx * (RW + 0.29);
      const L = 3.6; // longueur d'un élément
      const pt = (y, dz) => P(x, y, z + dz);
      if (Z.deco === "windows") {
        quad(pt(0.5, 0), pt(3.6, 0), pt(3.6, L), pt(0.5, L), Z.sky);
        quad(pt(0.5, 0), pt(1.05, 0), pt(1.05, L), pt(0.5, L), "rgba(255,255,255,.35)");
        if (Z.plane && k % 3 === 0) { const c = pt(2.2, L / 2); g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.ellipse(c[0], c[1], 26 * c[2] * U / 100, 6 * c[2] * U / 100, 0, 0, 7); g.fill(); }
        quad(pt(0.45, 0), pt(3.65, 0), pt(3.65, 0.18), pt(0.45, 0.18), Z.trim);
      } else if (Z.deco === "counters") {
        quad(pt(0, 0.4), pt(1.1, 0.4), pt(1.1, 3.2), pt(0, 3.2), Z.trim);
        quad(pt(1.1, 0.4), pt(1.25, 0.4), pt(1.25, 3.2), pt(1.1, 3.2), "#F7F9FB");
        quad(pt(2.1, 0.8), pt(2.9, 0.8), pt(2.9, 2.8), pt(2.1, 2.8), "#22324A");
        quad(pt(2.3, 1.1), pt(2.7, 1.1), pt(2.7, 2.5), pt(2.3, 2.5), "#F2B33D");
      } else if (Z.deco === "panels") {
        quad(pt(0.3, 0.3), pt(3.4, 0.3), pt(3.4, L - 0.3), pt(0.3, L - 0.3), mix(Z.wall, Z.trim, 0.12));
        quad(pt(2.3, 0.9), pt(3, 0.9), pt(3, 2.7), pt(2.3, 2.7), Z.trim);
      } else if (Z.deco === "shops") {
        quad(pt(0.2, 0.2), pt(3.3, 0.2), pt(3.3, L - 0.2), pt(0.2, L - 0.2), "#FFF4F7");
        quad(pt(2.8, 0.2), pt(3.3, 0.2), pt(3.3, L - 0.2), pt(2.8, L - 0.2), Z.trim);
        for (let i = 0; i < 3; i++) { const yy = 0.7 + i * 0.7; quad(pt(yy, 0.4), pt(yy + 0.08, 0.4), pt(yy + 0.08, L - 0.4), pt(yy, L - 0.4), "rgba(58,42,60,.25)"); }
        for (let i = 0; i < 4; i++) { const c = pt(1.0, 0.6 + i * 0.75); g.fillStyle = SUITCASES[(i + k) % SUITCASES.length]; g.fillRect(c[0] - 3 * c[2], c[1] - 10 * c[2], 6 * c[2], 10 * c[2]); }
      } else if (Z.deco === "ribs") {
        quad(pt(0, 0), pt(CH, 0), pt(CH, 0.35), pt(0, 0.35), mix(Z.wall, "#7C8691", 0.35));
        quad(pt(1.2, 1), pt(2.6, 1), pt(2.6, 2.6), pt(1.2, 2.6), "rgba(255,255,255,.4)");
      } else if (Z.deco === "portholes") {
        for (const dz of [0.9, 2.7]) { const c = pt(2.1, dz); g.fillStyle = "#D9DDE3"; g.beginPath(); g.ellipse(c[0], c[1], 13 * c[2] * U / 100 * 0.6, 18 * c[2] * U / 100, 0, 0, 7); g.fill(); g.fillStyle = Z.sky; g.beginPath(); g.ellipse(c[0], c[1], 9 * c[2] * U / 100 * 0.6, 13 * c[2] * U / 100, 0, 0, 7); g.fill(); }
        quad(pt(3.1, 0), pt(3.5, 0), pt(3.5, L), pt(3.1, L), "#C9CDD6");
      } else if (Z.deco === "carousel") {
        quad(pt(0, 0), pt(0.7, 0), pt(0.7, L), pt(0, L), "#4B535C");
        for (let i = 0; i < 3; i++) { const c = pt(0.85, 0.5 + i * 1.1); g.fillStyle = SUITCASES[(i * 2 + k) % SUITCASES.length]; rr(c[0] - 9 * c[2], c[1] - 9 * c[2], 18 * c[2], 9 * c[2], 2 * c[2]); g.fill(); }
        quad(pt(2.4, 1), pt(3.1, 1), pt(3.1, 2.6), pt(2.4, 2.6), Z.trim);
      }
    }

    /* ----- obstacles ----- */
    function drawObj(o) {
      const [x, y, s] = P(o.lane, 0, o.z);
      const u = U * s;
      if (o.kind === "heart") {
        const bob = Math.sin(S.run * 5 + o.phase) * 0.06;
        const [hx, hy] = P(o.lane, o.y + bob + 0.25, o.z);
        heart(hx, hy, u * 0.36, "#E2557F");
        g.globalAlpha = 0.5; heart(hx - u * 0.05, hy - u * 0.06, u * 0.12, "#FFFFFF"); g.globalAlpha = 1;
        return;
      }
      // ombre
      g.fillStyle = "rgba(0,0,0,.12)"; g.beginPath(); g.ellipse(x, y, u * 0.38, u * 0.07, 0, 0, 7); g.fill();
      if (o.kind === "low") drawLow(o, x, y, u);
      else if (o.kind === "full") drawFull(o, x, y, u);
      else drawHigh(o, x, y, u, s);
    }
    function drawLow(o, x, y, u) {
      const v = o.variant;
      if (v === "cone") {
        g.fillStyle = "#F07A2A"; g.beginPath(); g.moveTo(x - u * 0.2, y); g.lineTo(x + u * 0.2, y); g.lineTo(x + u * 0.05, y - u * 0.55); g.lineTo(x - u * 0.05, y - u * 0.55); g.closePath(); g.fill();
        g.fillStyle = "#fff"; g.fillRect(x - u * 0.13, y - u * 0.33, u * 0.26, u * 0.07);
        g.fillStyle = "#2F3A46"; g.fillRect(x - u * 0.26, y - u * 0.05, u * 0.52, u * 0.05);
        return;
      }
      if (v === "tray") {
        g.fillStyle = "#8A939C"; rr(x - u * 0.38, y - u * 0.28, u * 0.76, u * 0.28, u * 0.04); g.fill();
        g.fillStyle = "#6E7780"; g.fillRect(x - u * 0.38, y - u * 0.28, u * 0.76, u * 0.06);
        g.fillStyle = "#3A4148"; g.fillRect(x - u * 0.45, y - u * 0.04, u * 0.9, u * 0.04);
        g.fillStyle = o.color; rr(x - u * 0.2, y - u * 0.4, u * 0.3, u * 0.14, u * 0.03); g.fill();
        return;
      }
      if (v === "bag") {
        g.fillStyle = o.color; rr(x - u * 0.26, y - u * 0.48, u * 0.52, u * 0.48, u * 0.05); g.fill();
        g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = Math.max(1, u * 0.035); g.beginPath(); g.arc(x, y - u * 0.48, u * 0.13, Math.PI, 0); g.stroke();
        g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(x - u * 0.1, y - u * 0.32, u * 0.2, u * 0.1);
        return;
      }
      // valise
      g.fillStyle = o.color; rr(x - u * 0.3, y - u * 0.55, u * 0.6, u * 0.5, u * 0.07); g.fill();
      g.fillStyle = "rgba(0,0,0,.15)"; for (const dx of [-0.12, 0.12]) g.fillRect(x + u * dx - u * 0.015, y - u * 0.52, u * 0.03, u * 0.44);
      g.strokeStyle = "#2F3A46"; g.lineWidth = Math.max(1, u * 0.04); g.beginPath(); g.moveTo(x - u * 0.1, y - u * 0.55); g.lineTo(x - u * 0.1, y - u * 0.66); g.lineTo(x + u * 0.1, y - u * 0.66); g.lineTo(x + u * 0.1, y - u * 0.55); g.stroke();
      g.fillStyle = "#2F3A46"; for (const dx of [-0.22, 0.22]) { g.beginPath(); g.arc(x + u * dx, y - u * 0.03, u * 0.04, 0, 7); g.fill(); }
    }
    function drawFull(o, x, y, u) {
      const v = o.variant;
      if (v === "scanner") {
        g.fillStyle = "#AEB6BF"; rr(x - u * 0.45, y - u * 1.0, u * 0.9, u * 1.0, u * 0.06); g.fill();
        g.fillStyle = "#2F3A46"; rr(x - u * 0.3, y - u * 0.75, u * 0.6, u * 0.32, u * 0.04); g.fill();
        g.fillStyle = "#79C0A0"; g.fillRect(x - u * 0.24, y - u * 0.68, u * 0.48, u * 0.18);
        g.fillStyle = "#E2557F"; g.beginPath(); g.arc(x + u * 0.32, y - u * 0.9, u * 0.05, 0, 7); g.fill();
        g.fillStyle = "#3A4148"; g.fillRect(x - u * 0.5, y - u * 0.3, u * 1.0, u * 0.08);
        return;
      }
      if (v === "display") {
        g.fillStyle = "#F4E7EC"; rr(x - u * 0.42, y - u * 1.15, u * 0.84, u * 1.15, u * 0.05); g.fill();
        g.fillStyle = "#B0476A"; g.fillRect(x - u * 0.42, y - u * 1.15, u * 0.84, u * 0.12);
        for (let r = 0; r < 3; r++) {
          const yy = y - u * (0.85 - r * 0.28);
          g.fillStyle = "rgba(58,42,60,.2)"; g.fillRect(x - u * 0.36, yy + u * 0.16, u * 0.72, u * 0.03);
          for (let i = 0; i < 4; i++) { g.fillStyle = SUITCASES[(i + r * 2) % SUITCASES.length]; rr(x - u * 0.3 + i * u * 0.17, yy, u * 0.1, u * 0.16, u * 0.03); g.fill(); }
        }
        return;
      }
      if (v === "foodcart") {
        g.fillStyle = "#C9CED6"; rr(x - u * 0.32, y - u * 1.05, u * 0.64, u * 1.0, u * 0.05); g.fill();
        g.fillStyle = "#AEB4BD"; for (let i = 0; i < 3; i++) g.fillRect(x - u * 0.28, y - u * (0.95 - i * 0.3), u * 0.56, u * 0.03);
        g.fillStyle = "#E2557F"; g.fillRect(x - u * 0.32, y - u * 1.05, u * 0.64, u * 0.08);
        g.fillStyle = "#2F3A46"; for (const dx of [-0.24, 0.24]) { g.beginPath(); g.arc(x + u * dx, y - u * 0.03, u * 0.05, 0, 7); g.fill(); }
        return;
      }
      // chariot de bagages
      g.strokeStyle = "#5B6672"; g.lineWidth = Math.max(1.5, u * 0.05);
      g.beginPath(); g.moveTo(x - u * 0.38, y - u * 0.12); g.lineTo(x + u * 0.38, y - u * 0.12); g.moveTo(x + u * 0.38, y - u * 0.12); g.lineTo(x + u * 0.3, y - u * 1.15); g.lineTo(x - u * 0.15, y - u * 1.15); g.stroke();
      const cols = [o.color, SUITCASES[(SUITCASES.indexOf(o.color) + 2) % SUITCASES.length], SUITCASES[(SUITCASES.indexOf(o.color) + 4) % SUITCASES.length]];
      g.fillStyle = cols[0]; rr(x - u * 0.36, y - u * 0.5, u * 0.62, u * 0.36, u * 0.05); g.fill();
      g.fillStyle = cols[1]; rr(x - u * 0.3, y - u * 0.82, u * 0.5, u * 0.32, u * 0.05); g.fill();
      g.fillStyle = cols[2]; rr(x - u * 0.22, y - u * 1.02, u * 0.36, u * 0.2, u * 0.04); g.fill();
      g.fillStyle = "#2F3A46"; for (const dx of [-0.3, 0.3]) { g.beginPath(); g.arc(x + u * dx, y - u * 0.05, u * 0.05, 0, 7); g.fill(); }
    }
    function drawHigh(o, x, y, u, s) {
      const top = y - u * 1.45, bot = y - u * 0.85;
      g.strokeStyle = "#5B6672"; g.lineWidth = Math.max(1.5, u * 0.05);
      g.beginPath(); g.moveTo(x - u * 0.44, y); g.lineTo(x - u * 0.44, top); g.moveTo(x + u * 0.44, y); g.lineTo(x + u * 0.44, top); g.stroke();
      g.fillStyle = o.bg; rr(x - u * 0.48, top, u * 0.96, bot - top, u * 0.05); g.fill();
      g.fillStyle = o.ink; g.textAlign = "center"; g.textBaseline = "middle";
      let fs = u * 0.2; g.font = `700 ${fs}px Karla, sans-serif`;
      const wmax = u * 0.86; const tw = g.measureText(o.text).width; if (tw > wmax) { fs *= wmax / tw; g.font = `700 ${fs}px Karla, sans-serif`; }
      g.fillText(o.text, x, (top + bot) / 2 + 1);
      g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x - u * 0.48, top, u * 0.96, (bot - top) * 0.3);
    }

    /* ----- personnages ----- */
    const SKIN_M = "#6B4330", SKIN_L = "#5A3626", HAIR = "#17110F";
    function drawMiyu(x, yGround, u, airY, sliding, t, blink) {
      if (blink && Math.floor(t * 14) % 2) return;
      // ombre au sol
      g.fillStyle = "rgba(0,0,0,.16)"; g.beginPath(); g.ellipse(x, yGround, u * 0.27 * (1 - Math.min(0.5, airY * 0.3)), u * 0.06, 0, 0, 7); g.fill();
      g.save(); g.translate(x, yGround - airY * u);
      if (sliding) g.scale(1.08, 0.62);
      const ph = t * 13, sw = Math.sin(ph), inAir = airY > 0.02;
      // jambes
      g.lineCap = "round";
      for (const side of [-1, 1]) {
        const lift = inAir ? 0.06 : Math.max(0, side * sw) * 0.1;
        g.strokeStyle = SKIN_M; g.lineWidth = u * 0.085;
        g.beginPath(); g.moveTo(side * u * 0.08, -u * 0.32); g.lineTo(side * u * 0.09, -u * (0.06 + lift)); g.stroke();
        g.fillStyle = "#F4F1EE"; rr(side * u * 0.09 - u * 0.06, -u * (0.08 + lift), u * 0.12, u * 0.08, u * 0.03); g.fill();
      }
      // jupe longue
      const sway = sw * u * 0.025;
      g.fillStyle = "#1D1A21"; g.beginPath();
      g.moveTo(-u * 0.17, -u * 0.74); g.lineTo(u * 0.17, -u * 0.74); g.lineTo(u * 0.25 + sway, -u * 0.27); g.quadraticCurveTo(0, -u * 0.22, -u * 0.25 + sway, -u * 0.27); g.closePath(); g.fill();
      // ventre (crop top)
      g.fillStyle = SKIN_M; g.fillRect(-u * 0.16, -u * 0.79, u * 0.32, u * 0.06);
      // bras
      for (const side of [-1, 1]) {
        const a = inAir ? -0.9 * side : sw * side * 0.7;
        g.strokeStyle = SKIN_M; g.lineWidth = u * 0.07;
        g.beginPath(); g.moveTo(side * u * 0.2, -u * 0.98);
        g.lineTo(side * u * 0.26 + Math.sin(a) * u * 0.08, -u * 0.72 - Math.cos(a) * u * 0.02); g.stroke();
      }
      // t-shirt lilas
      g.fillStyle = "#A9AEE8"; rr(-u * 0.22, -u * 1.06, u * 0.44, u * 0.29, u * 0.07); g.fill();
      g.fillStyle = "#979CD8"; rr(-u * 0.27, -u * 1.05, u * 0.1, u * 0.12, u * 0.04); g.fill(); rr(u * 0.17, -u * 1.05, u * 0.1, u * 0.12, u * 0.04); g.fill();
      // sac beige sur l'épaule droite
      const bagBob = inAir ? -u * 0.03 : Math.abs(sw) * u * 0.02;
      g.strokeStyle = "#A8977C"; g.lineWidth = u * 0.03; g.beginPath(); g.moveTo(u * 0.12, -u * 1.05); g.lineTo(u * 0.3, -u * 0.86 + bagBob); g.stroke();
      g.fillStyle = "#C9B79C"; g.beginPath(); g.moveTo(u * 0.2, -u * 0.86 + bagBob); g.lineTo(u * 0.44, -u * 0.86 + bagBob); g.lineTo(u * 0.47, -u * 0.55 + bagBob); g.lineTo(u * 0.18, -u * 0.55 + bagBob); g.closePath(); g.fill();
      g.fillStyle = "#B8A68A"; g.fillRect(u * 0.2, -u * 0.86 + bagBob, u * 0.24, u * 0.04);
      // cou
      g.fillStyle = SKIN_M; g.fillRect(-u * 0.05, -u * 1.12, u * 0.1, u * 0.08);
      // locks (dans le dos)
      g.strokeStyle = HAIR; g.lineWidth = u * 0.04;
      for (let i = -4; i <= 4; i++) {
        const bx = i * u * 0.042, len = u * (0.3 + (4 - Math.abs(i)) * 0.012);
        const wob = Math.sin(ph * 0.5 + i) * u * 0.02;
        g.beginPath(); g.moveTo(bx, -u * 1.24); g.quadraticCurveTo(bx + wob, -u * 1.08, bx + wob * 1.5 + i * u * 0.008, -u * 1.24 + len); g.stroke();
      }
      // tête (de dos : cheveux)
      g.fillStyle = HAIR; g.beginPath(); g.arc(0, -u * 1.28, u * 0.19, 0, 7); g.fill();
      // oreilles + créoles dorées
      for (const side of [-1, 1]) {
        g.fillStyle = SKIN_M; g.beginPath(); g.ellipse(side * u * 0.185, -u * 1.25, u * 0.03, u * 0.045, 0, 0, 7); g.fill();
        g.strokeStyle = "#D9B36A"; g.lineWidth = Math.max(1, u * 0.015); g.beginPath(); g.arc(side * u * 0.19, -u * 1.19, u * 0.025, 0, 7); g.stroke();
        g.strokeStyle = "#D9B36A"; g.beginPath(); g.moveTo(side * u * 0.17, -u * 1.29); g.lineTo(side * u * 0.12, -u * 1.31); g.stroke(); // branches de lunettes
      }
      // chignon
      g.fillStyle = HAIR; g.beginPath(); g.arc(0, -u * 1.5, u * 0.085, 0, 7); g.fill();
      g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = Math.max(1, u * 0.012);
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, -u * 1.5, u * (0.025 + i * 0.016), 0.3 + i, 2.2 + i); g.stroke(); }
      g.fillStyle = "#2B2224"; g.fillRect(-u * 0.06, -u * 1.43, u * 0.12, u * 0.025);
      g.restore();
    }
    function drawLois(x, y, u, t) {
      g.fillStyle = "rgba(0,0,0,.16)"; g.beginPath(); g.ellipse(x, y, u * 0.3, u * 0.06, 0, 0, 7); g.fill();
      g.save(); g.translate(x, y - Math.abs(Math.sin(t * 6)) * u * 0.03);
      g.lineCap = "round";
      // jambes : pantalon noir à bandes blanches
      for (const side of [-1, 1]) {
        g.fillStyle = "#1A1A1E"; g.fillRect(side * u * 0.11 - u * 0.07, -u * 0.72, u * 0.14, u * 0.66);
        g.fillStyle = "#EDEDED"; g.fillRect(side * u * 0.11 + side * u * 0.045 - u * 0.012, -u * 0.7, u * 0.012, u * 0.6); g.fillRect(side * u * 0.11 + side * u * 0.025 - u * 0.006, -u * 0.7, u * 0.012, u * 0.6);
        g.fillStyle = "#F4F1EE"; rr(side * u * 0.11 - u * 0.08, -u * 0.08, u * 0.16, u * 0.08, u * 0.03); g.fill();
      }
      // t-shirt noir ample
      g.fillStyle = "#141417"; rr(-u * 0.27, -u * 1.25, u * 0.54, u * 0.58, u * 0.08); g.fill();
      g.fillStyle = "#141417"; rr(-u * 0.37, -u * 1.24, u * 0.16, u * 0.2, u * 0.05); g.fill(); rr(u * 0.21, -u * 1.24, u * 0.16, u * 0.2, u * 0.05); g.fill();
      // bras qui tiennent la pancarte
      g.strokeStyle = SKIN_L; g.lineWidth = u * 0.075;
      for (const side of [-1, 1]) { g.beginPath(); g.moveTo(side * u * 0.31, -u * 1.08); g.lineTo(side * u * 0.26, -u * 0.95); g.stroke(); }
      // pancarte
      g.fillStyle = "#FFFFFF"; rr(-u * 0.36, -u * 1.08, u * 0.72, u * 0.3, u * 0.03); g.fill();
      g.strokeStyle = "#E2557F"; g.lineWidth = Math.max(1, u * 0.012); rr(-u * 0.33, -u * 1.05, u * 0.66, u * 0.24, u * 0.02); g.stroke();
      g.fillStyle = "#E2557F"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 ${u * 0.16}px Gloock, Georgia, serif`;
      g.fillText("MIYU", -u * 0.03, -u * 0.925);
      heart(u * 0.24, -u * 0.91, u * 0.1, "#E2557F");
      // cou + tête
      g.fillStyle = SKIN_L; g.fillRect(-u * 0.055, -u * 1.33, u * 0.11, u * 0.1);
      g.beginPath(); g.ellipse(0, -u * 1.5, u * 0.19, u * 0.21, 0, 0, 7); g.fill();
      // visage souriant
      g.fillStyle = "#1A100C"; for (const side of [-1, 1]) { g.beginPath(); g.ellipse(side * u * 0.07, -u * 1.53, u * 0.018, u * 0.012, 0, 0, 7); g.fill(); }
      g.fillStyle = "#FFFFFF"; g.beginPath(); g.moveTo(-u * 0.09, -u * 1.44); g.quadraticCurveTo(0, -u * 1.35, u * 0.09, -u * 1.44); g.closePath(); g.fill();
      g.strokeStyle = "#2A1A14"; g.lineWidth = Math.max(1, u * 0.012); g.beginPath(); g.moveTo(-u * 0.06, -u * 1.465); g.quadraticCurveTo(0, -u * 1.48, u * 0.06, -u * 1.465); g.stroke();
      // bonnet en wax (bleu à fleurs rouges)
      g.fillStyle = "#2F5A9E"; g.beginPath(); g.ellipse(0, -u * 1.64, u * 0.25, u * 0.17, 0, Math.PI, 0); g.lineTo(u * 0.25, -u * 1.6); g.quadraticCurveTo(0, -u * 1.55, -u * 0.25, -u * 1.6); g.closePath(); g.fill();
      g.fillStyle = "#D6452F"; [[-0.13, -1.7], [0.02, -1.76], [0.15, -1.68], [-0.02, -1.63], [0.2, -1.62], [-0.2, -1.63]].forEach(([fx, fy]) => { g.beginPath(); g.arc(fx * u, fy * u, u * 0.03, 0, 7); g.fill(); });
      g.fillStyle = "#1E3F75"; g.fillRect(-u * 0.25, -u * 1.61, u * 0.5, u * 0.03);
      g.restore();
    }

    /* ----- interface ----- */
    function drawHUD() {
      const Z = ZONES[S.zone];
      // cœurs
      g.fillStyle = "rgba(255,255,255,.88)"; rr(10, 10, 92, 34, 17); g.fill();
      heart(30, 28, 18, "#E2557F");
      g.fillStyle = "#2A1F22"; g.font = "700 17px Karla, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(String(S.score), 44, 28);
      // vies
      g.fillStyle = "rgba(255,255,255,.88)"; rr(W - 86, 10, 76, 34, 17); g.fill();
      for (let i = 0; i < LIVES; i++) { g.fillStyle = i < S.lives ? "#A9AEE8" : "rgba(0,0,0,.12)"; g.beginPath(); g.arc(W - 68 + i * 20, 27, 7, 0, 7); g.fill(); }
      // progression des 10 zones
      const bw = W - 140, bx = 70 + 0, by = 54;
      const prog = Math.min(1, S.t / (ZONE_TIME * 10));
      g.fillStyle = "rgba(255,255,255,.7)"; rr(bx, by, bw, 6, 3); g.fill();
      g.fillStyle = "#E2557F"; rr(bx, by, Math.max(6, bw * prog), 6, 3); g.fill();
      for (let i = 1; i < 10; i++) { g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(bx + (bw * i) / 10 - 0.5, by, 1, 6); }
      heart(bx + bw + 12, by + 5, 12, "#E2557F");
      // nom de la zone
      if (S.banner > 0 && S.phase !== "arrive") {
        const a = Math.min(1, S.banner * 1.5);
        g.globalAlpha = a;
        const txt = `${S.zone + 1}/10 · ${Z.name}`;
        g.font = "700 15px Karla, sans-serif"; const tw = g.measureText(txt).width;
        g.fillStyle = "rgba(29,26,33,.82)"; rr(W / 2 - tw / 2 - 14, 72, tw + 28, 30, 15); g.fill();
        g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(txt, W / 2, 88);
        g.globalAlpha = 1;
      }
      if (S.phase === "count") {
        g.fillStyle = "rgba(255,255,255,.92)"; g.font = `400 ${Math.round(W * 0.26)}px Gloock, Georgia, serif`; g.textAlign = "center";
        g.strokeStyle = "rgba(0,0,0,.15)"; g.lineWidth = 6;
        const txt = S.count > 0 ? String(S.count) : "";
        g.strokeText(txt, W / 2, H * 0.45); g.fillText(txt, W / 2, H * 0.45);
      }
    }

    function draw() {
      if (!S) return;
      g.save();
      if (S.shake) g.translate((Math.random() - 0.5) * 10 * S.shake, (Math.random() - 0.5) * 6 * S.shake);
      drawWorld();
      // objets + joueur triés par profondeur
      const items = S.objs.filter((o) => !o.dead && o.z < SPAWN_Z + 2).map((o) => ({ z: o.z, f: () => drawObj(o) }));
      const [px, py, ps] = P(S.x, 0, PZ);
      items.push({ z: PZ, f: () => drawMiyu(px, py, U * ps * 1.0, S.y, S.slide > 0, S.run, S.inv > 0) });
      if (S.lois) { const L = S.lois; items.push({ z: L.z, f: () => { const [lx, ly, ls] = P(0.42, 0, L.z); drawLois(lx, ly, U * ls * 1.12, S.run); } }); }
      items.sort((a, b) => b.z - a.z).forEach((i) => i.f());
      // effets
      for (const f of S.fx) {
        const k = f.t / f.life;
        if (f.type === "plus") { const [fx, fy] = P(f.x, f.y + k * 0.8, PZ); g.globalAlpha = 1 - k; g.fillStyle = "#E2557F"; g.font = "700 18px Karla, sans-serif"; g.textAlign = "center"; g.fillText("+1", fx, fy); g.globalAlpha = 1; }
        if (f.type === "love") { const [fx, fy] = P(f.x + f.vx * f.t * 0.6, f.y + f.vy * f.t * 0.7, PZ + 1.5); g.globalAlpha = 1 - k; heart(fx, fy, 22 * (1 - k * 0.3), "#E2557F"); g.globalAlpha = 1; }
      }
      g.restore();
      if (S.flash) { g.fillStyle = `rgba(226,85,127,${0.28 * S.flash})`; g.fillRect(0, 0, W, H); }
      drawHUD();
    }

    /* ---------- écrans ---------- */
    function ovShow(...kids) { overlay.replaceChildren(h("div", { class: "runner-card" }, ...kids)); overlay.hidden = false; }
    function ovHide() { overlay.hidden = true; overlay.replaceChildren(); }
    const ctrl = (icon, txt) => h("li", null, CAL.icon(icon), h("span", null, txt));
    function showIntro() {
      ovShow(
        h("p", { class: "runner-kicker" }, "Mini-jeu"),
        h("h3", null, CAL.tpl(cfg.title || "Cours, {nom} !")),
        h("p", null, CAL.tpl(cfg.text || "Traverse les 10 zones de l'aéroport, évite les obstacles et ramasse un maximum de cœurs. Quelqu'un t'attend à l'arrivée.")),
        h("ul", { class: "runner-ctrl" },
          ctrl("arrow-left-right", "Glisse à gauche ou à droite pour changer de couloir"),
          ctrl("arrow-right", "Glisse vers le haut pour sauter, vers le bas pour te baisser"),
          ctrl("heart", "3 vies par zone : tout perdre, c'est recommencer la zone")),
        G.best ? h("p", { class: "runner-best" }, `Ton record : ${G.best} cœurs`) : null,
        h("button", { class: "btn btn-primary btn-big", onclick: play }, CAL.label(G.plays ? "Rejouer" : "C'est parti", "play")));
    }
    function play() {
      ovHide(); resize(); newRun(); G.plays++; ctx.save(st); start();
      if (cfg.devZone != null) { S.t = cfg.devZone * ZONE_TIME; S.zone = cfg.devZone; }
    }
    function showDead() {
      const zone = S.zone, keep = S.zoneStartScore;
      setTimeout(() => ovShow(
        h("p", { class: "runner-kicker" }, `Zone ${zone + 1}/10 · ${ZONES[zone].name}`),
        h("h3", null, "Aïe, plus de vies"),
        h("p", null, "Pas de panique : tu reprends au début de cette zone, avec tes cœurs d'avant."),
        h("div", { class: "stack" },
          h("button", { class: "btn btn-primary btn-big", onclick: () => { ovHide(); newRun(zone, keep); } }, CAL.label("Reprendre la zone", "refresh-cw")),
          h("button", { class: "linkish", onclick: () => { ovHide(); newRun(0, 0); G.plays++; ctx.save(st); } }, "Recommencer depuis le début"))), 450);
    }
    function finish() {
      if (S.phase === "end") return;
      S.phase = "end";
      const score = S.score, record = score > G.best;
      G.last = score; G.finishes++; if (record) G.best = score; ctx.save(st);
      if (!CAL.dev && (G.finishes === 1 || record)) CAL.notify(`${C().herName} a terminé la course : ${score} cœurs${G.finishes > 1 ? " (nouveau record)" : ""}.`, { silent: true, kind: "game" });
      CAL.confetti({ count: 160, hearts: 0.8 });
      ovShow(
        h("p", { class: "runner-kicker" }, "Arrivée"),
        h("div", { class: "runner-score" }, CAL.icon("heart", "ico-fill"), h("strong", null, String(score)), h("span", null, "cœurs")),
        h("p", { class: "runner-best" }, record && G.finishes > 1 ? "Nouveau record !" : `Record : ${G.best} cœurs`),
        h("button", { class: "btn btn-primary btn-big", onclick: play }, CAL.label("Rejouer", "refresh-cw")));
    }
    const C = () => CAL.config;
    if (CAL.dev) CAL._runner = { get S() { return S; }, act };

    // aperçu figé derrière l'écran d'accueil
    requestAnimationFrame(() => { resize(); newRun(); S.phase = "count"; S.count = 0; draw(); showIntro(); });
    const onResize = () => { if (!wrap.isConnected) return window.removeEventListener("resize", onResize); resize(); if (S) draw(); };
    window.addEventListener("resize", onResize);
    return wrap;
  };
})();