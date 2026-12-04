"use strict";
/* سكينة: الحساب، رفع التلاوات، المراجعة، المجتمع، التذكير، التوجيه */

/* ---------- الحساب ---------- */
async function viewAccount() {
  await getMeta(); V.gok = await googleAvailable(); V.name = "account"; setTab("account"); topbar("حسابي", Auth.s ? esc(Auth.s.user.email) : "سجّل لتحفظ بياناتك على كل أجهزتك");
  const w = wird();
  const settings = `
   <div class="h">الورد والتذكير</div>
   <div class="form">
     <label>الورد اليومي (صفحات)<input id="wg" type="number" min="1" max="60" value="${w.goal}"></label>
     <label>وقت التذكير<input id="wt" type="time" value="${w.time}"></label>
   </div>
   <label class="chk"><input type="checkbox" id="wn" ${w.notify ? "checked" : ""}> تفعيل إشعارات التذكير بالورد والمحفوظ</label>
   <div class="cap" id="wnote">${("Notification" in window) ? "تصل الإشعارات عندما يكون الموقع أو التطبيق المثبّت مفتوحاً في الخلفية." : "هذا المتصفح لا يدعم الإشعارات. سيظهر التذكير داخل الموقع."}</div>
   <div class="h">وضع الإلزام</div>
   <label class="chk"><input type="checkbox" id="iz" ${store.get("ilzam", false) ? "checked" : ""}> تفعيل وضع الإلزام عند فتح الموقع</label>
   <div class="cap">لازم تخلص صفحة مصحف أو دور تسبيح قبل ما تقفل. في تطبيق الأندرويد الوضع ده مفعّل دايماً.</div>
   <div class="h">المظهر</div>
   <label class="chk"><input type="checkbox" id="dk" ${theme === "dark" ? "checked" : ""}> الوضع الليلي</label>`;
  const legal = `<div class="cap" style="margin:14px 0 0"><a href="privacy.html">سياسة الخصوصية</a> · <a href="terms.html">شروط الاستخدام</a></div>`;
  const saveSettings = () => {
    $("#wg").onchange = $("#wt").onchange = () => { const c = wird(); c.goal = clamp(+$("#wg").value || 4, 1, 60); c.time = $("#wt").value || "05:30"; store.set("wird", c); toast("تم الحفظ"); };
    $("#dk").onchange = () => toggleTheme();
    const iz = $("#iz"); if (iz) iz.onchange = () => { store.set("ilzam", iz.checked); toast(iz.checked ? "هيتفعّل مع الفتح الجاي" : "اتقفل"); };
    $("#wn").onchange = async e => {
      const c = wird();
      if (e.target.checked) {
        if (!("Notification" in window)) { e.target.checked = false; return toast("المتصفح لا يدعم الإشعارات"); }
        const p = await Notification.requestPermission();
        if (p !== "granted") { e.target.checked = false; return toast("لم يتم السماح بالإشعارات"); }
        c.notify = true; store.set("wird", c); notifyNow("سكينة", "تم تفعيل التذكير. سنذكرك بوردك كل يوم."); 
      } else { c.notify = false; store.set("wird", c); }
    };
  };
  if (Auth.s) {
    const adm = await isAdmin();
    $("#mn").innerHTML = `<div class="pad"><div class="card prof"><div class="avatar big">${esc(userName().charAt(0).toUpperCase())}</div><div><b>${esc(userName())}</b><small>${esc(Auth.s.user.email)}</small></div></div>
      <div class="chips"><a class="btn ghost" href="#/upload">${svg("mic")} ارفع تلاوة</a>${adm ? `<a class="btn" href="#/admin">${svg("shield")} مراجعة التلاوات</a>` : ""}<button class="btn ghost" id="so">تسجيل الخروج</button></div>
      <div class="cap" style="margin-left:0">تُحفظ علاماتك وقوائمك ومحفوظك وورديتك على حسابك وتظهر على كل أجهزتك.</div></div>${settings}${legal}${legal}${adSlot("account-bottom")}`;
    $("#so").onclick = async () => { await signOut(); toast("تم تسجيل الخروج"); viewAccount(); };
  } else {
    const mode = V.authMode || "in";
    $("#mn").innerHTML = `<div class="pad"><div class="card authc">
      ${V.gok ? `<button class="gbtn" id="gsi" type="button"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>المتابعة بحساب جوجل</button><div class="or"><span>أو بالبريد</span></div>` : ""}
      <div class="seg" style="margin:0 0 14px"><button data-m="in" class="${mode === "in" ? "on" : ""}">تسجيل الدخول</button><button data-m="up" class="${mode === "up" ? "on" : ""}">حساب جديد</button></div>
      <form id="af" class="form" style="margin:0;grid-template-columns:1fr">
        ${mode === "up" ? `<label>الاسم<input id="an" autocomplete="name" maxlength="40" required></label>` : ""}
        <label>البريد الإلكتروني<input id="ae" type="email" autocomplete="email" dir="ltr" required></label>
        <label>كلمة المرور<input id="ap" type="password" autocomplete="${mode === "up" ? "new-password" : "current-password"}" minlength="6" dir="ltr" required></label>
        <div class="err" id="aerr" hidden></div>
        <button class="btn" type="submit" id="ago">${mode === "up" ? "إنشاء الحساب" : "دخول"}</button>
      </form></div></div>${settings}`;
    if ($("#gsi")) $("#gsi").onclick = googleSignIn;
    $$(".authc .seg button").forEach(b => b.onclick = () => { V.authMode = b.dataset.m; viewAccount(); });
    $("#af").onsubmit = async ev => {
      ev.preventDefault(); const er = $("#aerr"); er.hidden = true; $("#ago").disabled = true;
      try { if (mode === "up") await signUp($("#ae").value.trim(), $("#ap").value, $("#an").value.trim()); else await signIn($("#ae").value.trim(), $("#ap").value); toast("أهلاً " + userName()); viewAccount(); }
      catch (e) { er.textContent = authErr(e); er.hidden = false; $("#ago").disabled = false; }
    };
  }
  saveSettings(); renderMini();
}

