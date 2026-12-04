"use strict";
/* سكينة: الحسابات، المزامنة، الرئيسية، المكتبة، الرفع، المراجعة، التذكير */
const SB = { url: "https://hcxgznflhxjjrasdpkbq.supabase.co", key: "sb_publishable_0xppC4lf99nFyszgX765Fw_I2NWB6Wn" };
Object.assign(ICON, {
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  lib: '<path d="M4 4v16M9 4v16M14 6l5 14M14 6l-2 .5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  up: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.6 3-6 7-6s7 2.4 7 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2.4.6 4 2.4 4 5.5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'
});

/* ---------- حالة محلية ومزامنة ---------- */
const SYNC_KEYS = ["bm", "follows", "playlists", "wird", "hifz", "readlog", "last"];
const todayKey = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const Auth = { s: store.get("sess", null) };
let pushTimer = null;
const _set = store.set.bind(store);
store.set = (k, v) => { _set(k, v); if (SYNC_KEYS.includes(k) && Auth.s) { clearTimeout(pushTimer); pushTimer = setTimeout(pushData, 2500); } };

async function sbf(path, { method = "GET", body, token, headers = {}, raw = false } = {}) {
  const h = { apikey: SB.key, ...headers };
  const tk = token === undefined ? await accessToken() : token;
  if (tk) h.Authorization = "Bearer " + tk;
  if (body !== undefined && !raw) { h["Content-Type"] = "application/json"; body = JSON.stringify(body); }
  const r = await fetch(SB.url + path, { method, headers: h, body });
  if (!r.ok) { let m = ""; try { m = await r.text(); } catch {} const e = new Error(m || r.status); e.status = r.status; throw e; }
  const t = await r.text(); try { return t ? JSON.parse(t) : null; } catch { return t; }
}
async function accessToken() {
  const s = Auth.s; if (!s) return null;
  if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
  try {
    const r = await fetch(SB.url + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: SB.key, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
    if (!r.ok) throw 0; setSession(await r.json()); return Auth.s.access_token;
  } catch { Auth.s = null; _set("sess", null); return null; }
}
function setSession(j) {
  Auth.s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: j.user || (Auth.s && Auth.s.user) };
  _set("sess", Auth.s); Auth.admin = undefined;
}
const userName = () => Auth.s ? ((Auth.s.user.user_metadata || {}).name || (Auth.s.user.user_metadata || {}).full_name || Auth.s.user.email.split("@")[0]) : "";
function authErr(e) {
  const m = String(e.message || e);
  if (/invalid login/i.test(m)) return "البريد أو كلمة المرور غير صحيحة.";
  if (/already registered|already been registered/i.test(m)) return "هذا البريد مسجل من قبل. سجّل الدخول.";
  if (/password/i.test(m) && /6|weak|short/i.test(m)) return "كلمة المرور ضعيفة. استخدم ٦ أحرف على الأقل.";
  if (/valid email|invalid.*email/i.test(m)) return "اكتب بريداً إلكترونياً صحيحاً.";
  if (/rate/i.test(m)) return "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.";
  return "تعذر إكمال العملية. تحقق من الاتصال وأعد المحاولة.";
}
async function signUp(email, password, name) {
  const j = await sbf("/auth/v1/signup", { method: "POST", token: null, body: { email, password, data: { name } } });
  if (!j.access_token) throw new Error("confirm_needed");
  setSession(j); await pullData();
}
async function signIn(email, password) {
  const j = await sbf("/auth/v1/token?grant_type=password", { method: "POST", token: null, body: { email, password } });
  setSession(j); await pullData();
}
async function signOut() { try { await sbf("/auth/v1/logout", { method: "POST" }); } catch {} Auth.s = null; Auth.admin = undefined; _set("sess", null); }
async function pullData() {
  if (!Auth.s) return;
  try {
    const rows = await sbf(`/rest/v1/sk_user_data?select=data,updated_at&user_id=eq.${Auth.s.user.id}`);
    if (rows && rows[0] && rows[0].data && Object.keys(rows[0].data).length) {
      const d = rows[0].data;
      for (const k of SYNC_KEYS) if (d[k] !== undefined) _set(k, d[k]);
      bms = store.get("bm", []);
    } else await pushData();
  } catch (e) { console.warn("pull", e); }
}
async function pushData() {
  if (!Auth.s) return;
  const data = {}; for (const k of SYNC_KEYS) { const v = store.get(k, undefined); if (v !== undefined) data[k] = v; }
  try { await sbf("/rest/v1/sk_user_data?on_conflict=user_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: { user_id: Auth.s.user.id, data, updated_at: new Date().toISOString() } }); } catch (e) { console.warn("push", e); }
}
async function isAdmin() {
  if (!Auth.s) return false; if (Auth.admin !== undefined) return Auth.admin;
  try { Auth.admin = (await sbf("/rest/v1/rpc/sk_is_admin", { method: "POST", body: {} })) === true; } catch { Auth.admin = false; }
  return Auth.admin;
}

/* ---------- إعلانات: أماكن فارغة جاهزة، بدون أي كود إعلاني ---------- */
const ADS_PREVIEW = /[?&]ads=1/.test(location.search) || store.get("adsPreview", false);
const adSlot = (id, size = "banner") => `<div class="ad-slot ${ADS_PREVIEW ? "preview" : ""}" data-slot="${id}" data-size="${size}" role="complementary" aria-label="مساحة إعلانية">${ADS_PREVIEW ? "مساحة إعلانية · " + id : ""}</div>`;

/* ---------- بيانات المستخدم ---------- */
const getFollows = () => store.get("follows", []);
const getLists = () => store.get("playlists", []);
const wird = () => Object.assign({ goal: 4, time: "05:30", notify: false, lastNotified: "" }, store.get("wird", {}));
const readToday = () => (store.get("readlog", {})[todayKey()] || []).length;
function logRead(n) {
  const log = store.get("readlog", {}), k = todayKey(); const set = new Set(log[k] || []); if (set.has(n)) return; set.add(n); log[k] = [...set];
  const keys = Object.keys(log).sort().slice(-30); const out = {}; keys.forEach(x => out[x] = log[x]); store.set("readlog", out);
}
function streak() { const log = store.get("readlog", {}); let n = 0; const d = new Date(); for (let i = 0; i < 400; i++) { const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); if ((log[k] || []).length) n++; else if (i > 0) break; d.setDate(d.getDate() - 1); } return n; }
const greet = () => { const h = new Date().getHours(); return h < 5 ? "ليلة طيبة" : h < 12 ? "صباح الخير" : h < 17 ? "طاب يومك" : h < 20 ? "مساء الخير" : "مساء النور"; };
const CHEER = ["خطوة صغيرة كل يوم تصنع ختمة.", "ثبّت وردك اليوم، والباقي يسهل بإذن الله.", "الاستمرار أهم من الكثرة. صفحة واحدة تكفي لتبدأ.", "أحسنت. واصل بثبات.", "خصص وقتاً هادئاً لنفسك مع القرآن اليوم."];
const cheerToday = () => CHEER[Math.floor(Date.now() / 864e5) % CHEER.length];
function hifzToday() { const h = store.get("hifz", []); if (!h.length) return null; return h[Math.floor(Date.now() / 864e5) % h.length]; }

/* ---------- الهيكل والتنقل ---------- */
function shell() {
  $("#app").innerHTML = `<header id="hd"></header><main id="mn"></main><div id="mini"></div>
  <nav class="tabs" aria-label="التنقل">
    <div class="side-brand">${BRAND}</div>
    <a href="#/" data-t="home">${svg("home")}<span>الرئيسية</span></a>
    <a href="#/mushaf" data-t="mushaf">${svg("book")}<span>المصحف</span></a>
    <a href="#/search" data-t="search">${svg("search")}<span>البحث</span></a>
    <a href="#/library" data-t="library">${svg("lib")}<span>المكتبة</span></a>
    <a href="#/account" data-t="account">${svg("user")}<span>حسابي</span></a>
    <div class="side-sep dk"></div>
    <a href="#/prayer" data-t="prayer" class="dk">${svg("clock")}<span>مواقيت الصلاة</span></a>
    <a href="#/calendar" data-t="calendar" class="dk">${svg("cal")}<span>التقويم الهجري</span></a>
    <a href="#/azkar" data-t="azkar" class="dk">${svg("sun2")}<span>الأذكار</span></a>
    <a href="#/tasbih" data-t="tasbih" class="dk">${svg("beads")}<span>السبحة</span></a>
    <a href="#/player" data-t="player" class="dk">${svg("headphones")}<span>المشغل</span></a>
    <a href="#/community" data-t="community" class="dk">${svg("users")}<span>تلاوات المجتمع</span></a>
    <a href="#/upload" data-t="upload" class="dk">${svg("mic")}<span>رفع تلاوة</span></a>
    <a href="#/bookmarks" data-t="bm" class="dk">${svg("bookmark")}<span>العلامات</span></a>
    <div class="side-user dk" id="su"></div>
  </nav>`;
}
function topbar(title, sub, left = "", right = "") {
  $("#hd").innerHTML = `<div class="top">${left}<h1>${title}${sub ? `<div class="sub">${sub}</div>` : ""}</h1>${right}<button class="ib" id="themeBtn" aria-label="الوضع الليلي">${svg(theme === "dark" ? "sun" : "moon")}</button></div>`;
  $("#themeBtn").onclick = toggleTheme;
}
const backBtn = (h) => `<a class="ib" href="${h}" aria-label="رجوع">${svg("right")}</a>`;

/* ---------- شرائح القرّاء والسور ---------- */
const FEATURED = [36, 18, 55, 67, 2, 56, 19, 20];
function recCard(i) {
  const [id, name] = RECITERS[i]; const f = getFollows().includes(id);
  return `<a class="rcard" href="#/reciter/${i}"><div class="emb h${i % 5}"><span class="q">${name.replace(/^(الشيخ|محمد|عبد|أبو)\s*/, "").charAt(0)}</span></div><b>${name.split(" (")[0]}</b><small>${f ? "تتابعه" : "قارئ"}</small></a>`;
}
function surahTile(s) { const x = sName(s); return `<button class="stile" data-play="${s}"><span class="q">${x.ar}</span><small>${AR(x.v)} آية · ${x.m ? "مكية" : "مدنية"}</small><i>${svg("play")}</i></button>`; }
function bindPlayTiles(root) { $$("[data-play]", root).forEach(b => b.onclick = () => { startAt(+b.dataset.play, 1); toast("بدأت التلاوة · " + recName(P.cfg.rec)); }); }

/* ---------- الرئيسية ---------- */
async function viewHome() {
  V.name = "home"; V.pages = null; setTab("home"); $("#hd").innerHTML = "";
  await getMeta();
  const last = store.get("last", null), w = wird(), done = readToday(), goal = Math.max(1, w.goal), pct = Math.min(100, Math.round(done / goal * 100));
  const hf = hifzToday(), st = streak();
  const tab = store.get("hometab", "s");
  const lists = getLists();
  const follows = getFollows();
  const order = RECITERS.map((r, i) => i).sort((a, b) => (follows.includes(RECITERS[b][0]) ? 1 : 0) - (follows.includes(RECITERS[a][0]) ? 1 : 0));
  $("#mn").innerHTML = `
  ${homeTop()}
  <div class="grid2">
    <section class="card wird">
      <div class="ctitle"><b>وردك اليوم</b><span>${AR(done)} من ${AR(goal)} صفحة</span></div>
      <div class="prog big"><i style="width:${pct}%"></i></div>
      <div class="wl"><small>${done >= goal ? "أتممت وردك اليوم. بارك الله فيك." : st > 1 ? `${AR(st)} أيام متتالية. لا تقطع السلسلة.` : "ابدأ بصفحة واحدة الآن."}</small>
      <a class="btn sm" href="#/mushaf/${last ? last.p : 1}">${done >= goal ? "اقرأ المزيد" : "أكمل وردك"}</a></div>
      ${hf ? `<div class="hifz"><small>مراجعة المحفوظ</small><b>سورة ${sName(hf.s).ar} · آية ${AR(hf.from)}${hf.to > hf.from ? " إلى " + AR(hf.to) : ""}</b><button class="btn sm ghost" id="hfp">${svg("play")} استمع وكرر</button></div>` : `<div class="hifz"><small>تحفظ شيئاً الآن؟</small><a class="btn sm ghost" href="#/library">أضف مقطعاً لمحفوظي</a></div>`}
    </section>
    <a class="card cont2" href="#/mushaf/${last ? last.p : 1}">
      <div class="ic">${svg("book")}</div>
      <div><b>${last ? "تابع القراءة" : "ابدأ القراءة"}</b><small>${last ? `سورة ${sName(last.s).ar} · صفحة ${AR(last.p)}` : "من سورة الفاتحة"}</small></div>
      <span class="go">${svg("left")}</span>
    </a>
  </div>
  ${spaces()}
  ${adSlot("home-top")}
  <div class="shelf"><div class="sh"><h3>القرّاء</h3><a href="#/library">المكتبة</a></div>
    <div class="hrow">${order.map(recCard).join("")}</div></div>
  <div class="shelf"><div class="sh"><h3>سور مختارة للاستماع</h3><span>بصوت ${recName(P.cfg.rec)}</span></div>
    <div class="hrow tiles" id="tiles">${FEATURED.map(surahTile).join("")}</div></div>
  ${lists.length ? `<div class="shelf"><div class="sh"><h3>قوائم التشغيل</h3><a href="#/library">الكل</a></div><div class="hrow">${lists.map(l => `<a class="rcard pl" href="#/playlist/${l.id}"><div class="emb pl">${svg("list")}</div><b>${esc(l.name)}</b><small>${AR(l.items.length)} مقطع</small></a>`).join("")}</div></div>` : ""}
  <div class="shelf" id="comm" hidden><div class="sh"><h3>تلاوات من المجتمع</h3><a href="#/community">الكل</a></div><div class="hrow" id="commrow"></div></div>
  <div class="seg"><button data-h="s" class="${tab === "s" ? "on" : ""}">السور</button><button data-h="j" class="${tab === "j" ? "on" : ""}">الأجزاء</button></div>
  <div class="list wide" id="lst"></div>
  ${adSlot("home-bottom")}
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
  fill(); offlineBox(); renderMini(); bindPlayTiles($("#tiles")); fillHome();
  if (hf) $("#hfp").onclick = () => { P.cfg.rep = Math.max(P.cfg.rep, 3); P.cfg.gap = "same"; saveCfg(); startAt(hf.s, hf.from, false).then(() => { P.cfg.to = hf.to; saveCfg(); buildQueue(); playItem(); }); };
  loadCommunityRow();
}
async function loadCommunityRow() {
  try {
    const rows = await sbf("/rest/v1/sk_recitations?select=id,surah,from_ayah,to_ayah,reciter_name,approved_path&status=eq.approved&order=created_at.desc&limit=12", { token: null });
    if (!rows.length || V.name !== "home") return;
    $("#comm").hidden = false;
    $("#commrow").innerHTML = rows.map(r => `<button class="rcard cm" data-c="${r.approved_path}" data-n="${esc(r.reciter_name)}"><div class="emb h${r.surah % 5}"><span class="q">${esc(r.reciter_name.charAt(0))}</span></div><b>${esc(r.reciter_name)}</b><small>${sName(r.surah).ar} · ${AR(r.from_ayah)}–${AR(r.to_ayah)}</small></button>`).join("");
    $$("#commrow [data-c]").forEach(b => b.onclick = () => playCommunity(b.dataset.c, b.querySelector("b").textContent + " · " + b.querySelector("small").textContent));
  } catch {}
}
let commAudio = null;
function playCommunity(path, label) {
  stopAll(); if (commAudio) commAudio.pause();
  commAudio = new Audio(`${SB.url}/storage/v1/object/public/sk-approved/${path}`); commAudio.play().catch(() => toast("تعذر تشغيل التسجيل")); toast("تشغيل: " + label);
}

/* ---------- المصحف (صفحة أو صفحتان) ---------- */
async function pageBlock(n, bannerSets) {
  const d = await getPage(n); const short = n <= 2; const starts = new Set(d.st), done = new Set(), rows = [], banner = new Set();
  for (const [ln, ws] of d.l) {
    const f = ws[0];
    if (f[2] === 1 && starts.has(f[1]) && !done.has(f[1])) {
      done.add(f[1]); const hasB = f[1] !== 1 && f[1] !== 9; const hr = Math.max(1, ln - 1 - (hasB ? 1 : 0));
      rows.push(`<div class="sbanner" style="grid-row:${hr}">سورة ${sName(f[1]).ar}</div>`); banner.add(hr);
      if (hasB) rows.push(`<div class="bism" style="grid-row:${ln - 1}">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>`);
    }
  }
  for (const [ln, ws] of d.l) {
    const l = ws[ws.length - 1]; const cand = !short && (banner.has(ln + 1) || (l[3] && l[2] === sName(l[1]).v));
    rows.push(`<div class="ln ${short ? "c" : ""}${cand ? " cand" : ""}" style="grid-row:${ln}">${lineHTML(ws)}</div>`);
  }
  const first = d.l[0][1][0]; const names = [...new Set(d.l.flatMap(l => l[1].map(w => w[1])))].map(s => sName(s).ar).join(" · ");
  const juz = (await getSurah(first[1]))[first[2] - 1].j;
  return { first, juz, html: `<div class="pagebox"><div class="pagehead"><span>${names}</span><span>الجزء ${AR(juz)}</span></div>
     <div class="page"><div class="lines ${short ? "short" : ""}">${rows.join("")}</div><div class="pnum">${AR(n)}</div></div></div>` };
}
async function viewMushaf(n) {
  await getMeta();
  if (!n) n = (store.get("last", null) || { p: 1 }).p;
  n = clamp(parseInt(n) || 1, 1, 604);
  const wide = innerWidth >= 1100;
  let pages = wide ? (n % 2 === 1 ? [n, n + 1] : [n - 1, n]) : [n];
  pages = pages.filter(p => p >= 1 && p <= 604);
  V.name = "mushaf"; V.pages = pages; V.page = pages[0]; setTab("mushaf");
  let blocks;
  try { blocks = await Promise.all(pages.map(p => pageBlock(p))); } catch { $("#mn").innerHTML = `<div class="empty">تعذر تحميل الصفحة. هذه الصفحة لم تُحفظ بعد وأنت غير متصل.</div>`; return; }
  const f = blocks[0].first;
  topbar(`سورة ${sName(f[1]).ar}`, `الجزء ${AR(blocks[0].juz)} · ${pages.length > 1 ? `صفحتا ${AR(pages[0])} و${AR(pages[1])}` : `صفحة ${AR(pages[0])}`} من ٦٠٤`, backBtn("#/"), `<a class="ib" href="#/search" aria-label="بحث">${svg("search")}</a>`);
  store.set("last", { p: pages[0], s: f[1], a: f[2] });
  pages.forEach(p => logRead(p));
  const step = pages.length, lo = pages[0], hi = pages[pages.length - 1];
  $("#mn").innerHTML = `<div class="mushaf-wrap"><div class="spread">${blocks.map(b => b.html).join("")}</div>
   <div class="pager">
     <button class="circ" id="pp" aria-label="السابق" ${lo <= 1 ? "disabled" : ""}>${svg("right")}</button>
     <div class="pn">صفحة <input id="pgi" type="number" min="1" max="604" value="${lo}" inputmode="numeric"> من ٦٠٤</div>
     <button class="circ" id="np" aria-label="التالي" ${hi >= 604 ? "disabled" : ""}>${svg("left")}</button>
   </div>${adSlot("mushaf-below")}</div>`;
  $("#mn").scrollTop = 0;
  $("#pp").onclick = () => go("#/mushaf/" + clamp(lo - step, 1, 604));
  $("#np").onclick = () => go("#/mushaf/" + clamp(hi + 1, 1, 604));
  $("#pgi").onchange = e => go("#/mushaf/" + clamp(parseInt(e.target.value) || lo, 1, 604));
  $(".mushaf-wrap").onclick = e => { const w = e.target.closest(".w"); if (!w) return; const [s, a] = w.dataset.k.split(":").map(Number); selectAyah(s, a); openAyahSheet(s, a); };
  bindSwipe($(".spread"), lo);
  fitLines(); markPlaying();
  getPage(hi + 1).catch(() => {}); getPage(Math.max(1, lo - 1)).catch(() => {});
  renderMini();
}
function bindSwipe(el, n) {
  let x0 = null, y0 = 0;
  el.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener("touchend", e => {
    if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) { const st = (V.pages || [1]).length; go("#/mushaf/" + clamp(dx > 0 ? (V.pages[V.pages.length - 1] + 1) : n - st, 1, 604)); }
  }, { passive: true });
}
document.addEventListener("keydown", e => {
  if (V.name !== "mushaf" || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const pg = V.pages || [V.page];
  if (e.key === "ArrowLeft") go("#/mushaf/" + clamp(pg[pg.length - 1] + 1, 1, 604));
  if (e.key === "ArrowRight") go("#/mushaf/" + clamp(pg[0] - pg.length, 1, 604));
});
function fitLines() {
  const run = () => {
    $$(".lines").forEach(box => {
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
    });
  };
  if (document.fonts && document.fonts.load) document.fonts.load('24px "Amiri Quran"', "بسم").then(() => requestAnimationFrame(run)); else run();
}
let _rt; window.addEventListener("resize", () => { clearTimeout(_rt); _rt = setTimeout(() => { if (V.name === "mushaf" && ((innerWidth >= 1100) !== ((V.pages || []).length === 2))) viewMushaf(V.page); }, 250); });

/* ---------- قائمة التشغيل ---------- */
function playItems(items) {
  const q = [];
  for (const it of items) {
    if (it.from === 1 && it.s !== 1 && it.s !== 9) q.push({ s: 1, a: 1, b: true, ss: it.s, rec: it.rec });
    for (let a = it.from; a <= it.to; a++) q.push({ s: it.s, a, rec: it.rec });
  }
  if (!q.length) return; P.q = q; P.i = 0; P.r = 0; P.loop = 0; P.mode = "list"; playItem();
}
function pickSheet(title, html) { const sh = $("#sheet"); sh.hidden = false; sh.innerHTML = `<div class="box"><div class="grab"></div><h3>${title}</h3>${html}</div>`; }
function addToListSheet(item) {
  const lists = getLists();
  pickSheet("إضافة إلى قائمة تشغيل", `<div class="list" style="margin:10px 0">${lists.map(l => `<button class="row" data-l="${l.id}" style="width:100%;text-align:start"><div class="nm"><b style="font-size:17px;font-family:Plex">${esc(l.name)}</b><small>${AR(l.items.length)} مقطع</small></div></button>`).join("") || `<div class="empty" style="padding:16px">لا توجد قوائم بعد.</div>`}</div>
   <div class="form" style="margin:0;grid-template-columns:1fr auto"><input id="nl" placeholder="اسم قائمة جديدة" maxlength="40"><button class="btn" id="mk">إنشاء</button></div>`);
  const add = (l) => { l.items.push(item); store.set("playlists", lists); closeSheet(); toast("تمت الإضافة إلى " + l.name); };
  $$("[data-l]").forEach(b => b.onclick = () => add(lists.find(l => l.id === b.dataset.l)));
  $("#mk").onclick = () => { const n = $("#nl").value.trim(); if (!n) return; const l = { id: "p" + Date.now().toString(36), name: n, items: [] }; lists.push(l); add(l); };
}
async function viewPlaylist(id) {
  await getMeta(); V.name = "playlist"; setTab("library");
  const lists = getLists(), l = lists.find(x => x.id === id);
  if (!l) return go("#/library");
  topbar(esc(l.name), `${AR(l.items.length)} مقطع`, backBtn("#/library"));
  $("#mn").innerHTML = `<div class="pad"><div class="chips" style="margin-top:0"><button class="btn" id="pa">${svg("play")} تشغيل القائمة</button><button class="btn ghost" id="pd">حذف القائمة</button></div></div>
  <div class="list wide">${l.items.map((it, i) => `<div class="row"><div class="num">${AR(i + 1)}</div><div class="nm"><b>سورة ${sName(it.s).ar}</b><small>آية ${AR(it.from)} إلى ${AR(it.to)} · ${recName(it.rec)}</small></div><button class="ib" data-r="${i}" aria-label="حذف" style="color:var(--danger)">${svg("trash")}</button></div>`).join("") || `<div class="empty">القائمة فارغة. أضف مقاطع من شاشة المشغل.</div>`}</div>`;
  $("#pa").onclick = () => playItems(l.items);
  $("#pd").onclick = () => { if (confirm("حذف القائمة؟")) { store.set("playlists", lists.filter(x => x.id !== id)); go("#/library"); } };
  $$("[data-r]").forEach(b => b.onclick = () => { l.items.splice(+b.dataset.r, 1); store.set("playlists", lists); viewPlaylist(id); });
  renderMini();
}

/* ---------- القارئ ---------- */
async function viewReciter(i) {
  await getMeta(); i = clamp(+i || 0, 0, RECITERS.length - 1); const [id, name] = RECITERS[i];
  V.name = "reciter"; setTab("library"); const f = () => getFollows().includes(id);
  topbar(name, "تلاوة مرتلة · everyayah.com", backBtn("#/"));
  $("#mn").innerHTML = `<div class="rhero"><div class="emb big h${i % 5}"><span class="q">${name.charAt(0)}</span></div><div><h2>${name}</h2><div class="chips" style="margin-top:8px"><button class="btn" id="fl"></button><button class="btn ghost" id="us">اعتمده قارئاً للتشغيل</button></div></div></div>
  ${adSlot("reciter-top")}
  <div class="h">السور</div><div class="list wide">${META.surahs.map(s => `<div class="row"><div class="num">${AR(s.n)}</div><div class="nm"><b>سورة ${s.ar}</b><small>${AR(s.v)} آية</small></div><button class="ib" data-p="${s.n}" aria-label="تشغيل">${svg("play")}</button></div>`).join("")}</div>`;
  const upd = () => { $("#fl").innerHTML = f() ? "تتابعه ✓" : "متابعة"; $("#fl").className = "btn" + (f() ? " ghost" : ""); }; upd();
  $("#fl").onclick = () => { const a = getFollows(); store.set("follows", f() ? a.filter(x => x !== id) : [...a, id]); upd(); };
  $("#us").onclick = () => { P.cfg.rec = id; saveCfg(); toast("تم اعتماد " + name); };
  $$("[data-p]").forEach(b => b.onclick = () => { P.cfg.rec = id; saveCfg(); startAt(+b.dataset.p, 1); toast("بدأت التلاوة"); });
  renderMini();
}

/* ---------- المكتبة ---------- */
async function viewLibrary() {
  await getMeta(); V.name = "library"; setTab("library"); topbar("مكتبتي", "قوائمك وقرّاؤك ومحفوظك");
  const lists = getLists(), fol = getFollows().map(id => RECITERS.findIndex(r => r[0] === id)).filter(i => i >= 0), hf = store.get("hifz", []);
  $("#mn").innerHTML = `
  <div class="libgrid">
   <a class="lt" href="#/prayer">${svg("clock")}<b>مواقيت الصلاة</b><small>الأذان والصلاة القادمة</small></a>
   <a class="lt" href="#/calendar">${svg("cal")}<b>التقويم الهجري</b><small>مناسبات وتحويل تاريخ</small></a>
   <a class="lt" href="#/azkar">${svg("sun2")}<b>الأذكار</b><small>صباح ومساء وبعد الصلاة</small></a>
   <a class="lt" href="#/tasbih">${svg("beads")}<b>السبحة</b><small>عدّاد التسبيح</small></a>
   <a class="lt" href="#/player">${svg("headphones")}<b>المشغل</b><small>تكرار ووقفة للحفظ</small></a>
   <a class="lt" href="#/bookmarks">${svg("bookmark")}<b>العلامات</b><small>${AR(bms.length)} علامة</small></a>
   <a class="lt" href="#/community">${svg("users")}<b>تلاوات المجتمع</b><small>أصوات مقبولة من المستمعين</small></a>
   <a class="lt" href="#/upload">${svg("mic")}<b>ارفع تلاوتك</b><small>تسجيل أو ملف، بعد مراجعة</small></a>
  </div>
  <div class="h">قوائم التشغيل</div>
  <div class="list wide">${lists.map(l => `<a class="row" href="#/playlist/${l.id}"><div class="num">${svg("list", 'style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2"')}</div><div class="nm"><b style="font-family:Plex;font-size:17px">${esc(l.name)}</b><small>${AR(l.items.length)} مقطع</small></div></a>`).join("")}
   <button class="row" id="newl" style="width:100%;text-align:start"><div class="num">${svg("plus", 'style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2"')}</div><div class="nm"><b style="font-family:Plex;font-size:16px">قائمة جديدة</b></div></button></div>
  <div class="h">القرّاء الذين أتابعهم</div>
  ${fol.length ? `<div class="hrow pad2">${fol.map(recCard).join("")}</div>` : `<div class="cap">لم تتابع أي قارئ بعد. افتح صفحة قارئ من الرئيسية واضغط «متابعة».</div>`}
  <div class="h">محفوظي</div>
  <div class="list wide">${hf.map((h, i) => `<div class="row"><div class="num">${AR(i + 1)}</div><div class="nm"><b>سورة ${sName(h.s).ar}</b><small>آية ${AR(h.from)} إلى ${AR(h.to)}</small></div><button class="ib" data-hp="${i}" aria-label="استماع">${svg("play")}</button><button class="ib" data-hd="${i}" aria-label="حذف" style="color:var(--danger)">${svg("trash")}</button></div>`).join("")}
   <button class="row" id="newh" style="width:100%;text-align:start"><div class="num">${svg("plus", 'style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2"')}</div><div class="nm"><b style="font-family:Plex;font-size:16px">أضف مقطعاً تحفظه</b><small>يظهر في تذكير المراجعة اليومي</small></div></button></div>
  ${adSlot("library-bottom")}`;
  $("#newl").onclick = () => { const n = prompt("اسم القائمة"); if (n && n.trim()) { lists.push({ id: "p" + Date.now().toString(36), name: n.trim().slice(0, 40), items: [] }); store.set("playlists", lists); viewLibrary(); } };
  $("#newh").onclick = () => hifzSheet();
  $$("[data-hp]").forEach(b => b.onclick = () => { const h = hf[+b.dataset.hp]; P.cfg.rep = Math.max(P.cfg.rep, 3); P.cfg.gap = "same"; saveCfg(); playItems([{ s: h.s, from: h.from, to: h.to, rec: P.cfg.rec }]); });
  $$("[data-hd]").forEach(b => b.onclick = () => { hf.splice(+b.dataset.hd, 1); store.set("hifz", hf); viewLibrary(); });
  renderMini();
}
function hifzSheet() {
  pickSheet("مقطع جديد للحفظ", `<div class="form" style="margin:10px 0"><label class="full">السورة<select id="hs">${META.surahs.map(s => `<option value="${s.n}">${AR(s.n)}. ${s.ar}</option>`).join("")}</select></label><label>من آية<input id="hf" type="number" min="1" value="1"></label><label>إلى آية<input id="ht" type="number" min="1" value="5"></label></div><button class="btn" id="hok" style="width:100%">حفظ</button>`);
  $("#hok").onclick = () => { const s = +$("#hs").value, v = sName(s).v; let f = clamp(+$("#hf").value || 1, 1, v), t = clamp(+$("#ht").value || f, f, v); const h = store.get("hifz", []); h.push({ s, from: f, to: t }); store.set("hifz", h); closeSheet(); viewLibrary(); };
}

/* ---------- هوية المستخدم الظاهرة ---------- */
const userPic = () => Auth.s && ((Auth.s.user.user_metadata || {}).avatar_url || (Auth.s.user.user_metadata || {}).picture) || "";
const avatarHTML = (cls = "") => Auth.s ? (userPic() ? `<span class="av2 ${cls}"><img src="${esc(userPic())}" alt="" referrerpolicy="no-referrer"></span>` : `<span class="av2 ${cls}">${esc(userName().charAt(0).toUpperCase())}</span>`) : "";
function renderSideUser() {
  const el = $("#su"); if (!el) return;
  el.innerHTML = Auth.s ? `<div class="su-row">${avatarHTML()}<div><b>${esc(userName())}</b><small dir="ltr">${esc(Auth.s.user.email)}</small></div></div><button id="suo">تسجيل الخروج</button>` : `<a href="#/account" class="su-in">تسجيل الدخول</a>`;
  const o = $("#suo"); if (o) o.onclick = async () => { await signOut(); toast("تم تسجيل الخروج"); renderSideUser(); route(); };
}
