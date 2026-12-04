/* =====================================================================
   CALENDRIER DE L'APRÈS — SONS DOUX
   Synthétisés à la volée (aucun fichier audio). Coupables avec le bouton
   haut-parleur. CAL.sound("chime" | "pop" | "paper" | "sparkle" | "tick" | "locked" | "tada")
   ===================================================================== */
(function () {
  const CAL = window.CAL;
  let ctx = null, master = null;
  const VOLUME = 0.22;
  CAL.soundOn = () => CAL.store.get("sound", true);
  CAL.toggleSound = () => { CAL.store.set("sound", !CAL.soundOn()); return CAL.soundOn(); };

  function ac() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ctx = new A(); master = ctx.createGain(); master.gain.value = VOLUME; master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type = "sine", vol = 1, glideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, start);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, start + dur * 0.8);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(master); o.start(start); o.stop(start + dur + 0.05);
  }
  function noise(start, dur, freq = 3000, q = 0.8, vol = 0.5) {
    const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master); src.start(start);
  }
  const last = {};
  const SOUNDS = {
    chime: (t) => { tone(1046.5, t, 0.9, "sine", 0.6); tone(1318.5, t + 0.09, 1.1, "sine", 0.45); tone(2093, t + 0.09, 0.5, "sine", 0.08); },
    pop: (t) => { tone(420, t, 0.16, "sine", 0.8, 900); noise(t, 0.05, 1800, 1.2, 0.25); },
    paper: (t) => noise(t, 0.07, 2600 + Math.random() * 1500, 0.7, 0.35),
    sparkle: (t) => { [1568, 2093, 2637].forEach((f, i) => tone(f, t + i * 0.05, 0.35, "sine", 0.18)); },
    tick: (t) => tone(1800, t, 0.04, "triangle", 0.25),
    locked: (t) => { tone(330, t, 0.12, "triangle", 0.35); tone(262, t + 0.09, 0.18, "triangle", 0.3); },
    tada: (t) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.08, 0.6, "sine", 0.4)); },
  };
  const MIN_GAP = { paper: 90, tick: 40, sparkle: 250 };
  CAL.sound = function (name) {
    if (!CAL.soundOn() || !SOUNDS[name]) return;
    const now = performance.now();
    if (MIN_GAP[name] && last[name] && now - last[name] < MIN_GAP[name]) return;
    last[name] = now;
    try { const c = ac(); if (c) SOUNDS[name](c.currentTime + 0.01); } catch (e) {}
  };
})();