/* ---------- التلاوات المجتمعية ---------- */
const commURL = p => `${SB.url}/storage/v1/object/public/sk-approved/${p}`;
async function viewCommunity() {
  await getMeta(); V.name = "community"; setTab("library"); topbar("تلاوات المجتمع", "تسجيلات رفعها مستمعون وراجعها فريق سكينة", backBtn("#/library"));
  $("#mn").innerHTML = `<div class="pad"><div class="form" style="margin:0"><label class="full">السورة<select id="cf"><option value="0">كل السور</option>${META.surahs.map(s => `<option value="${s.n}">${AR(s.n)}. ${s.ar}</option>`).join("")}</select></label></div></div><div id="cl"><div class="empty">جارٍ التحميل...</div></div>${adSlot("community-bottom")}
  <div class="pad"><a class="btn" href="#/upload">${svg("mic")} ارفع تلاوتك</a></div>`;
  const load = async () => {
    const s = +$("#cf").value; $("#cl").innerHTML = `<div class="empty">جارٍ التحميل...</div>`;
    try {
      const rows = await sbf(`/rest/v1/sk_recitations?select=id,surah,from_ayah,to_ayah,reciter_name,note,approved_path,created_at&status=eq.approved${s ? "&surah=eq." + s : ""}&order=created_at.desc&limit=100`, { token: null });
      $("#cl").innerHTML = rows.length ? rows.map(r => `<div class="res"><div class="m"><b>سورة ${sName(r.surah).ar}</b><span>آية ${AR(r.from_ayah)} إلى ${AR(r.to_ayah)}</span></div><div style="font-size:16px;font-weight:600">${esc(r.reciter_name)}</div>${r.note ? `<div class="cap" style="margin:2px 0">${esc(r.note)}</div>` : ""}<audio controls preload="none" src="${commURL(r.approved_path)}" style="width:100%;margin-top:8px"></audio></div>`).join("") : `<div class="empty">لا توجد تلاوات مقبولة هنا بعد.</div>`;
      $$("#cl audio").forEach(a => a.addEventListener("play", () => { stopAll(); $$("#cl audio").forEach(o => o !== a && o.pause()); }));
    } catch { $("#cl").innerHTML = `<div class="empty">تعذر تحميل التلاوات. تحقق من الاتصال.</div>`; }
  };
  $("#cf").onchange = load; load(); renderMini();
}

