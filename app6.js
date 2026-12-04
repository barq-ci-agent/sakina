"use strict";
/* ===== وضع الإلزام: لا خروج قبل صفحة مصحف أو دور تسبيح ===== */
(() => {
  const SK = "ilzam.session", TARGET = 33, MIN_SEC = 10;
  const seen = () => { try { return sessionStorage.getItem(SK) === "1"; } catch (e) { return false; } };
  const markSeen = () => { try { sessionStorage.setItem(SK, "1"); } catch (e) {} };

  let locked = false, root = null, finished = false;
  let mode = "page", pageN = 1, count = 0, sawEnd = false, elapsed = 0, tick = null;

  const onOauth = /^#(access_token|error)=/.test(location.hash) || /error_description=/.test(location.hash);

  function nudge(msg) { try { toast(msg || "لازم تخلّص الأول"); } catch (e) {} }

  /* --- قفل الرجوع والخروج --- */
  const onPop = () => {
    if (!locked) return;
    try { history.pushState({ ilzam: 1 }, "", location.href); } catch (e) {}
    nudge("الوضع مقفول لحد ما تخلّص");
  };
  const onBeforeUnload = e => { if (!locked) return; e.preventDefault(); e.returnValue = ""; return ""; };
  const onKey = e => { if (locked && e.key === "Escape") { e.preventDefault(); nudge(); } };

  function lock() {
    if (locked) return;
    locked = true;
    try { history.pushState({ ilzam: 1 }, "", location.href); } catch (e) {}
    addEventListener("popstate", onPop);
    addEventListener("beforeunload", onBeforeUnload);
    addEventListener("keydown", onKey, true);
    document.documentElement.classList.add("ilz-on");
    try { window.Android && Android.ilzamStart && Android.ilzamStart(); } catch (e) {}
  }
  function unlock() {
    locked = false;
    removeEventListener("popstate", onPop);
    removeEventListener("beforeunload", onBeforeUnload);
    removeEventListener("keydown", onKey, true);
    document.documentElement.classList.remove("ilz-on");
    try { window.Android && Android.ilzamEnd && Android.ilzamEnd(); } catch (e) {}
    if (root) { const r = root; r.classList.add("out"); root = null; setTimeout(() => r.remove(), 400); }
  }

  /* --- الهيكل --- */
  const ORN = `<svg viewBox="0 0 120 14" aria-hidden="true"><path d="M2 7h34M84 7h34" stroke="currentColor" stroke-width="1"/><path d="M60 1l5 6-5 6-5-6z" stroke="currentColor" stroke-width="1" fill="none"/><circle cx="47" cy="7" r="1.6" fill="currentColor"/><circle cx="73" cy="7" r="1.6" fill="currentColor"/></svg>`;

  function build() {
    const d = document.createElement("div");
    d.className = "ilz";
    d.id = "ilz";
    d.setAttribute("role", "dialog");
    d.setAttribute("aria-modal", "true");
    d.setAttribute("aria-label", "وضع الإلزام");
    d.innerHTML = `<div class="ilz-in">
      <div class="ilz-top">
        <span class="ilz-k">وضع الإلزام</span>
        <div class="ilz-orn">${ORN}</div>
        <h2>قبل ما تخرج</h2>
        <p class="ilz-sub">اختم صفحة من المصحف أو كمّل دور تسبيح. الباب مقفول لحد ما تخلّص.</p>
      </div>
      <div class="ilz-seg" role="tablist">
        <button type="button" data-m="page" class="on" role="tab" aria-selected="true">صفحة مصحف</button>
        <button type="button" data-m="tsb" role="tab" aria-selected="false">دور تسبيح</button>
      </div>
      <div class="ilz-body" id="ilzBody"></div>
      <div class="ilz-foot"><span id="ilzNote">زر الرجوع مقفول في الوضع ده</span><span id="ilzHint">صفحة واحدة أو 33 تسبيحة</span></div>
    </div>`;
    document.body.appendChild(d);
    root = d;
    d.querySelectorAll(".ilz-seg button").forEach(b => b.onclick = () => {
      if (finished) return;
      mode = b.dataset.m;
      d.querySelectorAll(".ilz-seg button").forEach(x => {
        const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", on ? "true" : "false");
      });
      mode === "page" ? renderPage() : renderTsb();
    });
  }

  /* --- صفحة المصحف --- */
  async function renderPage() {
    const body = $("#ilzBody"); if (!body) return;
    body.innerHTML = `<div class="ilz-load">…</div>`;
    let d;
    try { d = await getPage(pageN); } catch (e) { d = null; }
    if (!body.isConnected) return;
    if (!d) { body.innerHTML = `<div class="ilz-load">تعذر تحميل الصفحة. جرّب دور التسبيح.</div>`; return; }
    const short = pageN <= 2;
    const first = d.l[0][1][0];
    const starts = new Set(d.st), done = new Set(); const rows = []; const bannerRows = new Set();
    for (const [ln, ws] of d.l) {
      const f = ws[0];
      if (f[2] === 1 && starts.has(f[1]) && !done.has(f[1])) {
        done.add(f[1]);
        const hasB = f[1] !== 1 && f[1] !== 9;
        const hr = Math.max(1, ln - 1 - (hasB ? 1 : 0));
        rows.push(`<div class="sbanner" style="grid-row:${hr}">سورة ${sName(f[1]).ar}</div>`); bannerRows.add(hr);
        if (hasB) rows.push(`<div class="bism" style="grid-row:${ln - 1}">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>`);
      }
    }
    for (const [ln, ws] of d.l) {
      const l = ws[ws.length - 1];
      const cand = !short && (bannerRows.has(ln + 1) || (l[3] && l[2] === sName(l[1]).v));
      rows.push(`<div class="ln ${short ? "c" : ""}${cand ? " cand" : ""}" style="grid-row:${ln}">${lineHTML(ws)}</div>`);
    }
    const names = [...new Set(d.l.flatMap(l => l[1].map(w => w[1])))].map(s => sName(s).ar).join(" · ");
    body.innerHTML = `<div class="ilz-scroll" id="ilzScroll">
        <div class="mushaf-wrap"><div class="pagebox">
          <div class="pagehead"><span>${names}</span><span>صفحة ${AR(pageN)}</span></div>
          <div class="page"><div class="lines ${short ? "short" : ""}">${rows.join("")}</div><div class="pnum">${AR(pageN)}</div></div>
        </div></div>
        <div class="ilz-end" id="ilzEnd">آخر الصفحة</div>
      </div>
      <div class="ilz-meter"><i id="ilzBar"></i></div>`;
    const sc = $("#ilzScroll"), bar = $("#ilzBar");
    const upd = () => {
      const max = sc.scrollHeight - sc.clientHeight;
      const p = max <= 4 ? 1 : clamp(sc.scrollTop / max, 0, 1);
      if (bar) bar.style.width = Math.round(p * 100) + "%";
      if (p > 0.985) { sawEnd = true; $("#ilzEnd") && $("#ilzEnd").classList.add("on"); check(); }
    };
    sc.addEventListener("scroll", upd, { passive: true });
    setTimeout(upd, 120);
    startClock();
  }

  /* --- دور التسبيح --- */
  function renderTsb() {
    const body = $("#ilzBody"); if (!body) return;
    body.innerHTML = `<div class="ilz-tsb">
      <div class="ilz-dhikr">سبحان الله وبحمده</div>
      <button type="button" class="ilz-count" id="ilzCount" aria-label="عدّ التسبيحة">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="92" fill="none" stroke="var(--line)" stroke-width="1.5"/>
          <circle id="ilzRing" cx="100" cy="100" r="92" fill="none" stroke="var(--gold2)" stroke-width="2.5" stroke-linecap="butt" stroke-dasharray="${(2 * Math.PI * 92).toFixed(1)}" stroke-dashoffset="${(2 * Math.PI * 92).toFixed(1)}"/>
          <circle cx="100" cy="100" r="80" fill="none" stroke="var(--line)" stroke-width="1"/>
        </svg>
        <span class="n" id="ilzN">0</span>
        <span class="t">من ${TARGET}</span>
      </button>
      <div class="ilz-tip">اضغط الدايرة مع كل تسبيحة</div>
    </div>`;
    const btn = $("#ilzCount"), ring = $("#ilzRing"), n = $("#ilzN");
    const C = 2 * Math.PI * 92;
    const paint = () => { if (n) n.textContent = AR(count); if (ring) ring.setAttribute("stroke-dashoffset", String(C * (1 - count / TARGET))); };
    paint();
    btn.onclick = () => {
      if (finished) return;
      count = Math.min(TARGET, count + 1);
      paint();
      try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
      if (count >= TARGET) finish("tsb");
    };
    startClock(true);
  }

  /* --- الاحتساب --- */
  function startClock(skip) {
    clearInterval(tick); elapsed = 0;
    if (skip) return;
    tick = setInterval(() => { elapsed++; check(); }, 1000);
  }
  function check() {
    if (finished) return;
    if (mode === "page" && sawEnd && elapsed >= MIN_SEC) finish("page");
  }

  function finish(kind) {
    if (finished) return;
    finished = true; clearInterval(tick); markSeen();
    const body = $("#ilzBody");
    if (body) body.innerHTML = `<div class="ilz-done">
      <div class="ilz-check"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 17l7 7 13-15" fill="none" stroke="currentColor" stroke-width="2"/></svg></div>
      <h3>تم</h3>
      <p>${kind === "page" ? "ختمت صفحة من المصحف." : "كمّلت دور تسبيح كامل."}</p>
      <p class="muted">تقبّل الله.</p>
    </div>`;
    const note = $("#ilzNote"); if (note) note.textContent = "الباب اتفتح";
    const hint = $("#ilzHint"); if (hint) hint.textContent = "";
    setTimeout(unlock, 1150);
  }

  function start() {
    if (seen() || onOauth) return;
    const last = store.get("last", null);
    pageN = clamp((last && last.p) || 1, 1, 604);
    lock(); build(); renderPage();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
