"use strict";
/* سكينة: التقويم الهجري */
Object.assign(ICON, { cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/>' });
const HM = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
const WD = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const GM = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const OCC = { "1-1": "رأس السنة الهجرية", "10-1": "يوم عاشوراء", "12-3": "المولد النبوي الشريف", "27-7": "ليلة الإسراء والمعراج", "15-8": "ليلة النصف من شعبان", "1-9": "أول رمضان", "27-9": "ليلة القدر (الأرجح)", "1-10": "عيد الفطر", "9-12": "يوم عرفة", "10-12": "عيد الأضحى" };
const hijriFallback = d => { try { const p = Object.fromEntries(new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(d).map(x => [x.type, x.value])); return { d: +p.day, m: +p.month, y: parseInt(p.year) }; } catch { return null; } };
async function monthData(y, m) {
  const key = "cal:" + y + "-" + m, c = store.get("calcache", {});
  if (c[key]) return c[key];
  try {
    const j = await (await fetch(`https://api.aladhan.com/v1/gToHCalendar/${m}/${y}`)).json();
    const out = j.data.map(x => ({ g: +x.gregorian.day, d: +x.hijri.day, m: x.hijri.month.number, y: +x.hijri.year }));
    const ks = Object.keys(c); if (ks.length > 14) delete c[ks[0]]; c[key] = out; store.set("calcache", c); return out;
  } catch {
    const n = new Date(y, m, 0).getDate(), out = [];
    for (let g = 1; g <= n; g++) { const h = hijriFallback(new Date(y, m - 1, g)); if (!h) return null; out.push({ g, d: h.d, m: h.m, y: h.y, approx: true }); }
    return out;
  }
}
async function viewCalendar(arg) {
  await getMeta(); V.name = "calendar"; const now = new Date();
  let [y, m] = (arg || "").split("-").map(Number); if (!y || !m || m < 1 || m > 12) { y = now.getFullYear(); m = now.getMonth() + 1; }
  topbar("التقويم الهجري", "الهجري والميلادي معاً", backBtn("#/"));
  $("#mn").innerHTML = `<div class="pad"><div class="empty">جارٍ التحميل...</div></div>`;
  const data = await monthData(y, m);
  if (!data) { $("#mn").innerHTML = `<div class="empty">تعذر تحميل التقويم.</div>`; return; }
  const first = new Date(y, m - 1, 1).getDay(), today = now.getFullYear() === y && now.getMonth() + 1 === m ? now.getDate() : 0;
  const hs = [...new Set(data.map(x => x.m + "/" + x.y))].map(s => { const [a, b] = s.split("/"); return HM[a - 1] + " " + AR(b); }).join(" · ");
  const pv = m === 1 ? `${y - 1}-12` : `${y}-${m - 1}`, nx = m === 12 ? `${y + 1}-1` : `${y}-${m + 1}`;
  let cells = "";
  for (let i = 0; i < first; i++) cells += `<div class="cc e"></div>`;
  for (const x of data) {
    const o = OCC[x.d + "-" + x.m], white = x.d >= 13 && x.d <= 15, fri = new Date(y, m - 1, x.g).getDay() === 5;
    cells += `<div class="cc ${x.g === today ? "today" : ""} ${o ? "occ" : ""} ${fri ? "fri" : ""}" ${o ? `title="${o}"` : ""}><b>${AR(x.d)}</b><small>${AR(x.g)}</small>${o ? "<i></i>" : white ? '<i class="w"></i>' : ""}</div>`;
  }
  const occs = data.filter(x => OCC[x.d + "-" + x.m]).map(x => `<div class="row"><div class="num">${AR(x.d)}</div><div class="nm"><b>${OCC[x.d + "-" + x.m]}</b><small>${AR(x.d)} ${HM[x.m - 1]} · ${WD[new Date(y, m - 1, x.g).getDay()]} ${AR(x.g)} ${GM[m - 1]}</small></div></div>`).join("");
  const whites = data.filter(x => x.d === 13), wt = whites.length ? `<div class="cap">الأيام البيض (١٣ و١٤ و١٥ من الشهر الهجري) عليها نقطة فضية في الجدول.</div>` : "";
  $("#mn").innerHTML = `<div class="pad calw"><div class="calhead"><a class="circ" href="#/calendar/${nx}" aria-label="الشهر التالي">${svg("left")}</a><div><b>${GM[m - 1]} ${AR(y)}</b><small>${hs}</small></div><a class="circ" href="#/calendar/${pv}" aria-label="الشهر السابق">${svg("right")}</a></div>
   <div class="calgrid">${WD.map(w => `<div class="cw">${w.replace("ال", "")}</div>`).join("")}${cells}</div>
   <div class="cap" style="margin-inline:0">الرقم الكبير هو اليوم الهجري، والصغير هو الميلادي. ${data[0].approx ? "التواريخ تقريبية (بدون اتصال)." : "المصدر: Aladhan (أم القرى)، وقد يختلف يوماً عن رؤية الهلال في بلدك."}</div>${wt}
   <div class="chips" style="margin-top:8px"><a class="btn ghost sm" href="#/calendar">اليوم</a></div>
   ${occs ? `<div class="h" style="margin-inline:0">مناسبات هذا الشهر</div><div class="list" style="margin-inline:0">${occs}</div>` : ""}
   <div class="h" style="margin-inline:0">تحويل تاريخ ميلادي</div>
   <div class="form" style="margin:0"><label class="full">التاريخ الميلادي<input type="date" id="cv" value="${now.toISOString().slice(0, 10)}"></label><div class="full card" id="cvr" style="text-align:center;font-size:19px"></div></div>
   ${adSlot("calendar-bottom")}</div>`;
  const conv = async () => { const v = $("#cv").value; if (!v) return; const [yy, mm, dd] = v.split("-").map(Number); const d = (await monthData(yy, mm)) || []; const x = d.find(z => z.g === dd); $("#cvr").textContent = x ? `${WD[new Date(yy, mm - 1, dd).getDay()]} ${AR(x.d)} ${HM[x.m - 1]} ${AR(x.y)} هـ` : "—"; };
  $("#cv").onchange = conv; conv(); renderMini();
}
