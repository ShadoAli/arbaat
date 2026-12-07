// "ألعاب اليوم": strip linking the three daily games, with a tick on those finished today.
// Shared by أربعات (/), تلميح (/talmih/) and رتّب (/rattib/). Each game stores "<key>:p<day>" with {done:true}.
(function(){
  "use strict";
  const LAUNCH = [2026, 11, 6];               // same day #1 as every game
  const GAMES = [
    {k:"arbaat", name:"أربعات", path:""},
    {k:"talmih", name:"تلميح", path:"talmih/"},
    {k:"rattib", name:"رتّب",  path:"rattib/"}
  ];
  const me = document.currentScript;
  const ROOT = new URL(".", me ? me.src : location.href).href;   // folder that holds hub.js
  const dayNumber = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const today = () => dayNumber(new Date()) - Math.floor(Date.UTC(...LAUNCH) / 86400000);
  const live = {};                                                // results this visit (storage may be blocked)

  function done(k){
    if (live[k]) return true;
    try { const v = JSON.parse(localStorage.getItem(k + ":p" + today())); return !!(v && v.done); } catch { return false; }
  }

  const css = document.createElement("style");
  css.textContent =
    ".hub{display:flex;align-items:center;gap:6px;margin:10px 0 0;font-size:.85rem;overflow-x:auto;scrollbar-width:none}" +
    ".hub::-webkit-scrollbar{display:none}" +
    ".hub>span{color:var(--muted);white-space:nowrap}" +
    ".hub a{display:inline-flex;align-items:center;gap:4px;min-height:34px;padding:4px 12px;border:1px solid var(--line);border-radius:999px;" +
    "color:var(--ink);text-decoration:none;white-space:nowrap;font-weight:700}" +
    ".hub a[aria-current]{background:var(--ink);color:var(--bg);border-color:var(--ink)}" +
    ".hub b{color:#3f8f3a;font-weight:800}.hub a[aria-current] b{color:inherit}" +
    ".also{margin-top:12px}.also a{font-weight:700}";
  document.head.appendChild(css);

  function strip(current){
    const nav = document.getElementById("hub");
    if (!nav) return;
    nav.className = "hub"; nav.setAttribute("aria-label", "ألعاب اليوم");
    const label = document.createElement("span"); label.textContent = "ألعاب اليوم:";
    nav.replaceChildren(label);
    for (const g of GAMES){
      const a = document.createElement("a"), ok = done(g.k);
      a.href = ROOT + g.path; a.textContent = g.name;
      if (ok){ const b = document.createElement("b"); b.textContent = "✓"; b.setAttribute("aria-hidden", "true"); a.appendChild(b); }
      a.setAttribute("aria-label", g.name + (ok ? "، أنهيتها اليوم" : ""));
      if (g.k === current) a.setAttribute("aria-current", "page");
      nav.appendChild(a);
    }
  }

  // "العب أيضًا" link to the next game not finished today (in hub order, after this one).
  function also(el, current){
    if (!el) return;
    el.replaceChildren();
    const i = GAMES.findIndex(g => g.k === current);
    for (let s = 1; s < GAMES.length; s++){
      const g = GAMES[(i + s) % GAMES.length];
      if (done(g.k)) continue;
      const a = document.createElement("a");
      a.className = "btn"; a.href = ROOT + g.path; a.textContent = "العب أيضًا: " + g.name;
      el.appendChild(a); return;
    }
    const p = document.createElement("p"); p.className = "sub"; p.textContent = "أنهيت ألعاب اليوم كلها";
    el.appendChild(p);
  }

  window.HUB = {
    strip, also,
    // Call when a game finishes today's puzzle (keeps the tick even if storage is blocked).
    finished(k){ live[k] = true; strip(k); }
  };
})();
