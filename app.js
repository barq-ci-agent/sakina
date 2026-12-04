"use strict";
/* المصحف الشريف: واجهة عربية، بيانات ثابتة من quran.com و alquran.cloud، تلاوات everyayah.com */
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem("q." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("q." + k, JSON.stringify(v)); } catch {} }
};
const AR = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const pad3 = n => String(n).padStart(3, "0");
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const ICON = {
  home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',
  book: '<path d="M4 4h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-1H4zM20 4h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-1h6z"/>',
  play: '<path fill="currentColor" stroke="none" d="M8 5v14l11-7z"/>',
  pause: '<path fill="currentColor" stroke="none" d="M7 5h4v14H7zM13 5h4v14h-4z"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><path d="M4 15h3v5H5a1 1 0 0 1-1-1zM20 15h-3v5h2a1 1 0 0 0 1-1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  text: '<path d="M5 4h14v16H5z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  prev: '<path fill="currentColor" stroke="none" d="M6 5v14l9-7zM17 5h2v14h-2z"/>',
  next: '<path fill="currentColor" stroke="none" d="M18 5v14l-9-7zM5 5h2v14H5z"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>'
};
const svg = (n, extra = "") => `<svg viewBox="0 0 24 24" ${extra}>${ICON[n]}</svg>`;

/* ---------- بيانات ---------- */
let META = null;
const memP = new Map(), memS = new Map();
async function jget(u) { const r = await fetch(u); if (!r.ok) throw new Error("fetch " + u); return r.json(); }
async function getMeta() { return META || (META = await jget("data/meta.json")); }
function getPage(n) { if (!memP.has(n)) memP.set(n, jget(`data/pages/${n}.json`).catch(e => { memP.delete(n); throw e; })); return memP.get(n); }
function getSurah(n) { if (!memS.has(n)) memS.set(n, jget(`data/surah/${n}.json`).catch(e => { memS.delete(n); throw e; })); return memS.get(n); }
const sName = s => META.surahs[s - 1];

async function ayahWords(s, a) {
  const sd = await getSurah(s); const p = sd[a - 1].p;
  const out = []; let done = false;
  for (let pg = p; pg <= Math.min(604, p + 1) && !done; pg++) {
    const d = await getPage(pg);
    for (const [, ws] of d.l) for (const w of ws) if (w[1] === s && w[2] === a) { out.push(w); if (w[3]) done = true; }
  }
  return out;
}
async function ayahHTML(s, a) {
  const ws = await ayahWords(s, a);
  return ws.map(w => w[3] ? `<span class="end">${endMark(w[0])}</span>` : esc(w[0])).join(" ");
}
const endMark = d => "\u06DD" + d;

/* ---------- إعدادات ---------- */
const RECITERS = [
  ["Alafasy_128kbps", "مشاري راشد العفاسي"],
  ["Abdul_Basit_Murattal_192kbps", "عبد الباسط عبد الصمد (مرتل)"],
  ["Husary_128kbps", "محمود خليل الحصري"],
  ["Minshawy_Murattal_128kbps", "محمد صديق المنشاوي (مرتل)"],
  ["Abdurrahmaan_As-Sudais_192kbps", "عبد الرحمن السديس"],
  ["MaherAlMuaiqly128kbps", "ماهر المعيقلي"],
  ["Saood_ash-Shuraym_128kbps", "سعود الشريم"],
  ["Hudhaify_128kbps", "علي الحذيفي"],
  ["Salah_Al_Budair_128kbps", "صلاح البدير"],
  ["Hani_Rifai_192kbps", "هاني الرفاعي"],
  ["Ghamadi_40kbps", "سعد الغامدي"],
  ["Abu_Bakr_Ash-Shaatree_128kbps", "أبو بكر الشاطري"],
  ["Muhammad_Ayyoub_128kbps", "محمد أيوب"]
];
const recName = id => (RECITERS.find(r => r[0] === id) || [0, id])[1];
const audioURL = (rec, s, a) => `https://everyayah.com/data/${rec}/${pad3(s)}${pad3(a)}.mp3`;