/* ---------- رفع تلاوة ---------- */
const UP = { blob: null, mime: "", dur: 0, source: "", rec: null, stream: null, t0: 0, tick: null };
const EXT = { "audio/webm": "webm", "video/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/m4a": "m4a", "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/wav": "wav", "audio/x-wav": "wav", "audio/aac": "aac", "audio/opus": "ogg" };
const MAXB = 8 * 1024 * 1024, MAXS = 600;
const fmtT = s => AR(String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0"));
async function viewUpload() {
  await getMeta(); V.name = "upload"; setTab("library"); topbar("ارفع تلاوتك", "تظهر للناس بعد موافقة المراجع", backBtn("#/library"));
  if (!Auth.s) { $("#mn").innerHTML = `<div class="empty">سجّل الدخول أولاً حتى تستطيع رفع تلاوة.<br><br><a class="btn" href="#/account">تسجيل الدخول</a></div>`; renderMini(); return; }
  UP.blob = null;
  const c = P.cfg;
  $("#mn").innerHTML = `<div class="pad">
   <div class="card"><div class="form" style="margin:0">
     <label class="full">اسم القارئ كما يظهر للناس<input id="un" maxlength="80" value="${esc(userName())}"></label>
     <label class="full">السورة<select id="us">${META.surahs.map(s => `<option value="${s.n}" ${s.n === c.s ? "selected" : ""}>${AR(s.n)}. ${s.ar}</option>`).join("")}</select></label>
     <label>من آية<input id="uf" type="number" min="1" value="1"></label>
     <label>إلى آية<input id="ut" type="number" min="1" value="${Math.min(sName(c.s).v, 7)}"></label>
     <label class="full">ملاحظة (اختياري)<input id="uo" maxlength="300" placeholder="مثال: رواية حفص عن عاصم"></label>
   </div></div>
   <div class="card" style="margin-top:12px"><div class="seg" style="margin:0 0 12px"><button data-u="mic" class="on">تسجيل بالميكروفون</button><button data-u="file">رفع ملف صوت</button></div>
     <div id="upmic"><div class="recbox"><button class="recbtn" id="rb" aria-label="تسجيل">${svg("mic")}</button><div><b id="rs2">اضغط للبدء</b><small id="rt" style="display:block;color:var(--muted)">الحد الأقصى ${fmtT(MAXS)}</small></div></div></div>
     <div id="upfile" hidden><input type="file" id="fi" accept="audio/*"><div class="cap" style="margin:6px 0 0">حتى ٨ ميجابايت. mp3 أو m4a أو wav أو ogg أو webm.</div></div>
     <audio id="pv" controls hidden style="width:100%;margin-top:12px"></audio>
   </div>
   <div class="err" id="uerr" hidden></div>
   <button class="btn" id="ugo" style="width:100%;margin-top:14px" disabled>إرسال للمراجعة</button>
   <div class="cap" style="margin:8px 0">لن تظهر تلاوتك للناس إلا بعد أن يسمعها المراجع ويقبلها. ارفع تلاوتك أنت، ولا ترفع تسجيلات لغيرك بلا إذن.</div>
   <div class="h" style="margin-inline:0">تلاواتي المرسلة</div><div id="mine"><div class="empty" style="padding:14px">جارٍ التحميل...</div></div></div>`;
  const ck = () => { $("#ugo").disabled = !UP.blob; };
  const setBlob = (b, mime, src, dur) => { UP.blob = b; UP.mime = mime; UP.source = src; UP.dur = dur; const pv = $("#pv"); pv.hidden = false; pv.src = URL.createObjectURL(b); ck(); };
  $$(".card .seg button[data-u]").forEach(b => b.onclick = () => { $$(".card .seg button[data-u]").forEach(x => x.classList.toggle("on", x === b)); $("#upmic").hidden = b.dataset.u !== "mic"; $("#upfile").hidden = b.dataset.u !== "file"; });
  $("#us").onchange = () => { $("#ut").value = Math.min(sName(+$("#us").value).v, 7); $("#uf").value = 1; };
  // mic
  const stop = () => { if (UP.rec && UP.rec.state !== "inactive") UP.rec.stop(); };
  $("#rb").onclick = async () => {
    if (UP.rec && UP.rec.state === "recording") return stop();
    if (!navigator.mediaDevices || !window.MediaRecorder) return showUpErr("هذا المتصفح لا يدعم التسجيل. ارفع ملفاً بدلاً من ذلك.");
    try {
      UP.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch { return showUpErr("لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات المتصفح."); }
    const mt = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"].find(t => MediaRecorder.isTypeSupported(t)) || "";
    const chunks = []; UP.rec = new MediaRecorder(UP.stream, mt ? { mimeType: mt, audioBitsPerSecond: 48000 } : {});
    UP.rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    UP.rec.onstop = () => {
      clearInterval(UP.tick); UP.stream.getTracks().forEach(t => t.stop()); $("#rb").classList.remove("on");
      const mime = (UP.rec.mimeType || mt || "audio/webm").split(";")[0]; const b = new Blob(chunks, { type: mime }); const d = (Date.now() - UP.t0) / 1000;
      $("#rs2").textContent = "تم التسجيل. استمع ثم أرسله."; if (b.size > MAXB) return showUpErr("التسجيل أكبر من ٨ ميجابايت. اختصره.");
      setBlob(b, mime, "mic", d);
    };
    UP.t0 = Date.now(); UP.rec.start(1000); $("#rb").classList.add("on"); $("#rs2").textContent = "جارٍ التسجيل... اضغط للإيقاف"; hideUpErr();
    UP.tick = setInterval(() => { const s = (Date.now() - UP.t0) / 1000; $("#rt").textContent = fmtT(s) + " / " + fmtT(MAXS); if (s >= MAXS) stop(); }, 500);
  };
  // file
  $("#fi").onchange = e => {
    const f = e.target.files[0]; if (!f) return; hideUpErr();
    const mime = (f.type || "").split(";")[0];
    if (!EXT[mime]) return showUpErr("نوع الملف غير مدعوم. استخدم mp3 أو m4a أو wav أو ogg أو webm.");
    if (f.size > MAXB) return showUpErr("حجم الملف أكبر من ٨ ميجابايت.");
    const a = new Audio(); a.preload = "metadata"; a.src = URL.createObjectURL(f);
    a.onloadedmetadata = () => { const d = isFinite(a.duration) ? a.duration : 0; if (d > MAXS + 5) return showUpErr("المقطع أطول من ١٠ دقائق."); setBlob(f, mime, "file", d); };
    a.onerror = () => showUpErr("تعذر قراءة الملف الصوتي.");
  };
  $("#ugo").onclick = async () => {
    hideUpErr(); const s = +$("#us").value, v = sName(s).v; const f = clamp(+$("#uf").value || 1, 1, v), t = clamp(+$("#ut").value || f, f, v); const name = $("#un").value.trim();
    if (name.length < 2) return showUpErr("اكتب اسم القارئ.");
    if (!UP.blob) return; $("#ugo").disabled = true; $("#ugo").textContent = "جارٍ الإرسال...";
    try {
      const tk = await accessToken(); if (!tk) throw new Error("login");
      const ext = EXT[UP.mime] || "webm", uid = Auth.s.user.id, path = `${uid}/${crypto.randomUUID()}.${ext}`;
      const r = await fetch(`${SB.url}/storage/v1/object/sk-pending/${path}`, { method: "POST", headers: { apikey: SB.key, Authorization: "Bearer " + tk, "Content-Type": UP.mime, "x-upsert": "false" }, body: UP.blob });
      if (!r.ok) throw new Error("upload " + r.status + " " + await r.text());
      await sbf("/rest/v1/sk_recitations", { method: "POST", headers: { Prefer: "return=minimal" }, body: { surah: s, from_ayah: f, to_ayah: t, reciter_name: name, note: $("#uo").value.trim() || null, source: UP.source, mime: UP.mime, size_bytes: UP.blob.size, duration_s: UP.dur ? Math.round(UP.dur * 10) / 10 : null, pending_path: path } });
      UP.blob = null; $("#pv").hidden = true; $("#rs2").textContent = "اضغط للبدء"; toast("تم الإرسال. ستظهر بعد المراجعة."); loadMine();
    } catch (e) { const m = String(e.message); showUpErr(/rate_limited/.test(m) ? "أرسلت عدداً كبيراً في وقت قصير. حاول بعد ساعة." : /too_many_pending/.test(m) ? "لديك تلاوات كثيرة قيد المراجعة. انتظر مراجعتها." : /queue_full/.test(m) ? "طابور المراجعة ممتلئ حالياً. حاول لاحقاً." : "تعذر الإرسال. تحقق من الاتصال وأعد المحاولة."); }
    $("#ugo").textContent = "إرسال للمراجعة"; ck();
  };
  const loadMine = async () => {
    try {
      const rows = await sbf(`/rest/v1/sk_recitations?select=id,surah,from_ayah,to_ayah,status,reject_reason,created_at&uploader=eq.${Auth.s.user.id}&order=created_at.desc&limit=30`);
      const lab = { pending: "قيد المراجعة", approved: "مقبولة", rejected: "مرفوضة" };
      $("#mine").innerHTML = rows.length ? rows.map(r => `<div class="res"><div class="m"><b>سورة ${sName(r.surah).ar}</b><span>آية ${AR(r.from_ayah)} إلى ${AR(r.to_ayah)}</span><span class="pill ${r.status}">${lab[r.status]}</span></div>${r.reject_reason ? `<div class="cap" style="margin:4px 0">السبب: ${esc(r.reject_reason)}</div>` : ""}</div>`).join("") : `<div class="cap">لم ترسل شيئاً بعد.</div>`;
    } catch { $("#mine").innerHTML = ""; }
  };
  loadMine(); renderMini();
}
const showUpErr = m => { const e = $("#uerr"); e.textContent = m; e.hidden = false; };
const hideUpErr = () => { const e = $("#uerr"); if (e) e.hidden = true; };

/* ---------- لوحة المراجعة ---------- */
async function viewAdmin() {
  await getMeta(); V.name = "admin"; setTab("account"); topbar("مراجعة التلاوات", "للمشرف فقط", backBtn("#/account"));
  if (!Auth.s) { $("#mn").innerHTML = `<div class="empty">سجّل الدخول بحساب المشرف.<br><br><a class="btn" href="#/account">تسجيل الدخول</a></div>`; return; }
  if (!(await isAdmin())) { $("#mn").innerHTML = `<div class="empty">هذا الحساب ليس مشرفاً.</div>`; return; }
  const tab = V.adTab || "pending";
  $("#mn").innerHTML = `<div class="seg" style="margin-top:14px"><button data-a="pending" class="${tab === "pending" ? "on" : ""}">قيد المراجعة</button><button data-a="approved" class="${tab === "approved" ? "on" : ""}">المقبولة</button><button data-a="rejected" class="${tab === "rejected" ? "on" : ""}">المرفوضة</button></div><div id="aq"><div class="empty">جارٍ التحميل...</div></div>`;
  $$(".seg button[data-a]").forEach(b => b.onclick = () => { V.adTab = b.dataset.a; viewAdmin(); });
  let rows;
  try { rows = await sbf(`/rest/v1/sk_recitations?select=id,surah,from_ayah,to_ayah,reciter_name,note,source,mime,size_bytes,duration_s,pending_path,approved_path,status,reject_reason,created_at,uploader_email&status=eq.${tab}&order=created_at.${tab === "pending" ? "asc" : "desc"}&limit=60`); } catch { $("#aq").innerHTML = `<div class="empty">تعذر تحميل الطابور.</div>`; return; }
  if (!rows.length) { $("#aq").innerHTML = `<div class="empty">${tab === "pending" ? "لا توجد تلاوات تنتظر المراجعة." : "لا يوجد شيء هنا."}</div>`; return; }
  const tk = await accessToken();
  const cards = await Promise.all(rows.map(async r => {
    let src = "";
    if (r.status === "pending") { try { const j = await sbf(`/storage/v1/object/sign/sk-pending/${r.pending_path}`, { method: "POST", body: { expiresIn: 1800 } }); src = SB.url + "/storage/v1" + j.signedURL; } catch {} }
    else if (r.approved_path) src = commURL(r.approved_path);
    return `<div class="res adm" data-id="${r.id}"><div class="m"><b>سورة ${sName(r.surah).ar}</b><span>آية ${AR(r.from_ayah)} إلى ${AR(r.to_ayah)}</span><span>${r.duration_s ? fmtT(r.duration_s) : ""}</span></div>
      <div style="font-weight:600;font-size:16px">${esc(r.reciter_name)}</div>
      <div class="cap" style="margin:2px 0">${esc(r.uploader_email || "")} · ${r.source === "mic" ? "تسجيل مباشر" : "ملف مرفوع"} · ${new Date(r.created_at).toLocaleString("ar-EG")}</div>
      ${r.note ? `<div class="cap" style="margin:2px 0">ملاحظة: ${esc(r.note)}</div>` : ""}${r.reject_reason ? `<div class="cap" style="margin:2px 0">سبب الرفض: ${esc(r.reject_reason)}</div>` : ""}
      ${src ? `<audio controls preload="none" src="${src}" style="width:100%;margin-top:8px"></audio>` : `<div class="cap">تعذر تحميل الصوت</div>`}
      <div class="a">${r.status === "pending" ? `<button class="btn sm" data-ok="${r.id}">${svg("check")} قبول</button><button class="btn sm ghost" data-no="${r.id}" style="color:var(--danger)">${svg("x")} رفض</button>` : r.status === "approved" ? `<button class="btn sm ghost" data-no="${r.id}" style="color:var(--danger)">سحب من النشر</button>` : ""}</div></div>`;
  }));
  $("#aq").innerHTML = cards.join("");
  const byId = id => rows.find(r => r.id === id);
  $$("[data-ok]").forEach(b => b.onclick = async () => {
    const r = byId(b.dataset.ok); b.disabled = true; const key = r.pending_path.split("/").pop();
    try {
      await sbf("/storage/v1/object/copy", { method: "POST", body: { bucketId: "sk-pending", sourceKey: r.pending_path, destinationBucket: "sk-approved", destinationKey: key } });
      await sbf(`/rest/v1/sk_recitations?id=eq.${r.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: { status: "approved", approved_path: key, reviewed_at: new Date().toISOString(), reviewed_by: Auth.s.user.id } });
      try { await sbf(`/storage/v1/object/sk-pending/${r.pending_path}`, { method: "DELETE" }); } catch {}
      toast("تم القبول والنشر"); viewAdmin();
    } catch (e) { b.disabled = false; toast("تعذر القبول: " + String(e.message).slice(0, 80)); }
  });
  $$("[data-no]").forEach(b => b.onclick = () => rejectSheet(byId(b.dataset.no)));
}
function rejectSheet(r) {
  const reasons = ["الصوت غير واضح أو فيه ضجيج", "أخطاء في التلاوة", "مخالف أو غير مناسب", "تسجيل لقارئ آخر دون إذن", "مكرر"];
  pickSheet(r.status === "approved" ? "سحب التلاوة من النشر" : "رفض التلاوة", `<div class="form" style="margin:10px 0;grid-template-columns:1fr"><label>السبب<select id="rr">${reasons.map(x => `<option>${x}</option>`).join("")}<option value="">سبب آخر...</option></select></label><label id="rl" hidden>اكتب السبب<input id="ro" maxlength="200"></label></div><button class="btn" id="rok" style="width:100%;background:var(--danger)">تأكيد</button>`);
  $("#rr").onchange = () => { $("#rl").hidden = $("#rr").value !== ""; };
  $("#rok").onclick = async () => {
    const reason = $("#rr").value || $("#ro").value.trim(); if (!reason) return toast("اكتب السبب");
    try {
      await sbf(`/rest/v1/sk_recitations?id=eq.${r.id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: { status: "rejected", reject_reason: reason, approved_path: null, reviewed_at: new Date().toISOString(), reviewed_by: Auth.s.user.id } });
      try { if (r.status === "approved") await sbf(`/storage/v1/object/sk-approved/${r.approved_path}`, { method: "DELETE" }); else await sbf(`/storage/v1/object/sk-pending/${r.pending_path}`, { method: "DELETE" }); } catch {}
      closeSheet(); toast("تم الرفض"); viewAdmin();
    } catch { toast("تعذر الرفض"); }
  };
}

/* ---------- المشغل: إضافات ---------- */
const _viewPlayer = viewPlayer;
viewPlayer = async function () {
  await _viewPlayer();
  const c = P.cfg, host = $("#mn"); if (!host || V.name !== "player") return;
  const add = document.createElement("div");
  add.innerHTML = `<div class="chips" style="margin:14px"><button class="btn ghost sm" id="atl">${svg("plus")} أضف هذا المقطع إلى قائمة تشغيل</button><a class="btn ghost sm" href="#/reciter/${Math.max(0, RECITERS.findIndex(r => r[0] === c.rec))}">صفحة القارئ</a></div>
   ${adSlot("player-bottom")}<div class="h">تلاوات المجتمع لهذه السورة</div><div id="pcm"><div class="cap">جارٍ التحميل...</div></div>`;
  host.appendChild(add);
  $("#atl").onclick = () => addToListSheet({ s: c.s, from: c.from, to: c.to, rec: c.rec });
  try {
    const rows = await sbf(`/rest/v1/sk_recitations?select=id,from_ayah,to_ayah,reciter_name,approved_path&status=eq.approved&surah=eq.${c.s}&order=created_at.desc&limit=10`, { token: null });
    $("#pcm").innerHTML = rows.length ? rows.map(r => `<div class="res"><div class="m"><b>${esc(r.reciter_name)}</b><span>آية ${AR(r.from_ayah)} إلى ${AR(r.to_ayah)}</span></div><audio controls preload="none" src="${commURL(r.approved_path)}" style="width:100%"></audio></div>`).join("") : `<div class="cap">لا توجد تلاوات مجتمعية لهذه السورة بعد.</div>`;
    $$("#pcm audio").forEach(a => a.addEventListener("play", () => stopAll()));
  } catch { const e = $("#pcm"); if (e) e.innerHTML = ""; }
};

/* ---------- الإشعارات المحلية ---------- */
async function notifyNow(title, body) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return false;
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) await reg.showNotification(title, { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "sakina-" + title, lang: "ar", dir: "rtl" });
    else new Notification(title, { body, icon: "icons/icon-192.png" });
    return true;
  } catch { return false; }
}
function checkReminders() {
  const w = wird(); if (!w.notify) return;
  const now = new Date(), [h, m] = (w.time || "05:30").split(":").map(Number);
  if (now.getHours() * 60 + now.getMinutes() < h * 60 + m || w.lastNotified === todayKey()) return;
  if (readToday() >= w.goal) { w.lastNotified = todayKey(); store.set("wird", w); return; }
  const hf = hifzToday();
  notifyNow("وردك اليوم", (readToday() ? `قرأت ${AR(readToday())} من ${AR(w.goal)} صفحة. ` : `وردك ${AR(w.goal)} صفحة. `) + (hf ? `وراجع محفوظك: سورة ${sName(hf.s).ar}. ` : "") + cheerToday()).then(ok => { if (ok) { w.lastNotified = todayKey(); store.set("wird", w); } });
}
setInterval(checkReminders, 60000); document.addEventListener("visibilitychange", () => { if (!document.hidden) checkReminders(); });

