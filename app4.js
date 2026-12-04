"use strict";
/* سكينة: مواقيت الصلاة (Aladhan)، الأذان، الأذكار، السبحة */
Object.assign(ICON, {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  beads: '<circle cx="6" cy="6" r="2.2"/><circle cx="12" cy="4.5" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="20" cy="12" r="2.2"/><circle cx="17" cy="18" r="2.2"/><circle cx="10" cy="19.5" r="2.2"/><circle cx="4.5" cy="14" r="2.2"/>',
  sun2: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>'
});
const PNAMES = [["Fajr", "الفجر"], ["Sunrise", "الشروق"], ["Dhuhr", "الظهر"], ["Asr", "العصر"], ["Maghrib", "المغرب"], ["Isha", "العشاء"]];
const PMETHODS = [[5, "الهيئة المصرية العامة للمساحة"], [4, "أم القرى (مكة المكرمة)"], [3, "رابطة العالم الإسلامي"], [2, "أمريكا الشمالية (ISNA)"], [1, "جامعة العلوم الإسلامية بكراتشي"], [8, "منطقة الخليج"], [9, "الكويت"], [10, "قطر"], [13, "تركيا (ديانت)"], [12, "اتحاد المنظمات الإسلامية بفرنسا"]];
const defaultMethod = () => { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; if (/Cairo/.test(z)) return 5; if (/Riyadh|Mecca|Aden|Baghdad/.test(z)) return 4; if (/America/.test(z)) return 2; if (/Istanbul/.test(z)) return 13; } catch {} return 3; };
const prCfg = () => Object.assign({ method: defaultMethod(), lat: null, lon: null, place: "", city: "", adhan: true, notify: false }, store.get("prayerCfg", {}));
const two = n => String(n).padStart(2, "0");
const ddmmyyyy = d => two(d.getDate()) + "-" + two(d.getMonth() + 1) + "-" + d.getFullYear();
function tzNow(tz) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: tz || undefined, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(new Date()).map(x => [x.type, x.value]));
  return { d: `${p.day}-${p.month}-${p.year}`, s: (+p.hour % 24) * 3600 + +p.minute * 60 + +p.second, date: new Date(+p.year, +p.month - 1, +p.day) };
}
async function loadTimings(dateStr) {
  const c = prCfg(); if (c.lat == null && !c.city) return null;
  const key = [dateStr, c.lat, c.lon, c.city, c.method].join("|");
  const cache = store.get("ptimes", {});
  if (cache[key]) return cache[key];
  const u = c.lat != null ? `https://api.aladhan.com/v1/timings/${dateStr}?latitude=${c.lat}&longitude=${c.lon}&method=${c.method}` : `https://api.aladhan.com/v1/timingsByAddress/${dateStr}?address=${encodeURIComponent(c.city)}&method=${c.method}`;
  const j = await (await fetch(u)).json(); if (j.code !== 200) throw new Error("aladhan");
  const t = j.data; const out = { timings: Object.fromEntries(PNAMES.map(([k]) => [k, (t.timings[k] || "").slice(0, 5)])), hijri: t.date.hijri, greg: t.date.gregorian, tz: t.meta.timezone };
  const keys = Object.keys(cache); if (keys.length > 8) delete cache[keys[0]];
  cache[key] = out; store.set("ptimes", cache); return out;
}
async function nextPrayer() {
  const c = prCfg(); if (c.lat == null && !c.city) return null;
  let tzGuess = (Object.values(store.get("ptimes", {})).slice(-1)[0] || {}).tz;
  let now = tzNow(tzGuess); const today = await loadTimings(now.d); if (!today) return null;
  now = tzNow(today.tz);
  for (const [k, n] of PNAMES) { const [h, m] = today.timings[k].split(":").map(Number); const t = h * 3600 + m * 60; if (t > now.s) return { k, n, secs: t - now.s, today }; }
  const tm = new Date(now.date); tm.setDate(tm.getDate() + 1); const tomorrow = await loadTimings(ddmmyyyy(tm)); const [h, m] = tomorrow.timings.Fajr.split(":").map(Number);
  return { k: "Fajr", n: "الفجر", secs: 86400 - now.s + h * 3600 + m * 60, today };
}
const hms = s => { s = Math.max(0, Math.floor(s)); return AR(two(Math.floor(s / 3600)) + ":" + two(Math.floor(s % 3600 / 60)) + ":" + two(s % 60)); };
const to12 = t => { let [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "م" : "ص"; h = h % 12 || 12; return AR(h + ":" + two(m)) + " " + ap; };

let adhanAudio = null;
function playAdhan() { try { if (!adhanAudio) adhanAudio = new Audio("audio/adhan.mp3"); stopAll(); adhanAudio.currentTime = 0; return adhanAudio.play(); } catch (e) { return Promise.reject(e); } }
let prTimer = null;
async function schedulePrayer() {
  clearTimeout(prTimer); const c = prCfg(); if (!c.notify && !c.adhan) return;
  let np; try { np = await nextPrayer(); } catch { return; } if (!np) return;
  prTimer = setTimeout(async () => {
    const c2 = prCfg();
    if (c2.notify) notifyNow(`حان وقت صلاة ${np.n}`, np.k === "Sunrise" ? "طلعت الشمس." : "حيّ على الصلاة.");
    if (c2.adhan && np.k !== "Sunrise") playAdhan().catch(() => toast(`حان وقت صلاة ${np.n}`));
    setTimeout(schedulePrayer, 2000);
  }, Math.min(np.secs * 1000, 2147000000));
}
async function fillStrip() {
  const el = $("#pstrip"); if (!el) return;
  try { const np = await nextPrayer(); if (!np) { el.innerHTML = `<div class="ic">${svg("pin")}</div><div><b>مواقيت الصلاة</b><small>حدد موقعك لعرض الصلاة القادمة</small></div><span class="go">${svg("left")}</span>`; return; }
    const draw = () => { const e = $("#pstrip .cd"); if (!e) return clearInterval(el._t); np.secs--; e.textContent = hms(np.secs); }; clearInterval(el._t);
    el.innerHTML = `<div class="ic">${svg("clock")}</div><div><b>صلاة ${np.n}</b><small>${to12(np.today.timings[np.k])} · ${AR(np.today.hijri.day)} ${np.today.hijri.month.ar} ${AR(np.today.hijri.year)}</small></div><span class="cd">${hms(np.secs)}</span>`;
    el._t = setInterval(draw, 1000);
  } catch { el.innerHTML = `<div class="ic">${svg("clock")}</div><div><b>مواقيت الصلاة</b><small>تعذر التحميل. تحقق من الاتصال.</small></div>`; }
}

async function viewPrayer() {
  await getMeta(); V.name = "prayer"; topbar("مواقيت الصلاة", "حسب موقعك · Aladhan", backBtn("#/"));
  const c = prCfg();
  $("#mn").innerHTML = `<div class="pad">
   <div class="card pbig" id="pbig"><div class="empty" style="padding:20px">جارٍ التحميل...</div></div>
   <div class="card" style="margin-top:12px"><div class="form" style="margin:0">
     <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" id="geo">${svg("pin")} استخدم موقعي</button><span class="cap" style="margin:0;align-self:center" id="ploc">${c.lat != null ? "الموقع محدد" : c.city ? esc(c.city) : "لم يُحدد الموقع"}</span></div>
     <label class="full">أو اكتب المدينة والدولة<input id="pc" placeholder="مثال: Tanta, Egypt" dir="ltr" value="${esc(c.city || "")}"></label>
     <label class="full">طريقة الحساب<select id="pm">${PMETHODS.map(([v, t]) => `<option value="${v}" ${v === c.method ? "selected" : ""}>${t}</option>`).join("")}</select></label></div></div>
   <label class="chk" style="margin-inline:0"><input type="checkbox" id="pa" ${c.adhan ? "checked" : ""}> تشغيل الأذان عند دخول الوقت (والموقع مفتوح)</label>
   <label class="chk" style="margin-inline:0"><input type="checkbox" id="pn" ${c.notify ? "checked" : ""}> إشعار عند دخول وقت الصلاة</label>
   <div class="chips"><button class="btn ghost sm" id="pt">${svg("play")} تجربة الأذان</button></div>
   <div class="cap" style="margin-inline:0">الأذان: «Beautiful adhan» بصوت Adam-synagda، رخصة CC0 من ويكيميديا كومنز. الإشعار والأذان يعملان عندما يكون الموقع أو التطبيق المثبّت مفتوحاً. المتصفحات لا تسمح بتشغيل صوت من موقع مغلق.</div>
   ${adSlot("prayer-bottom")}</div>`;
  const redraw = async () => {
    try {
      const np = await nextPrayer(); const box = $("#pbig");
      if (!np) { box.innerHTML = `<div class="empty" style="padding:20px">حدد موقعك لعرض المواقيت.</div>`; return; }
      const t = np.today, now = tzNow(t.tz); let secs = np.secs;
      box.innerHTML = `<div class="hj"><b>${AR(t.hijri.day)} ${t.hijri.month.ar} ${AR(t.hijri.year)} هـ</b><small>${t.hijri.weekday ? t.hijri.weekday.ar : ""} · ${AR(t.greg.day)}/${AR(t.greg.month.number)}/${AR(t.greg.year)}</small></div>
        <div class="nx"><small>الصلاة القادمة</small><b>${np.n}</b><div class="cd2" id="cd2">${hms(secs)}</div></div>
        <div class="plist">${PNAMES.map(([k, n]) => `<div class="pr ${k === np.k ? "on" : ""}"><span>${n}</span><b>${to12(t.timings[k])}</b></div>`).join("")}</div>`;
      clearInterval(box._t); box._t = setInterval(() => { const e = $("#cd2"); if (!e) return clearInterval(box._t); secs--; if (secs < 0) { clearInterval(box._t); redraw(); } else e.textContent = hms(secs); }, 1000);
    } catch { $("#pbig").innerHTML = `<div class="empty" style="padding:20px">تعذر تحميل المواقيت. تحقق من الاتصال أو من اسم المدينة.</div>`; }
  };
  const save = o => { store.set("prayerCfg", Object.assign(prCfg(), o)); };
  $("#geo").onclick = () => {
    if (!navigator.geolocation) return toast("المتصفح لا يدعم تحديد الموقع");
    navigator.geolocation.getCurrentPosition(p => { save({ lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), city: "" }); $("#pc").value = ""; $("#ploc").textContent = "الموقع محدد"; redraw(); schedulePrayer(); }, () => toast("لم يُسمح بتحديد الموقع. اكتب مدينتك."), { timeout: 10000, maximumAge: 3600000 });
  };
  $("#pc").onchange = () => { const v = $("#pc").value.trim(); if (v) { save({ city: v, lat: null, lon: null }); $("#ploc").textContent = v; redraw(); schedulePrayer(); } };
  $("#pm").onchange = () => { save({ method: +$("#pm").value }); redraw(); };
  $("#pa").onchange = () => { save({ adhan: $("#pa").checked }); schedulePrayer(); };
  $("#pn").onchange = async e => { if (e.target.checked) { if (!("Notification" in window) || (await Notification.requestPermission()) !== "granted") { e.target.checked = false; return toast("لم يتم السماح بالإشعارات"); } } save({ notify: e.target.checked }); schedulePrayer(); };
  $("#pt").onclick = () => { if (adhanAudio && !adhanAudio.paused) { adhanAudio.pause(); $("#pt").innerHTML = svg("play") + " تجربة الأذان"; } else { playAdhan().catch(() => toast("تعذر تشغيل الأذان")); $("#pt").innerHTML = svg("pause") + " إيقاف"; } };
  redraw(); renderMini();
}