function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  const m = $('meta[name=theme-color]'); if (m) m.content = t === "dark" ? "#16241d" : "#1d4d3a";
}
let theme = store.get("theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
applyTheme(theme);
function toggleTheme() { theme = theme === "dark" ? "light" : "dark"; store.set("theme", theme); applyTheme(theme); const b = $("#themeBtn"); if (b) b.innerHTML = svg(theme === "dark" ? "sun" : "moon"); }

let bms = store.get("bm", []);
const isBm = (s, a) => bms.some(b => b.s === s && b.a === a);
function toggleBm(s, a, p) {
  if (isBm(s, a)) bms = bms.filter(b => !(b.s === s && b.a === a));
  else bms.unshift({ s, a, p, ts: Date.now() });
  store.set("bm", bms);
}
function toast(t) { const e = $("#toast"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 2200); }

/* ---------- المشغل ---------- */
const P = {
  cfg: Object.assign({ rec: "Alafasy_128kbps", s: 1, from: 1, to: 7, rep: 1, reprange: 1, gap: "0", rate: 1, bism: true, end: "stop", tr: true }, store.get("player", {})),
  q: [], i: 0, r: 0, loop: 0, playing: false, cur: null, audio: new Audio(), pre: new Audio(), timer: null, subs: []
};
P.audio.preload = "auto";
const emit = () => P.subs.forEach(f => f());
function saveCfg() { store.set("player", P.cfg); }
function buildQueue() {
  const c = P.cfg; P.q = [];
  if (c.bism && c.from === 1 && c.s !== 1 && c.s !== 9) P.q.push({ s: 1, a: 1, b: true, ss: c.s });
  for (let a = c.from; a <= c.to; a++) P.q.push({ s: c.s, a });
  P.i = 0; P.r = 0; P.loop = 0;
}
function curURL(it) { return audioURL(P.cfg.rec, it.s, it.a); }
async function playItem() {
  clearTimeout(P.timer);
  const it = P.q[P.i]; if (!it) return stopAll();
  const sd = await getSurah(it.b ? it.ss : it.s);
  P.cur = { s: it.b ? it.ss : it.s, a: it.b ? 0 : it.a, p: it.b ? sd[0].p : sd[it.a - 1].p, b: !!it.b };
  P.audio.src = curURL(it); P.audio.playbackRate = P.cfg.rate; P.playing = true;
  try { await P.audio.play(); } catch (e) { if (e.name !== "AbortError") { P.playing = false; toast("تعذر تشغيل التلاوة. تحقق من الاتصال بالإنترنت."); } }
  const nx = P.q[P.i + 1]; if (nx) { P.pre.src = curURL(nx); }
  setMedia(); emit();
}
P.audio.addEventListener("ended", () => {
  const c = P.cfg;
  const after = () => {
    if (++P.r < c.rep) return playItem();
    P.r = 0; P.i++;
    if (P.i >= P.q.length) {
      P.loop++;
      if (c.reprange === 0 || P.loop < c.reprange) { P.i = 0; return playItem(); }
      if (c.end === "next" && c.s < 114) { c.s++; c.from = 1; c.to = sName(c.s).v; saveCfg(); buildQueue(); return playItem(); }
      return stopAll(true);
    }
    playItem();
  };
  let ms = c.gap === "same" ? (P.audio.duration || 3) * 1000 / c.rate : Number(c.gap) * 1000;
  if (ms > 0) { P.timer = setTimeout(after, ms); } else after();
});
P.audio.addEventListener("error", () => { if (P.playing) { P.playing = false; toast("تعذر تحميل التلاوة. تحقق من الاتصال."); emit(); } });
P.audio.addEventListener("timeupdate", () => { const f = $("#pf"); if (f && P.audio.duration) f.style.width = (P.audio.currentTime / P.audio.duration * 100) + "%"; });
function stopAll(end) { clearTimeout(P.timer); P.audio.pause(); P.playing = false; if (end) { P.i = 0; P.r = 0; P.loop = 0; } emit(); }
function pauseP() { clearTimeout(P.timer); P.audio.pause(); P.playing = false; emit(); }
function resumeP() { if (!P.q.length) buildQueue(); if (P.audio.src && !P.audio.ended && P.cur && P.audio.currentTime > 0 && P.audio.currentTime < (P.audio.duration || 1e9)) { P.playing = true; P.audio.play(); emit(); } else playItem(); }
function toggleP() { P.playing ? pauseP() : resumeP(); }
function skip(d) { if (!P.q.length) return; P.i = clamp(P.i + d, 0, P.q.length - 1); P.r = 0; playItem(); }
async function startAt(s, a, toEnd = true) {
  await getMeta();
  const c = P.cfg; c.s = s; c.from = a; c.to = toEnd ? sName(s).v : a; if (c.from > c.to) c.to = c.from; saveCfg(); buildQueue(); playItem();
}
function setMedia() {
  if (!("mediaSession" in navigator) || !P.cur) return;
  const sn = sName(P.cur.s);
  navigator.mediaSession.metadata = new MediaMetadata({ title: P.cur.b ? "البسملة" : `${sn.ar} · آية ${P.cur.a}`, artist: recName(P.cfg.rec), album: "سكينة" });
  navigator.mediaSession.setActionHandler("play", resumeP);
  navigator.mediaSession.setActionHandler("pause", pauseP);
  navigator.mediaSession.setActionHandler("nexttrack", () => skip(1));
  navigator.mediaSession.setActionHandler("previoustrack", () => skip(-1));
}

/* ---------- الهيكل ---------- */
const V = { name: "", page: 0 };
function shell() {
  $("#app").innerHTML = `<header id="hd"></header><main id="mn"></main><div id="mini"></div>
  <nav class="tabs">
    <a href="#/" data-t="home">${svg("home")}<span>الرئيسية</span></a>
    <a href="#/mushaf" data-t="mushaf">${svg("book")}<span>المصحف</span></a>
    <a href="#/player" data-t="player">${svg("headphones")}<span>المشغل</span></a>
    <a href="#/search" data-t="search">${svg("search")}<span>البحث</span></a>
    <a href="#/bookmarks" data-t="bm">${svg("bookmark")}<span>العلامات</span></a>
  </nav>`;
}
function setTab(t) { $$("nav.tabs a").forEach(a => a.classList.toggle("on", a.dataset.t === t)); }
function topbar(title, sub, left = "", right = "") {
  $("#hd").innerHTML = `<div class="top">${left}<h1>${title}${sub ? `<div class="sub">${sub}</div>` : ""}</h1>${right}<button class="ib" id="themeBtn" aria-label="الوضع الليلي">${svg(theme === "dark" ? "sun" : "moon")}</button></div>`;
  $("#themeBtn").onclick = toggleTheme;
}
function renderMini() {
  const m = $("#mini"), mn = $("#mn"); if (!m) return;
  if (!P.cur || V.name === "player") { m.innerHTML = ""; mn && mn.classList.remove("has-mini"); return; }
  const sn = sName(P.cur.s);
  mn.classList.add("has-mini");
  m.innerHTML = `<div class="mini"><button class="ib" id="mpp" aria-label="تشغيل أو إيقاف">${svg(P.playing ? "pause" : "play")}</button>
    <div class="t" id="mgo"><b>${sn.ar} · ${P.cur.b ? "البسملة" : "آية " + AR(P.cur.a)}</b><small>${recName(P.cfg.rec)}</small></div>
    <button class="ib" id="mnx" aria-label="التالي">${svg("next")}</button></div>`;
  $("#mpp").onclick = toggleP; $("#mnx").onclick = () => skip(1);
  $("#mgo").onclick = () => { location.hash = "#/player"; };
}
function go(h) { location.hash = h; }

/* ---------- الرئيسية ---------- */
async function viewHome() {
  V.name = "home"; setTab("home"); $("#hd").innerHTML = "";
  await getMeta();
  const last = store.get("last", null);
  const tab = store.get("hometab", "s");
  const lastName = last ? sName(last.s).ar : "";
  $("#mn").innerHTML = `
  <section class="hero">
    <div class="bar"><span class="brand">سكينة</span><button class="ib" id="themeBtn" aria-label="الوضع الليلي">${svg(theme === "dark" ? "sun" : "moon")}</button></div>
    <h2>بسم الله الرحمن الرحيم</h2>
    <p>مصحف المدينة بالرسم العثماني، مع التلاوة والتفسير الميسر والترجمة الإنجليزية.</p>
  </section>
  <a class="cont" href="#/mushaf/${last ? last.p : 1}" style="text-decoration:none;color:inherit">
    <div class="ic">${svg("book")}</div>
    <div><b>${last ? "تابع القراءة" : "ابدأ القراءة"}</b><small>${last ? `سورة ${lastName} · صفحة ${AR(last.p)}` : "من سورة الفاتحة"}</small></div>
    <span class="go">${last ? "متابعة" : "ابدأ"}</span>
  </a>
  <div class="quick">
    <a href="#/player"><b>التلاوة</b><small>${recName(P.cfg.rec)}</small></a>
    <a href="#/search"><b>البحث</b><small>في نص الآيات</small></a>
    <a href="#/bookmarks"><b>العلامات</b><small>${AR(bms.length)} علامة محفوظة</small></a>
    <a href="#/ayah/2/255"><b>آية الكرسي</b><small>مع التفسير</small></a>
  </div>
  <div class="seg"><button data-h="s" class="${tab === "s" ? "on" : ""}">السور</button><button data-h="j" class="${tab === "j" ? "on" : ""}">الأجزاء</button></div>
  <div class="list" id="lst"></div>
  <div class="off" id="off"></div>
  <div class="foot">النص والتفسير: quran.com و alquran.cloud (التفسير الميسر، ترجمة Saheeh International)<br>التلاوات: everyayah.com · خط المصحف: Amiri Quran</div>`;
  $("#themeBtn").onclick = toggleTheme;
  const fill = () => {
    const t = store.get("hometab", "s");
    $("#lst").innerHTML = t === "s"
      ? META.surahs.map(s => `<a class="row" href="#/mushaf/${s.pg}"><div class="num">${AR(s.n)}</div><div class="nm"><b>سورة ${s.ar}</b><small>${s.en} · ${s.m ? "مكية" : "مدنية"} · ${AR(s.v)} آية</small></div><div class="pg">ص ${AR(s.pg)}</div></a>`).join("")
      : META.juz.map(j => `<a class="row" href="#/mushaf/${j.p}"><div class="num">${AR(j.j)}</div><div class="nm"><b>الجزء ${AR(j.j)}</b><small>يبدأ من سورة ${sName(j.s).ar}، آية ${AR(j.a)}</small></div><div class="pg">ص ${AR(j.p)}</div></a>`).join("");
    $$(".seg button").forEach(b => b.classList.toggle("on", b.dataset.h === t));
  };
  $$(".seg button").forEach(b => b.onclick = () => { store.set("hometab", b.dataset.h); fill(); });
  fill(); offlineBox(); renderMini();
}

/* ---------- العمل بدون إنترنت ---------- */
async function offlineBox() {
  const box = $("#off"); if (!box) return;
  let n = 0;
  try { const c = await caches.open("quran-data-v1"); n = (await c.keys()).length; } catch {}
  const total = 604 + 114 + 1;
  const ready = n >= total;
  box.innerHTML = `<b>${ready ? "المصحف كاملاً محفوظ على الجهاز" : "تحميل المصحف للعمل بدون إنترنت"}</b>
   <small>${ready ? "يعمل النص والتفسير والبحث بدون اتصال. التلاوة تحتاج إنترنت." : "الصفحات التي تقرأها تُحفظ تلقائياً. يمكنك أيضاً حفظ كل شيء الآن (حوالي ٩ ميجابايت)."}</small>
   ${ready ? "" : `<button class="btn sm" id="dlall">${svg("dl")} حفظ المصحف كاملاً</button><div class="prog" hidden><i></i></div>`}`;
  const b = $("#dlall"); if (b) b.onclick = () => downloadAll(b);
}
async function downloadAll(btn) {
  if (!navigator.serviceWorker || !navigator.serviceWorker.controller) { toast("أعد فتح الصفحة مرة واحدة ثم أعد المحاولة"); return; }
  btn.disabled = true; const bar = $(".prog"), fillb = $(".prog i"); bar.hidden = false;
  const urls = ["data/search.json"];
  for (let i = 1; i <= 604; i++) urls.push(`data/pages/${i}.json`);
  for (let i = 1; i <= 114; i++) urls.push(`data/surah/${i}.json`);
  let done = 0;
  const work = async () => { while (urls.length) { const u = urls.pop(); try { await fetch(u); } catch {} fillb.style.width = (++done / 719 * 100) + "%"; } };
  await Promise.all(Array.from({ length: 6 }, work));
  toast("تم الحفظ"); offlineBox();
}

/* ---------- المصحف ---------- */
function lineHTML(ws) {
  return ws.map(w => w[3]
    ? `<span class="end w ${isBm(w[1], w[2]) ? "bk" : ""}" data-k="${w[1]}:${w[2]}">${endMark(w[0])}</span>`
    : `<span class="w" data-k="${w[1]}:${w[2]}">${esc(w[0])}</span>`).join(" ");
}
async function viewMushaf(n) {
  await getMeta();
  if (!n) n = (store.get("last", null) || { p: 1 }).p;
  n = clamp(parseInt(n) || 1, 1, 604);
  V.name = "mushaf"; V.page = n; setTab("mushaf");
  let d;
  try { d = await getPage(n); } catch { $("#mn").innerHTML = `<div class="empty">تعذر تحميل الصفحة. هذه الصفحة لم تُحفظ بعد وأنت غير متصل.</div>`; return; }
  const short = n <= 2;
  const first = d.l[0][1][0];
  const surahsOnPage = [...new Set(d.l.flatMap(l => l[1].map(w => w[1])))];
  const juz = (await getSurah(first[1]))[first[2] - 1].j;
  topbar(`سورة ${sName(first[1]).ar}`, `الجزء ${AR(juz)} · صفحة ${AR(n)} من ٦٠٤`, `<a class="ib" href="#/" aria-label="الرئيسية">${svg("right")}</a>`, `<a class="ib" href="#/search" aria-label="بحث">${svg("search")}</a>`);
  store.set("last", { p: n, s: first[1], a: first[2] });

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
  const names = surahsOnPage.map(s => sName(s).ar).join(" · ");
  $("#mn").innerHTML = `<div class="mushaf-wrap">
   <div class="pagebox" id="pb">
     <div class="pagehead"><span>${names}</span><span>الجزء ${AR(juz)}</span></div>
     <div class="page"><div class="lines ${short ? "short" : ""}" id="lines">${rows.join("")}</div><div class="pnum">${AR(n)}</div></div>
   </div>
   <div class="pager">
     <button class="circ" id="pp" aria-label="الصفحة السابقة" ${n <= 1 ? "disabled" : ""}>${svg("right")}</button>
     <div class="pn">صفحة <input id="pgi" type="number" min="1" max="604" value="${n}" inputmode="numeric"> من ٦٠٤</div>
     <button class="circ" id="np" aria-label="الصفحة التالية" ${n >= 604 ? "disabled" : ""}>${svg("left")}</button>
   </div></div>`;
  $("#mn").scrollTop = 0;
  $("#pp").onclick = () => go("#/mushaf/" + (n - 1));
  $("#np").onclick = () => go("#/mushaf/" + (n + 1));
  $("#pgi").onchange = e => go("#/mushaf/" + clamp(parseInt(e.target.value) || n, 1, 604));
  $("#lines").onclick = e => { const w = e.target.closest(".w"); if (!w) return; const [s, a] = w.dataset.k.split(":").map(Number); selectAyah(s, a); openAyahSheet(s, a); };
  bindSwipe($("#pb"), n);
  fitLines(); markPlaying();
  getPage(n + 1).catch(() => {}); getPage(n - 1 || 1).catch(() => {});
  renderMini();
}
function fitLines() {
  const run = () => {
    const box = $("#lines"); if (!box) return;
    const m = document.createElement("div");
    m.className = "ln"; m.style.cssText = "position:absolute;visibility:hidden;display:inline-block;width:auto;text-align:start;text-align-last:start;white-space:nowrap";
    box.appendChild(m);
    $$(".ln", box).forEach(ln => {
      if (ln === m) return;
      m.className = "ln"; m.style.fontSize = getComputedStyle(ln).fontSize; m.innerHTML = ln.innerHTML;
      const nat = m.offsetWidth, avail = ln.clientWidth;
      if (nat > avail) ln.style.fontSize = `calc(${getComputedStyle(ln).fontSize} * ${(avail / nat * 0.985).toFixed(4)})`;
      else if (ln.classList.contains("cand") && nat < avail * 0.8) ln.classList.add("c");
    });
    m.remove();
  };
  if (document.fonts && document.fonts.load) document.fonts.load('24px "Amiri Quran"', "بسم").then(() => requestAnimationFrame(run)); else run();
}
function bindSwipe(el, n) {
  let x0 = null, y0 = 0;
  el.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener("touchend", e => {
    if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) go("#/mushaf/" + clamp(n + (dx > 0 ? 1 : -1), 1, 604));
  }, { passive: true });
}
document.addEventListener("keydown", e => {
  if (V.name !== "mushaf" || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === "ArrowLeft") go("#/mushaf/" + clamp(V.page + 1, 1, 604));
  if (e.key === "ArrowRight") go("#/mushaf/" + clamp(V.page - 1, 1, 604));
});
function selectAyah(s, a) {
  $$(".w.sel").forEach(e => e.classList.remove("sel"));
  $$(`.w[data-k="${s}:${a}"]`).forEach(e => e.classList.add("sel"));
}
function markPlaying() {
  $$(".w.play").forEach(e => e.classList.remove("play"));
  if (V.name === "mushaf" && P.cur && P.playing && !P.cur.b) $$(`.w[data-k="${P.cur.s}:${P.cur.a}"]`).forEach(e => e.classList.add("play"));
}

