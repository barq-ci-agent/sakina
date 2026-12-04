"use strict";
/* ===== جسر تطبيق الأندرويد: تسجيل جوجل، الإعلان المكافئ، وقفل الإلزام ===== */
(() => {
  const isApp = () => !!(window.Android && window.Android.version);
  window.__nativeAuth = h => {
    try { location.hash = "#" + h; } catch (e) {}
    if (typeof oauthReturn === "function") oauthReturn();
  };
  if (!isApp()) return;

  /* --- فتح الميزات بعد إعلان (24 ساعة) --- */
  const KEY = "ad.unlock", TTL = 24 * 60 * 60 * 1000;
  const until = () => { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } };
  const unlocked = () => Date.now() < until();
  let cb = null;

  window.AD = { unlocked, until, watch(fn) { cb = fn || null; try { Android.showRewarded(); } catch (e) { fn && fn(false); } } };
  window.__adResult = ok => {
    const f = cb; cb = null;
    if (ok) {
      try { localStorage.setItem(KEY, String(Date.now() + TTL)); } catch (e) {}
      try { toast("اتفتحت الميزات لمدة 24 ساعة"); } catch (e) {}
    } else { try { toast("مفيش إعلان متاح دلوقتي، جرّب بعد شوية"); } catch (e) {} }
    closePrompt();
    f && f(ok);
    if (ok && typeof route === "function") route();
  };

  const LOCKED = ["player", "community", "upload", "library", "playlist", "reciter"];
  function routeOf(href) { return String(href || "").replace(/^#\//, "").split("/")[0]; }

  document.addEventListener("click", e => {
    const a = e.target && e.target.closest ? e.target.closest('a[href^="#/"]') : null;
    if (!a) return;
    if (!LOCKED.includes(routeOf(a.getAttribute("href")))) return;
    if (unlocked()) return;
    e.preventDefault(); e.stopPropagation();
    prompt();
  }, true);

  function prompt() {
    if (document.getElementById("adp")) return;
    const d = document.createElement("div");
    d.id = "adp";
    d.innerHTML = `<div class="adp-bg"></div><div class="adp-card card">
      <div class="adp-k">ميزات إضافية</div>
      <h3>اتفرج على إعلان قصير وافتح الميزات</h3>
      <p>المشغل وتلاوات المجتمع ورفع التلاوات والمكتبة بتتفتح 24 ساعة بعد إعلان واحد. القراءة والأذكار والسبحة مفتوحة دايماً.</p>
      <button class="btn" id="adgo">اتفرج على الإعلان</button>
      <button class="btn ghost" id="adno">مش دلوقتي</button>
    </div>`;
    document.body.appendChild(d);
    const close = () => d.remove();
    d.querySelector(".adp-bg").onclick = close;
    d.querySelector("#adno").onclick = close;
    d.querySelector("#adgo").onclick = () => { d.querySelector("#adgo").disabled = true; d.querySelector("#adgo").textContent = "بيحمّل…"; window.AD.watch(); };
    window.closePrompt = close;
  }
  window.closePrompt = () => { const d = document.getElementById("adp"); if (d) d.remove(); };
})();