/* ---------- التوجيه ---------- */
function setTab() {}
async function route() {
  closeSheet();
  if (!$("#mn")) shell();
  const h = location.hash.replace(/^#/, "") || "/"; const [path, qs] = h.split("?"); const seg = path.split("/").filter(Boolean);
  try {
    if (!seg.length) await viewHome();
    else if (seg[0] === "mushaf") await viewMushaf(seg[1]);
    else if (seg[0] === "ayah") await viewAyah(seg[1], seg[2]);
    else if (seg[0] === "player") await viewPlayer();
    else if (seg[0] === "search") await viewSearch(new URLSearchParams(qs || "").get("q") || "");
    else if (seg[0] === "bookmarks") await viewBookmarks();
    else if (seg[0] === "library") await viewLibrary();
    else if (seg[0] === "account") await viewAccount();
    else if (seg[0] === "community") await viewCommunity();
    else if (seg[0] === "upload") await viewUpload();
    else if (seg[0] === "admin") await viewAdmin();
    else if (seg[0] === "reciter") await viewReciter(seg[1]);
    else if (seg[0] === "playlist") await viewPlaylist(seg[1]);
    else if (seg[0] === "prayer") await viewPrayer();
    else if (seg[0] === "azkar") await viewAzkar(seg[1]);
    else if (seg[0] === "calendar") await viewCalendar(seg[1]);
    else if (seg[0] === "tasbih") await viewTasbih();
    else await viewHome();
  } catch (e) { console.error(e); $("#mn").innerHTML = `<div class="empty">تعذر تحميل هذه الشاشة. تحقق من الاتصال ثم أعد المحاولة.</div>`; }
  syncNavActive(seg[0] || "home"); renderSideUser();
}
function syncNavActive(r) {
  const m = { "": "home", mushaf: "mushaf", ayah: "mushaf", search: "search", library: "library", playlist: "library", reciter: "library", account: "account", admin: "account", player: "player", community: "community", upload: "upload", bookmarks: "bm", prayer: "prayer", azkar: "azkar", tasbih: "tasbih", calendar: "calendar", home: "home" };
  const t = m[r] ?? "home"; $$("nav.tabs a").forEach(a => a.classList.toggle("on", a.dataset.t === t));
  const act = $("nav.tabs a.on"); if (!act) { /* على الجوال: الشاشات الفرعية تتبع المكتبة */ const fb = ["player", "community", "upload", "bm", "prayer", "azkar", "tasbih", "calendar"].includes(t) ? "library" : null; if (fb) $(`nav.tabs a[data-t=${fb}]`).classList.add("on"); }
}
window.addEventListener("hashchange", route);
let _gok;
async function googleAvailable() { if (_gok !== undefined) return _gok; try { const j = await (await fetch(SB.url + "/auth/v1/settings", { headers: { apikey: SB.key } })).json(); _gok = !!(j.external && j.external.google); } catch { _gok = false; } return _gok; }
function googleSignIn() {
  const back = (window.Android && Android.version) ? "sakina://auth" : location.origin + location.pathname;
  const url = SB.url + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(back);
  if (window.Android && Android.googleSignIn) { Android.googleSignIn(url); return; }
  location.href = url;
}
async function oauthReturn() {
  const h = location.hash; if (!/^#(access_token|error)=/.test(h) && !/error_description=/.test(h)) return;
  const q = new URLSearchParams(h.slice(1));
  history.replaceState(null, "", location.pathname + "#/account");
  if (q.get("access_token")) {
    try { const u = await sbf("/auth/v1/user", { token: q.get("access_token") }); setSession({ access_token: q.get("access_token"), refresh_token: q.get("refresh_token"), expires_in: +q.get("expires_in") || 3600, user: u }); await pullData(); setTimeout(() => toast("أهلاً " + userName()), 600); } catch { setTimeout(() => toast("تعذر إكمال تسجيل الدخول بجوجل"), 600); }
  } else setTimeout(() => toast("تعذر إكمال تسجيل الدخول بجوجل"), 600);
}
(async () => {
  if (Auth.s) { try { await accessToken(); if (Auth.s) pullData().then(() => { if (V.name === "home") viewHome(); }); } catch {} }
  await oauthReturn();
  route();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  setTimeout(checkReminders, 4000);
})();