/* ---------- ورقة الآية ---------- */
function closeSheet() { const s = $("#sheet"); s.hidden = true; s.innerHTML = ""; $$(".w.sel").forEach(e => e.classList.remove("sel")); }
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });
async function openAyahSheet(s, a) {
  const sd = await getSurah(s), d = sd[a - 1], sn = sName(s);
  const plain = d.t.replace(/<[^>]+>/g, "");
  const short = plain.length > 300 ? plain.slice(0, 300).replace(/\s\S*$/, "") + "…" : plain;
  const sh = $("#sheet"); sh.hidden = false;
  sh.innerHTML = `<div class="box"><div class="grab"></div>
   <h3>سورة ${sn.ar} · آية ${AR(a)}</h3><div class="meta">صفحة ${AR(d.p)} · الجزء ${AR(d.j)}</div>
   <div class="acts">
     <button id="sp">${svg("play")}<span>استماع</span></button>
     <button id="st">${svg("text")}<span>التفسير</span></button>
     <button id="sb" class="${isBm(s, a) ? "on" : ""}">${svg("bookmark")}<span>${isBm(s, a) ? "محفوظة" : "علامة"}</span></button>
     <button id="sc">${svg("copy")}<span>نسخ</span></button>
   </div>
   <div class="en">${esc(d.en)}</div>
   <div class="h" style="margin:14px 0 4px">التفسير الميسر</div>
   <div class="snip">${esc(short)}</div></div>`;
  $("#sp").onclick = () => { closeSheet(); startAt(s, a); };
  $("#st").onclick = () => { closeSheet(); go(`#/ayah/${s}/${a}`); };
  $("#sb").onclick = () => { toggleBm(s, a, d.p); closeSheet(); toast(isBm(s, a) ? "تم حفظ العلامة" : "تم حذف العلامة"); if (V.name === "mushaf") viewMushaf(V.page); };
  $("#sc").onclick = async () => {
    const ws = await ayahWords(s, a); const txt = ws.filter(w => !w[3]).map(w => w[0]).join(" ") + ` ﴿${AR(a)}﴾ [${sn.ar}: ${AR(a)}]\n${d.en}`;
    try { await navigator.clipboard.writeText(txt); toast("تم النسخ"); } catch { toast("تعذر النسخ"); }
  };
}