/* ---------- الأذكار ---------- */
let AZ = null; const getAz = async () => AZ || (AZ = await jget("data/azkar.json"));
async function viewAzkar(set) {
  await getMeta(); const az = await getAz(); V.name = "azkar";
  const h = new Date().getHours(); set = az[set] ? set : (h >= 4 && h < 15 ? "sabah" : h >= 15 && h < 22 ? "sabah" : "sleep");
  const title = set === "sabah" ? (h >= 15 || h < 4 ? "أذكار المساء" : "أذكار الصباح") : az[set].title;
  topbar(title, "من حصن المسلم · اضغط على الذكر لعدّ التكرار", backBtn("#/"));
  const key = todayKey() + ":" + set, st = store.get("azk", {}); if (st.k !== todayKey()) { st.k = todayKey(); st.v = {}; } st.v[set] = st.v[set] || {};
  const left = i => Math.max(0, az[set].items[i].n - (st.v[set][i] || 0));
  const tabs = [["sabah", "الصباح والمساء"], ["after", "بعد الصلاة"], ["sleep", "النوم"], ["wake", "الاستيقاظ"]];
  $("#mn").innerHTML = `<div class="seg" style="margin-top:14px;flex-wrap:wrap">${tabs.map(([k, t]) => `<button data-z="${k}" class="${k === set ? "on" : ""}">${t}</button>`).join("")}</div>
  <div class="cap" id="zp"></div><div class="zlist">${az[set].items.map((x, i) => `<button class="zk ${left(i) === 0 ? "done" : ""}" data-i="${i}"><div class="zt">${esc(x.t)}</div><div class="zn"><span>${left(i) === 0 ? "تم" : "المتبقي"}</span><b>${left(i) === 0 ? "✓" : AR(left(i))}</b></div></button>`).join("")}</div>${adSlot("azkar-bottom")}
  <div class="foot">المصدر: حصن المسلم (hisnmuslim.com)</div>`;
  const prog = () => { const d = az[set].items.filter((_, i) => left(i) === 0).length; $("#zp").textContent = `أتممت ${AR(d)} من ${AR(az[set].items.length)}`; }; prog();
  $$("[data-z]").forEach(b => b.onclick = () => go("#/azkar/" + b.dataset.z));
  $$(".zk").forEach(b => b.onclick = () => {
    const i = +b.dataset.i; if (left(i) === 0) return; st.v[set][i] = (st.v[set][i] || 0) + 1; store.set("azk", st); if (navigator.vibrate) navigator.vibrate(12);
    const n = left(i); b.classList.toggle("done", n === 0); b.querySelector(".zn").innerHTML = `<span>${n === 0 ? "تم" : "المتبقي"}</span><b>${n === 0 ? "✓" : AR(n)}</b>`; prog();
    if (n === 0) { const nx = $$(".zk")[i + 1]; if (nx && !nx.classList.contains("done")) nx.scrollIntoView({ behavior: "smooth", block: "center" }); }
  });
  renderMini();
}

