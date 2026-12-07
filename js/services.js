/* =====================================================================
   CALENDRIER DE L'APRÈS — SERVICES
   Heure du serveur, sauvegarde en ligne, notifications push,
   installation sur l'écran d'accueil, rappels d'agenda.
   Tout se dégrade en douceur : sans serveur, le site marche en local.
   ===================================================================== */
(function () {
  const CAL = window.CAL, C = CAL.config, h = CAL.h;
  const onWeb = /^https?:$/.test(location.protocol);
  CAL.apiOK = false;
  // badge « teaser » (avant le mot de passe) : box du jour, notifications, rappels — rien d'autre
  CAL.PUBLIC_TOKEN = CAL._sha256js("cda-public:teaser");

  /* ---------- Appels au serveur ---------- */
  CAL.api = async function (path, body, method, keepalive) {
    if (!C.api || !onWeb) throw new Error("no-api");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    try {
      const r = await fetch("/api" + path, {
        method: method || (body ? "POST" : "GET"),
        headers: { "Content-Type": "application/json", "x-cal-token": CAL.store.get("token", "") || CAL.PUBLIC_TOKEN },
        body: body ? JSON.stringify(body) : undefined,
        signal: keepalive ? undefined : ctrl.signal, cache: "no-store", keepalive: !!keepalive,
      });
      if (!r.ok) throw new Error("http-" + r.status);
      return await r.json();
    } finally { clearTimeout(timer); }
  };

  /* ---------- Heure fiable (anti-triche) ---------- */
  async function syncClock() {
    try {
      const t0 = Date.now();
      const r = await CAL.api("/time");
      const t1 = Date.now();
      if (typeof r.now !== "number") return;
      CAL.clockOffset = Math.round(r.now - (t0 + t1) / 2);
      CAL.store.set("clockOffset", CAL.clockOffset);
      CAL.apiOK = true;
    } catch (e) { /* hors ligne : on garde le dernier décalage connu */ }
  }

  /* ---------- Sauvegarde en ligne ---------- */
  CAL.sync = (function () {
    const pending = new Set();
    let timer = null, busy = false;
    const canSync = () => CAL.apiOK;
    async function flush() {
      if (!canSync() || busy || !pending.size) return;
      busy = true;
      const keys = [...pending]; pending.clear();
      const meta = CAL.store.meta(), items = {};
      keys.forEach((k) => (items[k] = { v: CAL.store.get(k, null), t: meta[k] || Date.now() }));
      try { await CAL.api("/state", { items }); }
      catch (e) { keys.forEach((k) => pending.add(k)); }
      busy = false;
    }
    async function pull() {
      if (!canSync()) return false;
      try {
        const { items = {} } = await CAL.api("/state");
        const meta = CAL.store.meta();
        for (const [k, it] of Object.entries(items)) {
          if (CAL.LOCAL_KEYS.test(k)) continue;
          if (it.locked) { if (!(k in meta)) CAL.store.applyRemote(k, it.v, 0); continue; }
          if (!(k in meta) || it.t > meta[k]) CAL.store.applyRemote(k, it.v, it.t);
        }
        // ce qui est plus récent ici repart vers le serveur
        const after = CAL.store.meta();
        CAL.store.keys().concat(Object.keys(after)).forEach((k) => {
          const remote = items[k];
          if (remote && remote.locked) return;
          if (!remote || (after[k] || 0) > remote.t) pending.add(k);
        });
        flush();
        return true;
      } catch (e) { return false; }
    }
    addEventListener("online", () => { syncClock().then(pull); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
    return {
      queue(k) { pending.add(k); clearTimeout(timer); timer = setTimeout(flush, 700); },
      pull, flush,
      reset() { if (canSync() && CAL.dev) CAL.api("/state", { reset: true }).catch(() => {}); },
    };
  })();

  /* ---------- Appareil ---------- */
  const ua = navigator.userAgent;
  CAL.device = {
    ios: /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
    android: /Android/.test(ua),
    standalone: () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true,
  };
  CAL.device.mobile = CAL.device.ios || CAL.device.android;

  // Android : bouton « Installer » natif
  let installEvent = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvent = e; });
  CAL.canPromptInstall = () => !!installEvent;
  CAL.promptInstall = async () => { if (!installEvent) return false; installEvent.prompt(); const r = await installEvent.userChoice; installEvent = null; return r.outcome === "accepted"; };

  /* ---------- Notifications push ---------- */
  CAL.push = {
    supported: () => onWeb && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && !!C.vapidPublicKey,
    permission: () => ("Notification" in window ? Notification.permission : "unsupported"),
    async enable() {
      if (!CAL.push.supported()) return { ok: false, reason: "unsupported" };
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return { ok: false, reason: perm };
      const reg = await navigator.serviceWorker.ready;
      const key = Uint8Array.from(atob(C.vapidPublicKey.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((C.vapidPublicKey.length + 3) % 4)), (c) => c.charCodeAt(0));
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
      const r = await CAL.api("/subscribe", { subscription: sub.toJSON() });
      return { ok: !!(r && r.ok), role: r && r.role };
    },
  };

  /* ---------- Rappels dans l'agenda (.ics) ---------- */
  CAL.downloadReminders = function () {
    const pad = (n) => String(n).padStart(2, "0");
    const stampNow = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const ev = window.CAL_CASES.map((c) => {
      const d = CAL.parseDate(c.date), ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
      return ["BEGIN:VEVENT", `UID:cda-${ymd}@calendrier-apres`, `DTSTAMP:${stampNow}`, `DTSTART:${ymd}T130000`, `DTEND:${ymd}T131000`,
        `SUMMARY:Calendrier de l'Après : jour ${c.day}`, "DESCRIPTION:Ta case du jour est prête.",
        "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:Ta case du jour est prête", "END:VALARM", "END:VEVENT"].join("\r\n");
    });
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Calendrier de l'Apres//FR", "CALSCALE:GREGORIAN", ...ev, "END:VCALENDAR"].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = h("a", { href: url, download: "calendrier-de-l-apres.ics" });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  /* ---------- Fenêtre d'installation / rappels ---------- */
  CAL.showInstallHelp = function (opts = {}) {
    const d = CAL.device;
    const close = () => { CAL.store.set("installSeen", true); ov.remove(); };
    const step = (icon, html) => h("li", null, h("span", { class: "step-ico" }, CAL.icon(icon)), h("span", { html }));
    let body;
    if (d.standalone()) {
      body = [
        h("h2", { class: "modal-title" }, "Parfait, c'est installé"),
        h("p", null, "Un dernier détail : je peux te faire signe chaque jour " + (C.reminderLabel || "") + " quand ta case est prête."),
        remindersBlock(close),
      ];
    } else if (d.ios) {
      body = [
        h("h2", { class: "modal-title" }, "Pour être prête le 21"),
        h("p", null, "Ajoute cette page à ton écran d'accueil : tu la retrouveras en un geste, et rien ne se perdra."),
        h("ol", { class: "steps" },
          step("compass", "Si tu es dans WhatsApp ou Instagram, ouvre d'abord ce lien <b>dans Safari</b>."),
          step("share", "Touche le bouton <b>Partager</b> en bas de l'écran."),
          step("square-plus", "Choisis <b>Sur l'écran d'accueil</b>, puis <b>Ajouter</b>."),
          step("heart", "Le 21, ouvre-la toujours <b>depuis l'icône</b>.")),
      ];
    } else if (d.android) {
      body = [
        h("h2", { class: "modal-title" }, "Pour être prête le 21"),
        h("p", null, "Ajoute cette page à ton écran d'accueil : tu la retrouveras en un geste, et rien ne se perdra."),
        CAL.canPromptInstall()
          ? h("div", { class: "actions" }, h("button", { class: "btn btn-primary", onclick: async () => { if (await CAL.promptInstall()) close(); } }, CAL.label("Installer", "download")))
          : h("ol", { class: "steps" },
              step("compass", "Ouvre ce lien dans <b>Chrome</b>."),
              step("ellipsis-vertical", "Touche le menu <b>⋮</b> en haut à droite."),
              step("square-plus", "Choisis <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b>.")),
        h("p", { class: "muted small" }, "Le 21, ouvre-la toujours depuis l'icône."),
      ];
    } else {
      body = [
        h("h2", { class: "modal-title" }, "Ouvre plutôt ce lien sur ton téléphone"),
        h("p", null, "Cette page est faite pour être ajoutée à l'écran d'accueil de ton téléphone. Ouvre ce lien dessus pour l'installer."),
      ];
    }
    const ov = h("div", { class: "modal-overlay", onclick: (e) => { if (e.target === ov) close(); } },
      h("div", { class: "modal", role: "dialog", "aria-modal": "true" },
        h("button", { class: "sheet-close", "aria-label": "Fermer", onclick: close }, CAL.icon("x")),
        h("div", { class: "modal-ico" }, CAL.icon(d.standalone() ? "bell" : "smartphone")),
        body,
        h("div", { class: "actions" }, h("button", { class: "btn btn-ghost", onclick: close }, opts.doneLabel || "C'est noté"))));
    document.body.append(ov);
    requestAnimationFrame(() => ov.classList.add("show"));
  };

  function remindersBlock(done) {
    const box = h("div", { class: "reminders" });
    const render = (state) => {
      box.replaceChildren();
      if (state === "on") { box.append(h("p", { class: "ok-line" }, CAL.icon("bell-ring"), " Rappels activés.")); return; }
      if (CAL.push.supported() && CAL.push.permission() !== "denied") {
        box.append(h("button", { class: "btn btn-primary", onclick: async (e) => {
          e.currentTarget.disabled = true;
          try { const r = await CAL.push.enable(); CAL.store.set("pushAsked", true); render(r.ok ? "on" : "off"); }
          catch (err) { render("off"); }
        } }, CAL.label("Activer les rappels", "bell")));
      }
      box.append(h("button", { class: "linkish", onclick: () => { CAL.downloadReminders(); CAL.store.set("pushAsked", true); } }, "Ou ajoute 36 rappels à ton agenda"));
      if (state === "off") box.prepend(h("p", { class: "muted small" }, "Les notifications n'ont pas pu être activées. L'agenda fera l'affaire."));
    };
    render(CAL.push.permission() === "granted" ? "on" : null);
    return box;
  }
  CAL.remindersBlock = remindersBlock;

  /* ---------- Démarrage ---------- */
  CAL.boot = async function () {
    if (onWeb && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
    if (C.api && onWeb) {
      // on attend le serveur au plus 2,5 s, sinon on démarre avec ce qu'on a
      await Promise.race([syncClock().then(() => CAL.sync.pull()), new Promise((r) => setTimeout(r, 2500))]);
    }
    CAL.start();
  };
})();