/* ---------- شاشة الآية والتفسير ---------- */
async function viewAyah(s, a) {
  await getMeta(); s = clamp(+s || 1, 1, 114); const sn = sName(s); a = clamp(+a || 1, 1, sn.v);
  V.name = "ayah"; setTab("mushaf");
  const sd = await getSurah(s), d = sd[a - 1];
  topbar(`تفسير · سورة ${sn.ar}`, `آية ${AR(a)} من ${AR(sn.v)} · صفحة ${AR(d.p)}`, `<button class="ib" id="bk" aria-label="رجوع">${svg("right")}</button>`);
  $("#bk").onclick = () => go("#/mushaf/" + d.p);
  const html = await ayahHTML(s, a).catch(() => esc(d.q));
  const prev = a > 1 ? [s, a - 1] : s > 1 ? [s - 1, sName(s - 1).v] : null;
  const next = a < sn.v ? [s, a + 1] : s < 114 ? [s + 1, 1] : null;
  $("#mn").innerHTML = `<div class="pad">
    <div class="ayahcard">${html}</div>
    <div class="chips"><button class="btn sm" id="ap">${svg("play")} استماع</button><button class="btn sm ghost" id="ab">${isBm(s, a) ? "حذف العلامة" : "حفظ علامة"}</button><button class="btn sm ghost" id="ao">فتح في المصحف</button></div>
    <div class="sec"><h4>الترجمة الإنجليزية · Saheeh International</h4><div class="en">${esc(d.en)}</div></div>
    <div class="sec"><h4>التفسير الميسر</h4><div class="taf">${d.t || "لا يوجد تفسير لهذه الآية."}</div></div>
    <div class="navrow">
      <button class="btn ghost" id="pa" ${prev ? "" : "disabled"}>${svg("right")} الآية السابقة</button>
      <button class="btn ghost" id="na" ${next ? "" : "disabled"}>الآية التالية ${svg("left")}</button>
    </div></div>`;
  $("#ap").onclick = () => startAt(s, a);
  $("#ab").onclick = () => { toggleBm(s, a, d.p); viewAyah(s, a); };
  $("#ao").onclick = () => go("#/mushaf/" + d.p);
  if (prev) $("#pa").onclick = () => go(`#/ayah/${prev[0]}/${prev[1]}`);
  if (next) $("#na").onclick = () => go(`#/ayah/${next[0]}/${next[1]}`);
  renderMini();
}