/* ---------- السبحة ---------- */
const TASB = [["سبحان الله", 33], ["الحمد لله", 33], ["الله أكبر", 34], ["لا إله إلا الله", 100], ["أستغفر الله", 100], ["اللهم صلِّ وسلم على نبينا محمد", 100], ["لا حول ولا قوة إلا بالله", 100], ["سبحان الله وبحمده", 100]];
async function viewTasbih() {
  await getMeta(); V.name = "tasbih"; topbar("السبحة", "عدّاد للتسبيح والذكر", backBtn("#/"));
  const st = Object.assign({ i: 0, c: 0, tot: 0, day: todayKey(), dt: 0, target: 33 }, store.get("tasbih", {}));
  if (st.day !== todayKey()) { st.day = todayKey(); st.dt = 0; }
  const save = () => store.set("tasbih", st);
  const draw = () => {
    $("#mn").innerHTML = `<div class="tsb"><div class="chips" style="justify-content:center">${TASB.map(([t, n], k) => `<button class="btn sm ${k === st.i ? "" : "ghost"}" data-k="${k}">${t}</button>`).join("")}</div>
      <div class="tz q">${TASB[st.i][0]}</div>
      <button class="bead" id="bd" aria-label="عدّ"><span id="bc">${AR(st.c)}</span><small>من ${st.target ? AR(st.target) : "∞"}</small></button>
      <div class="tstats"><div><b>${AR(st.dt)}</b><small>اليوم</small></div><div><b>${AR(st.tot)}</b><small>الإجمالي</small></div></div>
      <div class="chips" style="justify-content:center"><select id="tg" style="padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card)">${[[33, "٣٣"], [100, "١٠٠"], [1000, "١٠٠٠"], [0, "بلا حد"]].map(([v, t]) => `<option value="${v}" ${v === st.target ? "selected" : ""}>الهدف: ${t}</option>`).join("")}</select><button class="btn ghost sm" id="rs">تصفير العدّاد</button></div></div>${adSlot("tasbih-bottom")}`;
    $$("[data-k]").forEach(b => b.onclick = () => { st.i = +b.dataset.k; st.c = 0; st.target = TASB[st.i][1]; save(); draw(); });
    $("#tg").onchange = e => { st.target = +e.target.value; save(); draw(); };
    $("#rs").onclick = () => { st.c = 0; save(); draw(); };
    $("#bd").onclick = () => { st.c++; st.tot++; st.dt++; if (navigator.vibrate) navigator.vibrate(st.target && st.c % st.target === 0 ? [40, 40, 40] : 10); if (st.target && st.c > st.target) st.c = 1; save(); $("#bc").textContent = AR(st.c); const r = $(".tstats"); r.innerHTML = `<div><b>${AR(st.dt)}</b><small>اليوم</small></div><div><b>${AR(st.tot)}</b><small>الإجمالي</small></div>`; if (st.target && st.c === st.target) toast("أتممت " + AR(st.target)); };
  };
  draw(); renderMini();
}
setTimeout(schedulePrayer, 3000);
