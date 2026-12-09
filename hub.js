// "ألعاب اليوم": strip linking the three daily games, with a tick on those finished today.
// Shared by أربعات (/), تلميح (/talmih/) and رتّب (/rattib/). Each game stores "<key>:p<day>" with {done:true}.
// Also: "جديد" badge on a game never opened, a combined streak (days with at least one game finished)
// and a combined share text for today's results.
(function(){
  "use strict";
  const LAUNCH = [2026, 11, 6];               // same day #1 as every game
  const SITE = "https://shadoali.github.io/arbaat/";
  const GAMES = [
    {k:"arbaat", name:"أربعات", path:""},
    {k:"talmih", name:"تلميح", path:"talmih/", fresh:true},     // "جديد" until first opened
    {k:"rattib", name:"رتّب",  path:"rattib/", fresh:true}
  ];
  const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const me = document.currentScript;
  const ROOT = new URL(".", me ? me.src : location.href).href;   // folder that holds hub.js
  const dayNumber = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const today = () => dayNumber(new Date()) - Math.floor(Date.UTC(...LAUNCH) / 86400000);
  const live = {};                                                // results this visit (storage may be blocked)
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function read(k, day){
    if (day === today() && live[k]) return live[k];
    try { const v = JSON.parse(localStorage.getItem(k + ":p" + day)); return v && v.done ? v : null; } catch { return null; }
  }
  const done = k => !!read(k, today());
  const isNew = g => g.fresh && !seen(g.k);
  function seen(k){ try { return !!localStorage.getItem("hub:seen:" + k); } catch { return true; } }
  function markSeen(k){ try { localStorage.setItem("hub:seen:" + k, "1"); } catch {} }

  // Days in a row (ending today, or yesterday if nothing is finished yet today) with at least one game finished.
  function streak(){
    let d = today(), n = 0;
    const any = day => GAMES.some(g => read(g.k, day));
    if (!any(d)) d--;
    while (d >= 0 && any(d)){ n++; d--; }
    return n;
  }

  // One short result per game: أربعات ✓ / ✗, تلميح ٢/٥ / ✗/٥, رتّب ٥/٥ (🟨 if hints were used).
  function result(k, st){
    if (!st) return "—";
    if (k === "arbaat") return st.won ? "✓" : "✗";
    if (k === "talmih") return st.won ? AR(st.score) + "/٥" : "✗/٥";
    if (k === "rattib"){ const h = Array.isArray(st.hints) ? st.hints.reduce((a, b) => a + b, 0) : 0; return "٥/٥" + (h ? " 🟨" : ""); }
    return "✓";
  }
  // Solve time as m:ss (kept left-to-right inside Arabic text).
  function time(st){ if (!st || !st.ms || (st.won === false)) return ""; const s = Math.round(st.ms / 1000); return s >= 3600 ? "" : " \u2066" + AR(Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")) + "\u2069"; }
  function shareText(){
    const d = today();
    return "ألعاب اليوم #" + AR(d + 1) + "\n" + GAMES.map(g => g.name + " " + result(g.k, read(g.k, d)) + time(read(g.k, d))).join(" · ") + "\n" + SITE;
  }
  async function shareAll(){
    const text = shareText();
    if (navigator.share){ try { await navigator.share({text}); return; } catch(e){ if (e.name === "AbortError") return; } }
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {}
    const t = document.getElementById("toast");
    if (t){ t.textContent = ok ? "نُسخت نتائج اليوم" : "تعذّر النسخ"; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 1700); }
  }

  const css = document.createElement("style");
  css.textContent =
    ".hub{display:flex;align-items:center;gap:6px;margin:10px 0 0;font-size:.85rem;overflow-x:auto;scrollbar-width:none}" +
    ".hub.ovf{-webkit-mask-image:linear-gradient(to right,transparent,#000 28px);mask-image:linear-gradient(to right,transparent,#000 28px);padding-inline-end:20px}" +
    ".hub::-webkit-scrollbar{display:none}" +
    ".hub>span{color:var(--muted);white-space:nowrap}" +
    ".hub a{position:relative;display:inline-flex;align-items:center;gap:4px;min-height:36px;padding:4px 12px;border:1px solid var(--line);border-radius:999px;" +
    "color:var(--ink);text-decoration:none;white-space:nowrap;font-weight:700;flex:none}" +
    ".hub a[aria-current]{background:var(--ink);color:var(--bg);border-color:var(--ink)}" +
    ".hub b{color:#3f8f3a;font-weight:800}.hub a[aria-current] b{color:inherit}" +
    ".hub .new{font-size:.68rem;font-weight:800;background:#e2564b;color:#fff;border-radius:999px;padding:1px 6px;line-height:1.4}" +
    ".hub .fire{color:var(--ink);font-weight:800;white-space:nowrap;flex:none}" +
    "@media (max-width:360px){.hub>span.lbl{display:none}}" +
    ".also{margin-top:12px;display:flex;flex-direction:column;align-items:center;gap:8px}.also a{font-weight:700}";
  document.head.appendChild(css);

  let current = null;
  function strip(cur){
    current = cur || current;
    if (current) markSeen(current);
    const nav = document.getElementById("hub");
    if (!nav) return;
    nav.className = "hub"; nav.setAttribute("aria-label", "ألعاب اليوم");
    const label = document.createElement("span"); label.className = "lbl"; label.textContent = "ألعاب اليوم:";
    nav.replaceChildren(label);
    for (const g of GAMES){
      const a = document.createElement("a"), ok = done(g.k), fresh = !ok && isNew(g);
      a.href = ROOT + g.path; a.textContent = g.name;
      if (ok){ const b = document.createElement("b"); b.textContent = "✓"; b.setAttribute("aria-hidden", "true"); a.appendChild(b); }
      if (fresh){ const n = document.createElement("span"); n.className = "new"; n.textContent = "جديد"; n.setAttribute("aria-hidden", "true"); a.appendChild(n); }
      a.setAttribute("aria-label", g.name + (ok ? "، أنهيتها اليوم" : fresh ? "، لعبة جديدة" : ""));
      if (g.k === current) a.setAttribute("aria-current", "page");
      nav.appendChild(a);
    }
    const s = streak();
    if (s >= 2){
      const f = document.createElement("span"); f.className = "fire"; f.textContent = "🔥 " + AR(s);
      f.title = "أيام متتالية لعبت فيها"; f.setAttribute("aria-label", AR(s) + " أيام متتالية لعبت فيها"); f.setAttribute("role", "img");
      nav.appendChild(f);
    }
    const on = nav.querySelector("[aria-current]");
    nav.classList.toggle("ovf", nav.scrollWidth > nav.clientWidth + 1);
    if (on && nav.scrollWidth > nav.clientWidth) try { on.scrollIntoView({block:"nearest", inline:"nearest", behavior: reduceMotion ? "auto" : "smooth"}); } catch {}
  }

  // "العب أيضًا" link to the next game not finished today (in hub order, after this one),
  // plus "شارك ألعاب اليوم" once two or more games are finished today.
  function also(el, cur){
    if (!el) return;
    el.replaceChildren();
    const i = GAMES.findIndex(g => g.k === cur);
    let link = null;
    for (let s = 1; s < GAMES.length && !link; s++){
      const g = GAMES[(i + s) % GAMES.length];
      if (done(g.k)) continue;
      link = document.createElement("a");
      link.className = "btn"; link.href = ROOT + g.path;
      link.append("العب أيضًا: " + g.name);
      if (isNew(g)){ const n = document.createElement("span"); n.className = "new"; n.textContent = "جديد"; n.style.cssText = "font-size:.7rem;background:#e2564b;color:#fff;border-radius:999px;padding:1px 6px"; link.appendChild(n); }
    }
    if (link) el.appendChild(link);
    else { const p = document.createElement("p"); p.className = "sub"; p.textContent = "أنهيت ألعاب اليوم كلها"; el.appendChild(p); }
    if (GAMES.filter(g => done(g.k)).length >= 2){
      const b = document.createElement("button"); b.type = "button"; b.className = "link"; b.textContent = "شارك نتائج ألعاب اليوم";
      b.onclick = shareAll; el.appendChild(b);
    }
  }

  window.HUB = {
    strip, also, shareText, streak,
    // Call when a game finishes today's puzzle (keeps the tick even if storage is blocked).
    finished(k, st){ live[k] = Object.assign({done:true}, st || {}); strip(k); }
  };
})();