/* ---------- المشغل ---------- */
async function viewPlayer() {
  await getMeta(); V.name = "player"; setTab("player");
  topbar("المشغل", "تلاوة بأكثر من قارئ مع التكرار للحفظ");
  const c = P.cfg, sn = sName(c.s);
  const opt = (arr, cur) => arr.map(([v, t]) => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${t}</option>`).join("");
  const ayOpts = (max, cur) => Array.from({ length: max }, (_, i) => [i + 1, AR(i + 1)]).map(([v, t]) => `<option value="${v}" ${v === cur ? "selected" : ""}>${t}</option>`).join("");
  $("#mn").innerHTML = `
  <div class="now"><div class="nm" id="nn"></div><div class="rc" id="nr"></div><div class="tx q" id="nt"></div><div class="en" id="ne"></div>
    <div class="bar2"><i id="pf"></i></div><div class="cnt"><span id="c1"></span><span id="c2"></span></div>
    <div class="ctrl"><button class="circ" id="pv" aria-label="السابق">${svg("prev")}</button><button class="big" id="pl" aria-label="تشغيل">${svg("play")}</button><button class="circ" id="nx" aria-label="التالي">${svg("next")}</button></div>
  </div>
  <div class="h">الإعدادات</div>
  <div class="form">
    <label class="full">القارئ<select id="fr">${opt(RECITERS, c.rec)}</select></label>
    <label class="full">السورة<select id="fs">${META.surahs.map(s => `<option value="${s.n}" ${s.n === c.s ? "selected" : ""}>${AR(s.n)}. ${s.ar}</option>`).join("")}</select></label>
    <label>من آية<select id="ff">${ayOpts(sn.v, c.from)}</select></label>
    <label>إلى آية<select id="ft">${ayOpts(sn.v, c.to)}</select></label>
    <label>تكرار كل آية<select id="fa">${opt([[1, "مرة واحدة"], [2, "مرتان"], [3, "٣ مرات"], [5, "٥ مرات"], [7, "٧ مرات"], [10, "١٠ مرات"]], c.rep)}</select></label>
    <label>تكرار المقطع<select id="fg">${opt([[1, "مرة واحدة"], [2, "مرتان"], [3, "٣ مرات"], [5, "٥ مرات"], [10, "١٠ مرات"], [0, "بلا توقف"]], c.reprange)}</select></label>
    <label>وقفة بين الآيات<select id="fp">${opt([["0", "بدون وقفة"], ["1", "ثانية"], ["2", "ثانيتان"], ["4", "٤ ثوان"], ["same", "بقدر مدة الآية (للترديد)"]], c.gap)}</select></label>
    <label>السرعة<select id="fv">${opt([[0.75, "٠٫٧٥×"], [1, "عادية"], [1.25, "١٫٢٥×"], [1.5, "١٫٥×"]], c.rate)}</select></label>
    <label class="full">بعد انتهاء المقطع<select id="fe">${opt([["stop", "إيقاف"], ["next", "الانتقال إلى السورة التالية"]], c.end)}</select></label>
  </div>
  <label class="chk"><input type="checkbox" id="fb" ${c.bism ? "checked" : ""}> تشغيل البسملة في بداية السورة</label>
  <label class="chk"><input type="checkbox" id="ftr" ${c.tr ? "checked" : ""}> عرض الترجمة الإنجليزية</label>
  <div class="foot">لحفظ مقطع: اختر الآيات وكرر كل آية ثم فعّل «بقدر مدة الآية» لتردد وراء القارئ.</div>`;
  const rebuild = () => { saveCfg(); const was = P.playing; stopAll(true); P.cur = null; buildQueue(); upd(); };
  const upd = () => { updateNow(); };
  $("#fr").onchange = e => { c.rec = e.target.value; saveCfg(); upd(); };
  $("#fs").onchange = e => { c.s = +e.target.value; c.from = 1; c.to = sName(c.s).v; saveCfg(); viewPlayer(); P.q = []; stopAll(true); P.cur = null; };
  $("#ff").onchange = e => { c.from = +e.target.value; if (c.to < c.from) c.to = c.from; rebuild(); viewPlayerKeep(); };
  $("#ft").onchange = e => { c.to = +e.target.value; if (c.to < c.from) c.from = c.to; rebuild(); viewPlayerKeep(); };
  $("#fa").onchange = e => { c.rep = +e.target.value; saveCfg(); };
  $("#fg").onchange = e => { c.reprange = +e.target.value; saveCfg(); };
  $("#fp").onchange = e => { c.gap = e.target.value; saveCfg(); };
  $("#fv").onchange = e => { c.rate = +e.target.value; saveCfg(); P.audio.playbackRate = c.rate; };
  $("#fe").onchange = e => { c.end = e.target.value; saveCfg(); };
  $("#fb").onchange = e => { c.bism = e.target.checked; rebuild(); };
  $("#ftr").onchange = e => { c.tr = e.target.checked; saveCfg(); updateNow(); };
  $("#pl").onclick = () => { if (!P.q.length) buildQueue(); toggleP(); };
  $("#pv").onclick = () => { if (!P.q.length) buildQueue(); skip(-1); };
  $("#nx").onclick = () => { if (!P.q.length) buildQueue(); skip(1); };
  if (!P.q.length) buildQueue();
  updateNow(); renderMini();
}
function viewPlayerKeep() { const y = $("#mn").scrollTop; viewPlayer().then(() => { $("#mn").scrollTop = y; }); }
async function updateNow() {
  if (V.name !== "player") return;
  const c = P.cfg, cur = P.cur || { s: c.s, a: c.from, b: false };
  const sn = sName(cur.s);
  $("#nn").textContent = `سورة ${sn.ar}`;
  $("#nr").textContent = recName(c.rec);
  $("#pl").innerHTML = svg(P.playing ? "pause" : "play");
  const a = cur.b ? 1 : cur.a;
  $("#nt").innerHTML = cur.b ? "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ" : "";
  if (!cur.b) { const h = await ayahHTML(cur.s, a).catch(() => ""); if ($("#nt")) $("#nt").innerHTML = h; }
  if (!$("#ne")) return;
  $("#ne").textContent = c.tr && !cur.b ? (await getSurah(cur.s))[a - 1].en : "";
  const idx = P.q.length ? Math.min(P.i + 1, P.q.length) : 0;
  $("#c1").textContent = `الآية ${AR(cur.b ? "البسملة" : a)}`.replace("البسملة", "").trim() || "";
  $("#c1").textContent = cur.b ? "البسملة" : `آية ${AR(a)} من ${AR(sn.v)}`;
  $("#c2").textContent = `${AR(idx)} / ${AR(P.q.length)}` + (P.cfg.rep > 1 ? ` · تكرار ${AR(Math.min(P.r + 1, P.cfg.rep))}/${AR(P.cfg.rep)}` : "");
}
P.subs.push(() => {
  if (V.name === "player") updateNow();
  renderMini();
  if (V.name === "mushaf" && P.cur && P.playing) {
    if (P.cur.p !== V.page) { viewMushaf(P.cur.p).then(markPlaying); history.replaceState(null, "", "#/mushaf/" + P.cur.p); }
    else markPlaying();
  } else markPlaying();
});

/* ---------- البحث ---------- */
const DIAC = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF]/g;
const nmap = { "إ": "ا", "أ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ئ": "ي", "ة": "ه", "ؤ": "و" };
const nrm = t => t.replace(DIAC, "").replace(/[إأآٱىئةؤ]/g, c => nmap[c]);
let IDX = null;
async function getIdx() {
  if (IDX) return IDX;
  const raw = await jget("data/search.json");
  IDX = raw.map(([s, a, q, p]) => { const d = q.replace(DIAC, ""); return { s, a, p, d, n: nrm(d) }; });
  return IDX;
}
async function viewSearch(q) {
  await getMeta(); V.name = "search"; setTab("search");
  topbar("البحث", "في نص الآيات");
  q = q || "";
  $("#mn").innerHTML = `<div class="sbox"><input id="qi" type="search" placeholder="ابحث عن كلمة أو آية، أو اكتب مثل ٢:٢٥٥" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></div><div id="rs"><div class="empty">اكتب كلمة من الآية. البحث يتجاهل التشكيل وأشكال الألف والياء.</div></div>`;
  let tm; const inp = $("#qi");
  inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { history.replaceState(null, "", "#/search?q=" + encodeURIComponent(inp.value)); doSearch(inp.value); }, 220); };
  if (q) doSearch(q); else inp.focus();
  renderMini();
}
async function doSearch(q) {
  const rs = $("#rs"); if (!rs) return;
  q = q.trim(); if (!q) { rs.innerHTML = `<div class="empty">اكتب كلمة من الآية.</div>`; return; }
  const ar = q.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  let html = "";
  const m = ar.match(/^(\d{1,3})\s*[:：\-\/\s]\s*(\d{1,3})$/);
  if (m && +m[1] >= 1 && +m[1] <= 114) {
    const s = +m[1], a = +m[2]; if (a >= 1 && a <= sName(s).v) html += `<a class="row" style="margin:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--card)" href="#/ayah/${s}/${a}"><div class="num">${AR(s)}</div><div class="nm"><b>سورة ${sName(s).ar}</b><small>الانتقال إلى الآية ${AR(a)}</small></div></a>`;
  }
  const nq = nrm(q);
  const sm = nq.length > 1 ? META.surahs.filter(s => nrm(s.ar).includes(nq.replace(/^سوره\s*/, "")) || s.en.toLowerCase().includes(nq.toLowerCase())) : [];
  if (sm.length && sm.length < 12) html += `<div class="list" style="margin-top:12px">${sm.map(s => `<a class="row" href="#/mushaf/${s.pg}"><div class="num">${AR(s.n)}</div><div class="nm"><b>سورة ${s.ar}</b><small>${s.en} · ${AR(s.v)} آية</small></div><div class="pg">ص ${AR(s.pg)}</div></a>`).join("")}</div>`;
  rs.innerHTML = html + `<div class="empty" id="ld">جارٍ البحث...</div>`;
  let idx; try { idx = await getIdx(); } catch { $("#ld").textContent = "تعذر تحميل فهرس البحث. تحقق من الاتصال."; return; }
  if ($("#qi") && $("#qi").value.trim() !== q) return;
  const terms = nq.split(/\s+/).filter(Boolean);
  let hits = idx.filter(r => r.n.includes(nq)), mode = "phrase";
  if (!hits.length && terms.length > 1) { hits = idx.filter(r => terms.every(t => r.n.includes(t))); mode = "all"; }
  const useT = mode === "phrase" ? [nq] : terms;
  const show = hits.slice(0, 40);
  const mark = r => {
    const rg = [];
    for (const t of useT) { let i = 0; while ((i = r.n.indexOf(t, i)) >= 0) { rg.push([i, i + t.length]); i += t.length; } }
    rg.sort((x, y) => x[0] - y[0]);
    let out = "", p = 0;
    for (const [s, e] of rg) { if (s < p) continue; out += esc(r.d.slice(p, s)) + "<mark>" + esc(r.d.slice(s, e)) + "</mark>"; p = e; }
    return out + esc(r.d.slice(p));
  };
  const cards = show.map(r => `<div class="res"><div class="m"><b>سورة ${sName(r.s).ar}</b><span>آية ${AR(r.a)} · صفحة ${AR(r.p)}</span></div><div class="q">${mark(r)}</div>
    <div class="a"><a class="btn sm ghost" href="#/ayah/${r.s}/${r.a}">التفسير</a><a class="btn sm ghost" href="#/mushaf/${r.p}">في المصحف</a><button class="btn sm ghost" data-p="${r.s}:${r.a}">استماع</button></div></div>`).join("");
  rs.innerHTML = html + (hits.length ? `<div class="cap">${AR(hits.length)} نتيجة${hits.length > 40 ? " (أول ٤٠)" : ""}${mode === "all" ? " · الكلمات متفرقة في الآية" : ""}</div>${cards}` : `<div class="empty">لا توجد نتائج لـ «${esc(q)}»</div>`);
  $$("[data-p]", rs).forEach(b => b.onclick = () => { const [s, a] = b.dataset.p.split(":").map(Number); startAt(s, a); });
}

/* ---------- العلامات ---------- */
async function viewBookmarks() {
  await getMeta(); V.name = "bm"; setTab("bm");
  topbar("العلامات المرجعية", `${AR(bms.length)} علامة`);
  if (!bms.length) { $("#mn").innerHTML = `<div class="empty">لا توجد علامات بعد.<br>اضغط على أي آية في المصحف ثم «علامة».</div>`; renderMini(); return; }
  const items = await Promise.all(bms.map(async b => { const d = (await getSurah(b.s))[b.a - 1]; return { b, d }; }));
  $("#mn").innerHTML = `<div style="padding-top:12px">${items.map(({ b, d }) => `<div class="res"><div class="m"><b>سورة ${sName(b.s).ar}</b><span>آية ${AR(b.a)} · صفحة ${AR(d.p)}</span></div><div class="q">${esc(d.q.length > 140 ? d.q.slice(0, 140).replace(/\s\S*$/, "") + "…" : d.q)}</div>
   <div class="a"><a class="btn sm ghost" href="#/mushaf/${d.p}">المصحف</a><a class="btn sm ghost" href="#/ayah/${b.s}/${b.a}">التفسير</a><button class="btn sm ghost" data-x="${b.s}:${b.a}">حذف</button></div></div>`).join("")}</div>`;
  $$("[data-x]").forEach(x => x.onclick = () => { const [s, a] = x.dataset.x.split(":").map(Number); toggleBm(s, a); viewBookmarks(); });
  renderMini();
}

/* ---------- التوجيه ---------- */
async function route() {
  closeSheet();
  if (!$("#mn")) shell();
  const h = location.hash.replace(/^#/, "") || "/";
  const [path, qs] = h.split("?");
  const seg = path.split("/").filter(Boolean);
  try {
    if (!seg.length) await viewHome();
    else if (seg[0] === "mushaf") await viewMushaf(seg[1]);
    else if (seg[0] === "ayah") await viewAyah(seg[1], seg[2]);
    else if (seg[0] === "player") await viewPlayer();
    else if (seg[0] === "search") await viewSearch(new URLSearchParams(qs || "").get("q") || "");
    else if (seg[0] === "bookmarks") await viewBookmarks();
    else await viewHome();
  } catch (e) {
    console.error(e);
    $("#mn").innerHTML = `<div class="empty">تعذر تحميل هذه الشاشة. تحقق من الاتصال ثم أعد المحاولة.</div>`;
  }
}
window.addEventListener("hashchange", route);
route();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
