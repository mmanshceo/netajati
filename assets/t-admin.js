// لوحة الإدارة (لصاحب المنصة فقط): العملاء · الاشتراكات والأرباح · الشهرة · الأمان
// كل الدوال a_* تفحص في الخادم أن المتصل صاحب المنصة؛ ما هنا عرض فقط
(function () {
  const { esc, toast, confirmSheet } = U, S = T.S;
  const nf = (v) => Number(v || 0).toLocaleString("ar-JO");
  const jd = (v) => Number(v || 0).toLocaleString("ar-JO", { maximumFractionDigits: 2 });
  const day = (d) => (d ? new Date(d).toLocaleDateString("ar-JO", { day: "numeric", month: "short", year: "numeric" }) : "—");
  const ROLE = { teacher: ["معلّم", "gold"], student: ["طالب", "open"], parent: ["ولي أمر", ""] };
  const rolePill = (r) => { const x = ROLE[r] || ["—", ""]; return `<span class="pill ${x[1]}">${x[0]}</span>`; };
  const kp = (v, t, s) => `<div class="kp"><b class="num">${v}</b><span>${t}</span>${s ? `<small>${s}</small>` : ""}</div>`;
  // إذا تغيّر الحساب المفتوح في المتصفح (دخلت بحساب آخر في تبويب ثانٍ) لا نكمل بلوحة الإدارة
  async function notOwnerNow() { try { const r = await T.sb.rpc("my_account"); return !(r.data && r.data.owner); } catch (e) { return false; } }
  async function call(fn, args) { const r = await T.rpc(fn, args);
    if (!r || r.ok === false) {
      if (r && r.error === "غير مسموح." && (await notOwnerNow())) { toast("أنت داخل الآن بحساب آخر — ارجع لحساب الإدارة", true); setTimeout(() => location.replace("hub.html"), 1500); }
      throw new Error((r && r.error) || "غير مسموح."); }
    return r; }
  let firstUid = null;
  T.sb.auth.getSession().then(({ data }) => { firstUid = data.session && data.session.user ? data.session.user.id : null; });
  window.addEventListener("storage", (e) => { if (e.key && /^sb-.*-auth-token/.test(e.key)) T.sb.auth.getSession().then(({ data }) => {
    const u = data.session && data.session.user ? data.session.user.id : null; if (firstUid && u !== firstUid) location.reload(); }); });
  const fail = (el, e) => (el.innerHTML = T.empty("lock", "تعذّر التحميل", esc(e.message)));
  const norm = (t) => String(t || "").replace(/[ًٌٍَُِّْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();

  // تصدير Excel (النسخة الاحتياطية موزّعة: العملاء من قسم العملاء، والطلبات والأرباح من قسم الاشتراكات)
  async function excel(name, head, rows, widths) {
    try { await T.loadScript(T.XLSX_URL); const X = window.XLSX;
      const ws = X.utils.aoa_to_sheet([head].concat(rows)); ws["!cols"] = widths.map((w) => ({ wch: w })); ws["!views"] = [{ RTL: true }];
      const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; X.utils.book_append_sheet(wb, ws, name.slice(0, 30));
      X.writeFile(wb, name + " - " + new Date().toISOString().slice(0, 10) + ".xlsx"); toast("نُزّل ملف Excel"); }
    catch (e) { toast("تعذّر إنشاء الملف", true); }
  }
  const dt = (d) => (d ? new Date(d).toLocaleString("en-GB") : "");
  // مفتاح تنبيه بالإيميل داخل القسم الخاص به (طلبات جديدة في الاشتراكات، حظر تلقائي في الأمان)
  async function alertToggle(el, key, label, boxId) {
    const box = el.querySelector(boxId || "#alertBox"); if (!box) return;
    let st; try { st = await call("a_settings_get"); } catch (e) { box.remove(); return; }
    const on = (st.cfg.alerts || {})[key] !== false;
    box.innerHTML = `<div class="row sp wrap" style="gap:10px"><div><h3 style="font-size:16px">${ic("mail", "sm")} ${label}</h3>
        <p class="tiny" style="margin-top:4px">${st.resend_ready ? "يصل الإيميل إلى <b dir=\"ltr\">" + esc(st.owner_email || "") + "</b>." : 'التنبيهات تحتاج إعدادًا مرة واحدة من <a href="#settings">الإعدادات ← تنبيهات الإيميل</a>.'}</p></div>
      <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" data-alt ${on ? "checked" : ""} style="width:22px;height:22px"><b>${on ? "مفعّل" : "متوقف"}</b></label></div>`;
    box.querySelector("[data-alt]").onchange = async (e) => { const a = Object.assign({}, st.cfg.alerts || {}); a[key] = e.target.checked;
      try { await call("a_settings_set", { p: { alerts: a } }); toast(e.target.checked ? "التنبيه مفعّل" : "التنبيه متوقف"); T.route(); } catch (x) { toast(x.message, true); } };
  }

  // نبضة: النظام يعرف أنك فاتح المنصة، فلا يحظر تلقائيًّا وأنت موجود — القرار لك
  function beat() { if (!document.hidden) T.rpc("a_heartbeat").catch(() => {}); }
  setTimeout(beat, 1500); setInterval(beat, 60000);
  document.addEventListener("visibilitychange", beat);

  // ===================== العملاء =====================
  const CF = { q: "", role: "all", sub: "all" };
  // تغيير صفوف أي حساب، ومواد المعلّم: لصاحب المنصة فقط (المستخدم لا يقدر يغيّرها بنفسه)
  // تصحيح اسم المعلّم ومدرسته (هما ما يظهر على سجلاته واختباراته إجباريًّا)
  let SCH = null;
  // قبل التغيير يعرف صاحب المنصة إن كان المعلم أخذ ملفاته: طلب «صحّح اسمي» بعد التنزيل قد يكون نسخة لزميله
  const filesN = (n) => (n === 1 ? "ملفًا كاملًا واحدًا" : n === 2 ? "ملفين كاملين" : nf(n) + (n <= 10 ? " ملفات كاملة" : " ملفًا كاملًا"));
  const used = (x, t) => (x.dl ? `<p class="tiny" style="margin:0 0 12px;line-height:1.9"><span class="pill warn">انتبه</span> فتح أو نزّل ${filesN(x.dl)} ${t[0]}، آخرها ${day(x.dl_at)}. ${t[1]}</p>` : "");
  async function identitySheet(x) {
    if (!SCH) { try { SCH = await (await fetch("assets/data/schools.json?v=1")).json(); } catch (e) { return toast("تعذّر تحميل قائمة المدارس", true); } }
    const b = U.openSheet(`<h3>${ic("user", "sm")} اسم ومدرسة ${esc(x.name)}</h3><p class="tiny" style="margin:4px 0 10px">تظهر على كل ملفاته وسجلاته واختباراته.</p>${used(x, ["بالاسم الحالي", "إذا غيّرت الاسم بينزّلها من جديد بالاسم الثاني."])}
      <label class="field"><span>الاسم الكامل</span><input class="input" id="idN" maxlength="60" value="${esc(x.name)}"></label>
      <label class="field" style="margin-top:10px"><span>المديرية</span><select class="input" id="idD">${SCH.d.map((d) => `<option ${d === x.directorate ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>
      <label class="field" style="margin-top:10px"><span>المدرسة</span><input class="input" id="idS" maxlength="120" value="${esc(x.school || "")}" autocomplete="off" placeholder="ابحث باسم المدرسة"></label>
      <div id="idL" style="display:grid;gap:4px;margin-top:6px;max-height:190px;overflow:auto"></div><p class="tiny" id="idH" style="margin-top:6px"></p>
      <div class="row" style="margin-top:14px"><button class="btn primary grow" id="idOk">حفظ</button><button class="btn ghost" id="idNo">إلغاء</button></div>`);
    const D = b.querySelector("#idD"), I = b.querySelector("#idS"), inD = () => { const k = SCH.d.indexOf(D.value); return SCH.s.filter((s) => s[1] === k); };
    const same = () => inD().filter((s) => norm(s[3]) === norm(I.value)); let pick = null, open = false;
    const paint = () => { const all = inD(), q = norm(I.value), m = same(); if (pick && !(all.includes(pick) && norm(pick[3]) === q)) pick = null; if (!pick && m.length === 1) pick = m[0];
      const f = open && !pick ? all.filter((s) => !q || q.split(" ").every((w) => norm(s[3]).includes(w))).slice(0, 30) : [];
      b.querySelector("#idL").innerHTML = f.map((s) => `<button type="button" class="btn ghost sm" data-sid="${s[0]}" style="justify-content:flex-start;text-align:right">${esc(s[3])} <span class="tiny">${esc(SCH.t[s[2]] || "")}</span></button>`).join("");
      b.querySelector("#idH").textContent = pick ? "✓ " + pick[3] + " — " + (SCH.t[pick[2]] || "") : I.value.trim() ? "ليست من القائمة: ستُحفظ كما كتبتها." : "";
      b.querySelectorAll("[data-sid]").forEach((k) => (k.onclick = () => { pick = SCH.s.find((s) => s[0] === +k.dataset.sid); I.value = pick[3]; paint(); })); };
    paint(); I.oninput = () => { open = true; pick = null; paint(); }; D.onchange = () => { open = true; pick = null; I.value = ""; paint(); I.focus(); };
    b.querySelector("#idNo").onclick = U.closeSheet;
    b.querySelector("#idOk").onclick = async (e) => { e.target.disabled = true;
      try { await call("a_set_identity", { p_id: x.id, p_name: b.querySelector("#idN").value, p_directorate: D.value, p_school_id: pick ? pick[0] : null, p_school_other: pick ? null : I.value }); U.closeSheet(); toast("حُفظت بيانات المعلّم"); T.route(); } catch (er) { toast(er.message, true); e.target.disabled = false; } };
  }
  // مباحث المعلم وصفوف كل مبحث: نفس أيقونات أسئلة البداية، وصاحب المنصة يقدر يستثني من حد المبحثين
  const teachOf = (x) => Teach.toList(x.teach, x.subjects);
  function teachSheet(x) {
    const NM = { 7: "السابع", 8: "الثامن", 9: "التاسع", 10: "العاشر", 11: "الحادي عشر", 12: "الثاني عشر" }, nm = (a) => a.slice().sort((p, q) => p - q).map((g) => NM[g] || g).join("، ");
    let v = teachOf(x);
    const b = U.openSheet(`<h3>${ic("layers", "sm")} مباحث ${esc(x.name)} وصفوفها</h3><p class="tiny" style="margin:4px 0 12px">يرى في المنصة هذه المباحث في صفوفها فقط، مهما كان اشتراكه.</p>${used(x, ["من مباحثه الحالية", "إذا بدّلت المبحث بينزّل ملفات المبحث الجديد بنفس الاشتراك."])}
      <div id="tsB"></div><div class="tiny" id="tsN" style="margin-top:12px;line-height:1.9"></div>
      <div class="row" style="margin-top:14px"><button class="btn primary grow" id="tsOk">حفظ</button><button class="btn ghost" id="tsNo">إلغاء</button></div>`);
    const note = () => { const gr = [...new Set(v.flatMap((z) => z.g))], paid = (x.sub_grades || []).map(String), miss = paid.length ? gr.filter((g) => !paid.includes(g)) : [], N = [];
      if (v.length > Teach.MAX && !v.every((z) => Teach.FAM.includes(z.s))) N.push('<span class="pill gold">استثناء</span> أكثر من مبحثين. المعلم لا يقدر يختار هذا بنفسه عند التسجيل.');
      if (miss.length) N.push(`<span class="pill warn">انتبه</span> اشتراكه على: ${nm(paid)}. لا يشمل ${nm(miss)}، ويحتاج اشتراكًا للصف الجديد.`);
      b.querySelector("#tsN").innerHTML = N.join("<br>"); };
    Teach.editor(b.querySelector("#tsB"), { value: v, free: true, onChange: (z) => { v = z; note(); } }); note();
    b.querySelector("#tsNo").onclick = U.closeSheet;
    b.querySelector("#tsOk").onclick = async (e) => { const m = Teach.missing(v); if (m) return toast(m, true); e.target.disabled = true;
      try { await call("a_set_teach", { p_id: x.id, p_teach: v }); U.closeSheet(); toast("حُفظ التغيير لـ" + x.name); T.route(); } catch (er) { toast(er.message, true); e.target.disabled = false; } };
  }
  async function gradesSheet(x) {
    if (x.role === "teacher") return teachSheet(x);
    const G6 = [["7", "السابع"], ["8", "الثامن"], ["9", "التاسع"], ["10", "العاشر"], ["11", "الحادي عشر"], ["12", "الثاني عشر"]], NM = Object.fromEntries(G6);
    const one = x.role === "student", by = (a, b) => a - b; let gr = (x.grades || []).map(String);
    const b = U.openSheet(`<h3>${ic("layers", "sm")} ${one ? "صف" : "صفوف"} ${esc(x.name)}</h3>
      <p class="tiny" style="margin:4px 0 8px">${one ? "الطالب له صف واحد." : "اختر صفًّا أو أكثر."}</p>
      <div class="row wrap" style="gap:6px" id="gsG">${G6.map(([g, n]) => `<button type="button" class="btn sm" data-sgg="${g}">${n}</button>`).join("")}</div>
      <div id="gsT" style="margin-top:14px"><p class="tiny" style="margin:0 0 8px">حقله في التوجيهي:</p><div id="gsTk"></div></div>
      <div class="tiny" id="gsN" style="margin-top:12px;line-height:1.9"></div>
      <div class="row" style="margin-top:14px"><button class="btn primary grow" id="gsOk">حفظ</button><button class="btn ghost" id="gsNo">إلغاء</button></div>`);
    const set = (k, on) => { k.className = "btn sm " + (on ? "primary" : "outline"); k.setAttribute("aria-pressed", on); };
    const paint = () => { b.querySelectorAll("[data-sgg]").forEach((k) => set(k, gr.includes(k.dataset.sgg)));
      const paid = (x.sub_grades || []).map(String), miss = paid.length ? gr.filter((g) => !paid.includes(g)) : [];
      b.querySelector("#gsN").innerHTML = miss.length ? `<span class="pill warn">انتبه</span> اشتراكه على: ${paid.sort(by).map((g) => NM[g] || g).join("، ")}. لا ينتقل إلى ${miss.sort(by).map((g) => NM[g]).join("، ")}، ويحتاج اشتراكًا جديدًا للصف الجديد.` : "";
      b.querySelector("#gsT").classList.toggle("hide", !gr.includes("12")); b.querySelector("#gsOk").disabled = !gr.length; };
    const tk = { track: x.track || null, pick: x.track ? x.pick || "" : null }; Tracks.chooser(b.querySelector("#gsTk"), tk);
    paint();
    b.querySelectorAll("[data-sgg]").forEach((k) => (k.onclick = () => { const g = k.dataset.sgg; gr = one ? [g] : gr.includes(g) ? gr.filter((y) => y !== g) : gr.concat(g); paint(); }));
    b.querySelector("#gsNo").onclick = U.closeSheet;
    b.querySelector("#gsOk").onclick = async (e) => { const m = gr.includes("12") && tk.track ? Tracks.missing(tk) : ""; if (m) return toast(m, true); e.target.disabled = true;
      try { await call("a_set_survey", { p_id: x.id, p_grades: gr, p_subjects: null, p_track: gr.includes("12") ? tk.track : null, p_pick: tk.pick || null }); U.closeSheet(); toast("حُفظ التغيير لـ" + x.name); T.route(); } catch (er) { toast(er.message, true); paint(); } };
  }
  T.view("customers", {
    title: "العملاء", sub: () => "كل الحسابات: الاسم، آخر زيارة، تاريخ إنشاء الحساب، والاشتراك",
    async render(el) {
      el.innerHTML = T.empty("users", "جارٍ التحميل…");
      let r; try { r = await call("a_customers"); } catch (e) { return fail(el, e); }
      let rows = (r.rows || []).filter((x) => !x.is_owner);   // صاحب المنصة ليس عميلًا: لا في القائمة ولا العدّادات ولا Excel
      const st = rows.filter((x) => x.role !== "teacher").length, te = rows.filter((x) => x.role === "teacher").length, sb = rows.filter((x) => x.subscribed).length;
      const wk = rows.filter((x) => x.last_seen && Date.now() - new Date(x.last_seen) < 7 * 864e5).length;
      el.innerHTML = `<div class="kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">${kp(nf(rows.length), "حسابًا")}${kp(nf(st), "طالبًا وولي أمر")}${kp(nf(te), "معلّمًا")}${kp(nf(sb), "مشتركًا الآن")}${kp(nf(wk), "زار خلال ٧ أيام")}</div>
        <div class="card pad" style="margin-top:14px"><div class="row sp wrap" style="gap:8px">
          <input class="input sm" id="cQ" placeholder="بحث بالاسم أو الإيميل أو المدرسة أو رقم النسخة" value="${esc(CF.q)}" style="width:330px;max-width:100%">
          <div class="row wrap" style="gap:6px"><select class="input sm" id="cR" style="width:auto">${T.opt(CF.role, [["all", "كل الأنواع"], ["student", "الطلبة"], ["teacher", "المعلّمون"], ["parent", "أولياء الأمور"]])}</select>
            <select class="input sm" id="cS" style="width:auto">${T.opt(CF.sub, [["all", "الكل"], ["yes", "مشترك"], ["no", "غير مشترك"]])}</select>
            <button class="btn primary sm" id="cX">${ic("file", "sm")}تصدير Excel</button></div></div>
          <div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>الاسم</th><th>النوع</th><th>المدرسة</th><th>إنشاء الحساب</th><th>آخر زيارة</th><th>الاشتراك</th><th></th></tr></thead><tbody id="cB"></tbody></table></div>
          <p class="tiny" id="cN" style="margin-top:8px"></p></div>
        <div class="card pad" style="margin-top:14px" id="dBox"></div>`;
      const left = (d) => { const h = Math.max(0, (new Date(d) - Date.now()) / 36e5); return h >= 48 ? "يومان وأكثر" : h >= 24 ? "يوم و" + Math.floor(h - 24) + " ساعة" : h >= 1 ? Math.floor(h) + " ساعة" : "أقل من ساعة"; };
      async function drawDel() { const box = el.querySelector("#dBox"); let z; try { z = (await call("a_deleted")).rows || []; } catch (e) { box.innerHTML = `<p class="tiny">${esc(e.message)}</p>`; return; }
        box.innerHTML = `<h3 style="font-size:16px">${ic("clock", "sm")} المحذوفون (${z.length})</h3><p class="tiny" style="margin:4px 0 10px">يبقى الحساب هنا ٣ أيام وتقدر ترجّعه كما كان، ثم يُحذف نهائيًّا ويختفي من القائمة.</p>` + (z.length ? `<div class="tw"><table class="t"><thead><tr><th>الاسم</th><th>النوع</th><th>حُذف</th><th>باقي للحذف النهائي</th><th></th></tr></thead><tbody>${z.map((x) => `<tr><td><b>${esc(x.name)}</b><div class="tiny" dir="ltr" style="text-align:right">${esc(x.email)}</div></td><td>${rolePill(x.role)}</td><td class="tiny">${esc(U.ago(x.deleted_at))}</td><td class="tiny">${left(x.purge_at)}</td><td><button class="btn primary sm" data-res="${esc(x.id)}">استرجاع</button></td></tr>`).join("")}</tbody></table></div>` : '<p class="tiny">لا حسابات محذوفة.</p>');
        box.querySelectorAll("[data-res]").forEach((b) => (b.onclick = async () => { b.disabled = true; try { await call("a_restore_user", { p_id: b.dataset.res }); toast("رجع الحساب كما كان"); T.route(); } catch (e) { toast(e.message, true); b.disabled = false; } })); }
      drawDel();
      const filt = () => rows.filter((x) => (CF.role === "all" || (x.role || "student") === CF.role) && (CF.sub === "all" || (CF.sub === "yes") === !!x.subscribed) &&
        (!CF.q || norm([x.name, x.email, x.school, x.directorate, x.code].join(" ")).includes(norm(CF.q))));
      const draw = () => { const f = filt();
        el.querySelector("#cB").innerHTML = f.length ? f.slice(0, 500).map((x) => `<tr><td><b>${esc(x.name)}</b>${x.is_owner ? ' <span class="pill gold">أنت</span>' : ""}<div class="tiny" dir="ltr" style="text-align:right">${esc(x.email || "")}</div></td>
          <td>${rolePill(x.role)}${x.role === "teacher" && x.teach ? teachOf(x).map((z) => `<div class="tiny">${esc(z.s)}: <span class="num">${esc(z.g.join("، "))}</span></div>`).join("") + `<div class="tiny">نسخة <b dir="ltr">${esc(x.code || "")}</b></div>` : x.grades ? `<div class="tiny">${esc(x.grades.slice().sort((a, b) => a - b).join("، "))}${x.track ? " · " + Tracks.META[x.track].f + (x.pick ? "، " + esc(x.pick) : "") : ""}</div>` : ""}</td>
          <td class="tiny">${esc(x.school || "—")}${x.directorate ? `<div>${esc(x.directorate)}</div>` : ""}</td>
          <td class="tiny">${day(x.created_at)}</td><td class="tiny">${x.last_seen ? esc(U.ago(x.last_seen)) : "لم يدخل"}</td>
          <td>${x.subscribed ? (x.gift ? '<span class="pill gold">اشتراك هدية</span>' : '<span class="pill open">مشترك</span>') : '<span class="pill">غير مشترك</span>'}${x.banned ? ' <span class="pill" style="background:#b42318;color:#fff">محظور</span>' : ""}</td>
          <td>${x.is_owner ? "" : `<div class="row wrap" style="gap:4px">${x.grades ? `<button class="btn outline sm" data-cgr="${esc(x.id)}">${x.role === "teacher" ? "المباحث والصفوف" : "الصف والحقل"}</button>` : ""}${x.grades && x.role === "teacher" ? `<button class="btn outline sm" data-cid="${esc(x.id)}">الاسم والمدرسة</button>` : ""}${x.banned ? `<button class="btn ghost sm" data-cunban="${esc(x.email || "")}">فك الحظر</button>` : `<button class="btn ghost sm" data-cban="${esc(x.email || "")}" data-name="${esc(x.name)}">حظر</button>`}<button class="btn ghost sm" data-del="${esc(x.id)}" style="color:var(--bad,#b42318)">${ic("x", "sm")}حذف</button></div>`}</td></tr>`).join("")
          : `<tr><td colspan="7" class="tiny" style="text-align:center;padding:18px">لا نتائج.</td></tr>`;
        el.querySelector("#cN").textContent = f.length + " من " + rows.length;
        el.querySelectorAll("[data-cid]").forEach((b) => (b.onclick = () => { const x = rows.find((y) => y.id === b.dataset.cid); if (x) identitySheet(x); }));
        el.querySelectorAll("[data-cgr]").forEach((b) => (b.onclick = () => { const x = rows.find((y) => y.id === b.dataset.cgr); if (x) gradesSheet(x); }));
        el.querySelectorAll("[data-cban]").forEach((b) => (b.onclick = async () => { if (await T.banEmail(b.dataset.cban, b.dataset.name)) T.route(); }));
        el.querySelectorAll("[data-cunban]").forEach((b) => (b.onclick = async () => { if (await T.unbanEmail(b.dataset.cunban)) T.route(); }));
        el.querySelectorAll("[data-del]").forEach((b) => (b.onclick = async () => {
          const x = rows.find((y) => y.id === b.dataset.del); if (!x) return;
          const ok = await confirmSheet("حذف حساب " + x.name + "؟", `سيُحذف الحساب <b dir="ltr">${esc(x.email || "")}</b> ويخرج من المنصة فورًا، وإذا رجع يبدأ من جديد كأي زائر. تقدر ترجّعه خلال ٣ أيام من قائمة «المحذوفون»، وبعدها يُحذف نهائيًّا. اشتراكاته تبقى في سجل الأرباح.`, "احذف الحساب", true);
          if (!ok) return;
          try { await call("a_delete_user", { p_id: x.id }); rows = rows.filter((y) => y.id !== x.id); toast("حُذف الحساب — تقدر ترجّعه خلال ٣ أيام"); draw(); drawDel(); } catch (e) { toast(e.message, true); }
        }));
      };
      draw();
      el.querySelector("#cQ").oninput = (e) => { CF.q = e.target.value.trim(); draw(); };
      el.querySelector("#cR").onchange = (e) => { CF.role = e.target.value; draw(); };
      el.querySelector("#cS").onchange = (e) => { CF.sub = e.target.value; draw(); };
      el.querySelector("#cX").onclick = () => excel("عملاء نتاجاتي", ["الاسم", "الإيميل", "النوع", "الصفوف", "المباحث", "رقم النسخة", "المدرسة", "المديرية", "إنشاء الحساب", "آخر زيارة", "مشترك", "محظور"],
        filt().map((x) => [x.name, x.email || "", (ROLE[x.role] || ["—"])[0], (x.grades || []).slice().sort((a, b) => a - b).join("، "), teachOf(x).map((z) => z.s + " (" + z.g.join("، ") + ")").join(" + "), x.code || "", x.school || "", x.directorate || "", dt(x.created_at), dt(x.last_seen), x.subscribed ? "نعم" : "لا", x.banned ? "نعم" : "لا"]),
        [24, 30, 10, 12, 34, 12, 32, 18, 20, 20, 8, 8]);
    }
  });

  // ===================== الاشتراكات والأرباح =====================
  const RN = { sum: "التجميعي", det: "التفصيلي", checklist: "الشطب", evidence: "القياس بالأدوات", verbal: "التقدير اللفظي", marks: "العلامات", attendance: "الحضور", daily: "الرصد اليومي" };
  const allG = (o) => o.kind === "sub" && (o.grades || []).length === 6;   // وصل أعلى سعر: كل صفوفه المسجّلة، الآن ولاحقًا
  const what = (o) => {
    if (o.kind === "book") return "ملزمة طالب";
    if (o.kind === "wl") return "اختبار بترويسة خاصة";
    if (o.kind === "records") return "سجلات: " + ((o.records || []).length >= 8 ? "كلها" : (o.records || []).map((r) => RN[r] || r).join("، "));
    const it = o.items || [], rc = it.filter((x) => x.startsWith("rec:"));
    if (it.length === 1 && it[0] === "docs") return "ملفات الخطة والتحليل والتحضير";
    if (rc.length >= 8 && ["docs", "ws", "wl", "book"].every((x) => it.includes(x))) return allG(o) ? "باقة كل صفوفه" : (o.grades || []).length > 1 ? "باقة صفوف: كل الخدمات" : "باقة الصف: كل الخدمات";
    return "اشتراك معلّم: " + [it.includes("docs") ? "ملفات الخطة والتحضير" : "", rc.length >= 2 ? "كل السجلات" : rc.length ? "سجل " + (RN[rc[0].slice(4)] || "") : "", it.includes("ws") ? "أوراق العمل" : "", it.includes("wl") ? "الترويسة" : "", it.includes("book") ? "الملزمة" : ""].filter(Boolean).join(" + ");
  };
  const STATUS = (o) => o.gone ? ["حساب محذوف", ""] : o.status === "active" && o.expired ? ["منتهٍ", ""] : { active: ["مفعّل", "open"], pending: ["بانتظارك", "gold"], rejected: ["مرفوض", ""], ended: ["أُنهي", ""] }[o.status] || [o.status, ""];
  const OF = { st: "all", role: "all" };
  const NF = { q: "", role: "all" };
  // إهداء اشتراك لحساب واحد: تختار الصفوف (صفوفه من الاستبانة محددة سلفًا)
  function giftSheet(x) {
    const G6 = [["7", "السابع"], ["8", "الثامن"], ["9", "التاسع"], ["10", "العاشر"], ["11", "الحادي عشر"], ["12", "الثاني عشر"]];
    let gr = (x.grades || []).map(String); const own = x.role === "teacher" && gr.length ? G6.filter(([g]) => gr.includes(g)) : G6;   // المعلم يرى صفوفه المسجّلة فقط، فغيرها لا يفيده
    const b = U.openSheet(`<h3>${ic("award", "sm")} إهداء اشتراك لـ${esc(x.name)}</h3>
      <p class="tiny" style="margin-bottom:12px">${x.role === "teacher" ? "يحصل على كل خدمات المعلّم" : "يحصل على الملزمة كاملة"} للصفوف التي تختارها، مثل الاشتراك المدفوع تمامًا وبنفس تاريخ نهاية الفصل. مجانًا، ولا يُحسب في الأرباح.${x.role === "teacher" ? " لصف غير ظاهر هنا أضفه أولًا من «العملاء» ← «المباحث والصفوف»." : ""}</p>
      <div class="row wrap" style="gap:6px;margin-bottom:16px" id="gfG">${own.map(([g, n]) => `<button type="button" class="btn sm" data-gg="${g}">${n}</button>`).join("")}</div>
      <div class="row"><button class="btn primary grow" id="gfOk">أهدِ الاشتراك</button><button class="btn ghost" id="gfNo">إلغاء</button></div>`);
    const paint = () => { b.querySelectorAll("[data-gg]").forEach((k) => { const on = gr.includes(k.dataset.gg); k.className = "btn sm " + (on ? "primary" : "outline"); k.setAttribute("aria-pressed", on); }); b.querySelector("#gfOk").disabled = !gr.length; };
    paint();
    b.querySelectorAll("[data-gg]").forEach((k) => (k.onclick = () => { const g = k.dataset.gg; gr = gr.includes(g) ? gr.filter((y) => y !== g) : gr.concat(g); paint(); }));
    b.querySelector("#gfNo").onclick = U.closeSheet;
    b.querySelector("#gfOk").onclick = async (e) => { e.target.disabled = true;
      try { const g = await call("a_gift", { p_id: x.id, p_grades: gr }); U.closeSheet(); toast("أُهدي الاشتراك لـ" + x.name + (g && g.expires_at ? " حتى " + day(g.expires_at) : "")); T.route(); } catch (er) { toast(er.message, true); paint(); } };
  }
  T.view("subs", {
    title: "الاشتراكات والأرباح", sub: () => "كل الطلبات: متى طُلب، ومتى ينتهي، وتفعيل أو إنهاء",
    async render(el) {
      el.innerHTML = T.empty("key", "جارٍ التحميل…");
      let r, cu; try { [r, cu] = await Promise.all([call("a_orders"), call("a_customers")]); } catch (e) { return fail(el, e); }
      const rows = r.rows || [], E = r.earn || {}, non = (cu.rows || []).filter((x) => !x.subscribed && !x.is_owner && !x.banned);
      el.innerHTML = `<div class="kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${kp(jd(E.all), "دينار — كل الأرباح", "المدفوع فقط، بدون الهدايا")}${kp(jd(E.month), "دينار هذا الشهر")}${kp(nf(E.active), "اشتراكًا فعّالًا")}${kp(nf(E.pending), "طلبًا بانتظارك")}</div>
        <div class="card pad" style="margin-top:14px" id="alertBox"></div>
        <div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:10px">${ic("users", "sm")} أزرار للكل</h3>
          <p class="tiny" style="margin-bottom:10px">«اشتراك للكل» يمنح كل حساب اشتراكًا مجانيًّا لصفوفه حتى نهاية الفصل (لا يُحسب في الأرباح). «إنهاء» يوقف كل الاشتراكات الفعّالة لهذه الفئة فورًا، المدفوع منها والممنوح.</p>
          <div class="row wrap" style="gap:8px"><button class="btn primary" data-bulk="grant:student">اشتراك لكل الطلاب</button><button class="btn primary" data-bulk="grant:teacher">اشتراك لكل المعلّمين</button>
            <button class="btn danger" data-bulk="end:student">إنهاء اشتراك كل الطلاب</button><button class="btn danger" data-bulk="end:teacher">إنهاء اشتراك كل المعلّمين</button></div></div>
        <div class="card pad" style="margin-top:14px"><div class="row sp wrap" style="gap:8px"><h3 style="font-size:16px">${ic("list", "sm")} الطلبات (${rows.filter((o) => !o.gone).length})</h3>
          <div class="row wrap" style="gap:6px"><select class="input sm" id="oS" style="width:auto">${T.opt(OF.st, [["all", "كل الحالات"], ["pending", "بانتظارك"], ["active", "مفعّل"], ["expired", "منتهٍ"], ["ended", "أُنهي"], ["rejected", "مرفوض"], ["gone", "حسابات محذوفة"]])}</select>
            <select class="input sm" id="oR" style="width:auto">${T.opt(OF.role, [["all", "الكل"], ["student", "الطلبة"], ["teacher", "المعلّمون"]])}</select>
            <button class="btn primary sm" id="oX">${ic("file", "sm")}تصدير Excel</button></div></div>
          <div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>#</th><th>العميل</th><th>الطلب</th><th class="num">المبلغ</th><th>طُلب في</th><th>ينتهي في</th><th>الحالة</th><th></th></tr></thead><tbody id="oB"></tbody></table></div></div>
        <div class="card pad" style="margin-top:14px" id="nsBox"><div class="row sp wrap" style="gap:8px"><h3 style="font-size:16px">${ic("users", "sm")} غير المشتركين (${non.length})</h3>
          <div class="row wrap" style="gap:6px"><input class="input sm" id="nQ" placeholder="بحث بالاسم أو الإيميل أو المدرسة" value="${esc(NF.q)}" style="width:240px">
            <select class="input sm" id="nR" style="width:auto">${T.opt(NF.role, [["all", "الكل"], ["student", "الطلبة"], ["teacher", "المعلّمون"]])}</select></div></div>
          <div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>الاسم</th><th>النوع</th><th>الصفوف</th><th>المدرسة</th><th>آخر زيارة</th><th></th></tr></thead><tbody id="nB"></tbody></table></div></div>`;
      const drawN = () => { const f = non.filter((x) => (NF.role === "all" || (NF.role === "teacher") === (x.role === "teacher")) && (!NF.q || norm([x.name, x.email, x.school].join(" ")).includes(norm(NF.q))));
        el.querySelector("#nB").innerHTML = f.length ? f.slice(0, 500).map((x) => `<tr><td><b>${esc(x.name)}</b><div class="tiny" dir="ltr" style="text-align:right">${esc(x.email || "")}</div></td><td>${rolePill(x.role)}</td>
          <td class="tiny">${esc((x.grades || []).slice().sort((a, b) => a - b).join("، ") || "—")}</td><td class="tiny">${esc(x.school || "—")}</td><td class="tiny">${x.last_seen ? esc(U.ago(x.last_seen)) : "لم يدخل"}</td>
          <td>${x.role ? `<button class="btn primary sm" data-gift="${esc(x.id)}">إهداء اشتراك</button>` : '<span class="tiny">لم يختر نوع حسابه</span>'}</td></tr>`).join("") : '<tr><td colspan="6" class="tiny" style="text-align:center;padding:18px">لا أحد هنا.</td></tr>';
        el.querySelectorAll("[data-gift]").forEach((b) => (b.onclick = () => giftSheet(non.find((x) => x.id === b.dataset.gift)))); };
      drawN();
      el.querySelector("#nQ").oninput = (e) => { NF.q = e.target.value.trim(); drawN(); };
      el.querySelector("#nR").onchange = (e) => { NF.role = e.target.value; drawN(); };
      const filt = () => rows.filter((o) => (OF.st === "gone") === !!o.gone && (OF.role === "all" || (OF.role === "teacher" ? o.role === "teacher" : o.role !== "teacher")) &&
        (OF.st === "all" || OF.st === "gone" || (OF.st === "expired" ? o.status === "active" && o.expired : OF.st === "active" ? o.status === "active" && !o.expired : o.status === OF.st)));
      const draw = () => { const f = filt();
        el.querySelector("#oB").innerHTML = f.length ? f.map((o) => { const s = STATUS(o);
          return `<tr><td class="num">${o.no}</td><td><b>${esc(o.name)}</b> ${rolePill(o.role)}<div class="tiny" dir="ltr" style="text-align:right">${esc(o.email || "")}</div></td>
            <td>${esc(what(o))}${(o.grades || []).length && !allG(o) ? `<div class="tiny">الصفوف: ${esc(o.grades.slice().sort((a, b) => a - b).join("، "))}</div>` : ""}${o.source === "admin" ? '<div style="margin-top:4px"><span class="pill gold">اشتراك هدية</span></div>' : o.payer ? `<div class="tiny">المحوِّل: ${esc(o.payer)}</div>` : ""}</td>
            <td class="num"><b>${jd(o.amount)}</b></td><td class="tiny">${day(o.created_at)}</td><td class="tiny">${day(o.expires_at)}</td>
            <td><span class="pill ${s[1]}">${s[0]}</span></td>
            <td><div class="row wrap" style="gap:4px">${o.gone ? "" : o.status !== "active" ? `<button class="btn primary sm" data-set="${o.id}:active">تفعيل</button>` : `<button class="btn ghost sm" data-set="${o.id}:ended">إنهاء</button>`}${o.status === "pending" && !o.gone ? `<button class="btn ghost sm" data-set="${o.id}:rejected">رفض</button>` : ""}</div></td></tr>`; }).join("")
          : `<tr><td colspan="8" class="tiny" style="text-align:center;padding:18px">لا طلبات.</td></tr>`;
        el.querySelectorAll("[data-set]").forEach((b) => (b.onclick = async () => { const [id, st] = b.dataset.set.split(":");
          try { await call("a_order_set", { p_id: id, p_status: st }); toast(st === "active" ? "فُعّل الطلب" : st === "ended" ? "أُنهي الاشتراك" : "رُفض الطلب"); T.route(); } catch (e) { toast(e.message, true); } }));
      };
      draw();
      el.querySelector("#oS").onchange = (e) => { OF.st = e.target.value; draw(); };
      el.querySelector("#oR").onchange = (e) => { OF.role = e.target.value; draw(); };
      el.querySelector("#oX").onclick = () => excel("طلبات وأرباح نتاجاتي", ["#", "العميل", "الإيميل", "النوع", "الطلب", "الصفوف", "المبلغ (دينار)", "المصدر", "الحالة", "طُلب في", "فُعّل في", "ينتهي في"],
        filt().map((o) => [o.no, o.name, o.email || "", (ROLE[o.role] || ["—"])[0], what(o), allG(o) ? "كل صفوفه" : (o.grades || []).join("، "), Number(o.amount), o.source === "admin" ? "هدية" : "مدفوع", STATUS(o)[0], dt(o.created_at), dt(o.activated_at), o.expires_at || ""]),
        [6, 22, 28, 10, 36, 14, 12, 8, 10, 20, 20, 12]);
      alertToggle(el, "orders", "إيميل عند كل طلب اشتراك جديد");
      el.querySelectorAll("[data-bulk]").forEach((b) => (b.onclick = async () => {
        const [act, role] = b.dataset.bulk.split(":"), who = role === "teacher" ? "كل المعلّمين" : "كل الطلاب (وأولياء الأمور)";
        const ok = await confirmSheet(act === "grant" ? "اشتراك مجاني لـ" + who + "؟" : "إنهاء اشتراك " + who + "؟",
          act === "grant" ? "كل حساب يأخذ اشتراكًا لصفوفه حتى نهاية الفصل. من عنده هدية فعّالة لا تتكرر له." : "تتوقف كل اشتراكاتهم الفعّالة فورًا، المدفوعة والممنوحة. تقدر تفعّل أي طلب بعدها يدويًّا.",
          act === "grant" ? "امنح الاشتراك" : "أنهِ الاشتراكات", act === "end");
        if (!ok) return;
        try { const x = await call("a_bulk", { p_role: role, p_action: act }); toast((act === "grant" ? "مُنح اشتراك لـ " : "أُنهي ") + nf(x.n) + (act === "grant" ? " حساب" : " اشتراك")); T.route(); } catch (e) { toast(e.message, true); }
      }));
    }
  });

  // ===================== الشهرة =====================
  const HEARD = { google: "Google", instagram: "إنستغرام", facebook: "فيسبوك", tiktok: "تيك توك", friend: "زميل أو صديق", teacher: "من المعلّم أو المدرسة", other: "غير ذلك" };
  T.view("fame", {
    title: "الشهرة", sub: () => "أكثر المدارس والمديريات والطلاب والمعلّمين — النشاط آخر ٣٠ يومًا",
    async render(el) {
      el.innerHTML = T.empty("trend", "جارٍ التحميل…");
      let r; try { r = await call("a_popularity"); } catch (e) { return fail(el, e); }
      const top = (title, icn, rows, head, cell) => `<div class="card pad"><h3 style="font-size:16px;margin-bottom:10px">${ic(icn, "sm")} ${title}</h3>
        ${rows.length ? `<div class="tw"><table class="t"><thead><tr><th class="num">#</th>${head.map((h) => `<th${h[1] ? ' class="num"' : ""}>${h[0]}</th>`).join("")}</tr></thead><tbody>${rows.map((x, i) => `<tr><td class="num">${i + 1}</td>${cell(x)}</tr>`).join("")}</tbody></table></div>` : '<p class="tiny">لا بيانات بعد — تظهر بعد أن يعبّئ المستخدمون أسئلة البداية.</p>'}</div>`;
      const tot = (r.heard || []).reduce((a, x) => a + x.n, 0) || 1;
      el.innerHTML = `<div class="g2">${top("أكثر المدارس", "home", r.schools || [], [["المدرسة"], ["طلبة", 1], ["معلّمون", 1]], (x) => `<td>${esc(x.name || "—")}<div class="tiny">${esc(x.directorate || "")}</div></td><td class="num">${nf(x.st)}</td><td class="num">${nf(x.te)}</td>`)}
          ${top("أكثر المديريات", "flag", r.directorates || [], [["المديرية"], ["طلبة", 1], ["معلّمون", 1]], (x) => `<td>${esc(x.name)}</td><td class="num">${nf(x.st)}</td><td class="num">${nf(x.te)}</td>`)}</div>
        <div class="g2" style="margin-top:14px">${top("أكثر الطلاب نشاطًا", "user", r.students || [], [["الطالب"], ["نشاط", 1], ["أيام", 1]], (x) => `<td>${esc(x.name)}<div class="tiny">${esc(x.school || "")}${x.grades ? " · الصف " + esc(x.grades.join("، ")) : ""}</div></td><td class="num">${nf(x.acts)}</td><td class="num">${nf(x.days)}</td>`)}
          ${top("أكثر المعلّمين نشاطًا", "award", r.teachers || [], [["المعلّم"], ["نشاط", 1], ["أيام", 1]], (x) => `<td>${esc(x.name)}<div class="tiny">${esc(x.school || "")}${x.subjects ? " · " + esc(x.subjects.join("، ")) : ""}</div></td><td class="num">${nf(x.acts)}</td><td class="num">${nf(x.days)}</td>`)}</div>
        <div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:10px">${ic("spark", "sm")} كيف عرفوا عنّا</h3>
          ${(r.heard || []).length ? (r.heard || []).map((x) => `<div style="margin:8px 0"><div class="row sp"><span>${esc(HEARD[x.k] || x.k)}</span><b class="num">${nf(x.n)}</b></div><div class="bar" style="margin-top:4px"><i style="width:${Math.round((x.n * 100) / tot)}%"></i></div></div>`).join("") : '<p class="tiny">لا بيانات بعد.</p>'}</div>`;
    }
  });

  // ===================== الأمان =====================
  // الحظر على الحساب والإيميل: يُقفل الحساب فورًا، ولا يقدر يسجّل من جديد بنفس الإيميل (ولا بأشكاله في Gmail)
  const SEC = { admin_denied: "محاولة دخول صفحة الإدارة", redeem_blocked: "محاولة تفعيل برمز", redeem_fail: "رمز تفعيل خاطئ", rate_limit: "تجاوز حد المحاولات", order_set: "تغيير طلب" };
  async function banEmail(email, name) {
    const ok = await confirmSheet("حظر " + (name || email) + "؟", `يُقفل حساب <b dir="ltr">${esc(email)}</b> ويخرج من المنصة فورًا، ولا يقدر يدخل أو يسجّل حسابًا جديدًا بنفس الإيميل. تقدر تفك الحظر بعدين.`, "احظر الحساب", true);
    if (!ok) return false;
    try { await call("a_ban", { p_email: email }); toast("حُظر الحساب"); return true; } catch (e) { toast(e.message, true); return false; }
  }
  async function unbanEmail(email) { try { await call("a_unban", { p_email: email }); toast("فُكّ الحظر"); return true; } catch (e) { toast(e.message, true); return false; } }
  T.banEmail = banEmail; T.unbanEmail = unbanEmail;
  // صحة المنصة: الموقع والقاعدة والأعطال التي سجّلتها متصفحات المستخدمين (آخر ٧ أيام)
  const EK = { js: "عطل بالصفحة", api: "خطأ من السيرفر", slow: "بطء", asset: "ملف لم يُحمَّل" };
  async function healthBox(el) {
    const box = el.querySelector("#hlBox"); if (!box) return;
    let h; try { h = await call("a_health"); } catch (e) { box.innerHTML = `<h3 style="font-size:16px">${ic("chart", "sm")} صحة المنصة</h3><p class="tiny" style="margin-top:6px">${esc(e.message)}</p>`; return; }
    const er = h.errors || [], mb = Math.round(h.db / 1048576), mx = Math.round(h.db_max / 1048576), pct = Math.round((h.db * 100) / h.db_max), good = '<span class="pill open">تمام</span>', bad = (t) => `<span class="pill bad">${t}</span>`;
    const line = (t, v, st) => `<div class="row sp wrap" style="gap:8px;padding:8px 0;border-bottom:1px solid var(--line,#0002)"><span>${t}</span><span class="row" style="gap:8px"><span class="tiny">${v}</span>${st}</span></div>`;
    box.innerHTML = `<h3 style="font-size:16px;margin-bottom:6px">${ic("chart", "sm")} صحة المنصة</h3>
      ${line("الموقع", h.site_at ? "آخر فحص " + esc(U.ago(h.site_at)) : "أول فحص خلال ١٠ دقائق", !h.site_at ? '<span class="pill">ننتظر</span>' : h.site === 200 ? good : bad("لا يفتح"))}
      ${line("مساحة قاعدة البيانات", nf(mb) + " من " + nf(mx) + " ميجا", pct < 80 ? good : bad("قربت تمتلئ"))}
      ${line("الاتصالات الآن", nf(h.conn) + " من " + nf(h.conn_max), h.conn < h.conn_max * 0.8 ? good : bad("ضغط عالٍ"))}
      ${line("المهام التلقائية", h.cron_failed ? nf(h.cron_failed) + " فشلت خلال يوم" : "تعمل", h.cron_failed ? bad("راجعها") : good)}
      ${line("أعطال اليوم", nf(h.today), Number(h.today) ? '<span class="pill warn">راجعها</span>' : good)}
      ${er.length ? `<div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>العطل</th><th class="num">مرات</th><th class="num">حسابات</th><th>آخر مرة</th><th></th></tr></thead><tbody>${er.map((x) => `<tr>
        <td><b>${esc(EK[x.kind] || x.kind)}</b><div class="tiny" dir="auto" style="word-break:break-word">${esc(x.msg)}</div><div class="tiny" dir="ltr" style="text-align:right">${esc([x.page, x.src].filter(Boolean).join(" · "))}</div></td>
        <td class="num">${nf(x.n)}</td><td class="num">${nf(x.users)}</td><td class="tiny">${esc(U.ago(x.last_at))}</td><td><button class="btn ghost sm" data-clr="${esc(x.fp)}">انحل</button></td></tr>`).join("")}</tbody></table></div>` : '<p class="tiny" style="margin-top:10px">لا أعطال خلال آخر ٧ أيام.</p>'}`;
    box.querySelectorAll("[data-clr]").forEach((b) => (b.onclick = async () => { try { await call("a_error_clear", { p_fp: b.dataset.clr }); healthBox(el); } catch (e) { toast(e.message, true); } }));
  }
  T.view("security", {
    title: "الأمان", sub: () => "صحة المنصة، ومن حاول، وحظر الحساب والإيميل",
    async render(el) {
      el.innerHTML = T.empty("shield", "جارٍ التحميل…");
      let r; try { r = await call("a_security"); } catch (e) { return fail(el, e); }
      const who = r.who || [], bans = r.bans || [];
      el.innerHTML = `<div class="kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${kp(nf(who.filter((x) => x.uid).length), "حسابًا حاول (٣٠ يومًا)")}${kp(nf(who.reduce((a, x) => a + x.n, 0)), "محاولة")}${kp(nf(bans.length), "إيميلًا محظورًا")}</div>
        <div class="card pad" style="margin-top:14px" id="hlBox"><p class="tiny">جارٍ فحص صحة المنصة…</p></div>
        <div class="card pad" style="margin-top:14px" id="alertErr"></div>
        <div class="card pad" style="margin-top:14px"><div class="row sp wrap" style="gap:10px"><div><h3 style="font-size:16px">${ic("shield", "sm")} الحظر التلقائي</h3>
            <p class="tiny" style="margin-top:4px">إذا حاول حساب ٣ مرات خلال ١٠ دقائق <b>وأنت لست فاتحًا المنصة</b>، يُقفل حسابه ويُحظر إيميله فورًا. وأنت فاتحها، القرار لك من هنا. حسابك أنت لا يُحظر أبدًا.</p></div>
          <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" id="aB" ${r.auto_ban ? "checked" : ""} style="width:22px;height:22px"><b>${r.auto_ban ? "مفعّل" : "متوقف"}</b></label></div></div>
        <div class="card pad" style="margin-top:14px" id="alertBox"></div>
        <div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:10px">${ic("alert", "sm")} من حاول</h3>
          ${who.length ? `<div class="tw"><table class="t"><thead><tr><th>الحساب</th><th>ماذا حاول</th><th class="num">مرات</th><th>آخر محاولة</th><th></th></tr></thead><tbody>${who.map((x) => `<tr>
            <td>${x.uid ? `<b>${esc(x.name || "")}</b><div class="tiny" dir="ltr" style="text-align:right">${esc(x.email || "")}</div>` : '<span class="tiny">زائر بلا حساب</span>'}</td>
            <td class="tiny">${(x.kinds || []).map((k) => esc(SEC[k] || k)).join("، ")}</td><td class="num">${nf(x.n)}</td><td class="tiny">${esc(U.ago(x.last))}</td>
            <td>${!x.email ? "" : x.banned ? `<button class="btn ghost sm" data-unban="${esc(x.email)}">فك الحظر</button>` : `<button class="btn danger sm" data-ban="${esc(x.email)}" data-name="${esc(x.name || "")}">حظر الحساب</button>`}</td></tr>`).join("")}</tbody></table></div>` : '<p class="tiny">لا محاولات — المنصة هادئة.</p>'}</div>
        <div class="card pad" style="margin-top:14px"><div class="row sp wrap" style="gap:8px"><h3 style="font-size:16px">${ic("lock", "sm")} الإيميلات المحظورة (${bans.length})</h3>
            <div class="row" style="gap:6px"><input class="input sm" id="bEm" dir="ltr" placeholder="name@gmail.com" style="width:220px"><button class="btn danger sm" id="bAdd">احظر إيميلًا</button></div></div>
          ${bans.length ? `<div class="tw" style="margin-top:10px"><table class="t"><thead><tr><th>الإيميل</th><th>السبب</th><th>متى</th><th></th></tr></thead><tbody>${bans.map((b) => `<tr>
            <td dir="ltr" style="text-align:right"><b>${esc(b.shown)}</b></td><td class="tiny">${esc(b.reason || "")}${b.auto ? ' <span class="pill gold">تلقائي</span>' : ""}</td><td class="tiny">${day(b.at)}</td>
            <td><button class="btn ghost sm" data-unban="${esc(b.shown)}">فك الحظر</button></td></tr>`).join("")}</tbody></table></div>` : '<p class="tiny" style="margin-top:8px">لا أحد محظور.</p>'}</div>
        <div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:10px">${ic("clock", "sm")} آخر الأحداث</h3>
          ${(r.recent || []).length ? `<div class="tw"><table class="t"><thead><tr><th>متى</th><th>الحدث</th><th>مين</th></tr></thead><tbody>${r.recent.map((e) => `<tr><td class="tiny">${esc(U.ago(e.at))}</td><td>${esc(SEC[e.kind] || e.kind)}<div class="tiny">${esc(e.detail || "")}</div></td><td>${esc(e.who || "زائر")}<div class="tiny" dir="ltr" style="text-align:right">${esc(e.email || "")}</div></td></tr>`).join("")}</tbody></table></div>` : '<p class="tiny">لا أحداث.</p>'}</div>`;
      el.querySelector("#aB").onchange = async (e) => { try { await call("a_set_autoban", { p_on: e.target.checked }); toast(e.target.checked ? "الحظر التلقائي مفعّل" : "الحظر التلقائي متوقف"); T.route(); } catch (x) { toast(x.message, true); } };
      alertToggle(el, "bans", "إيميل عند أي محاولة اختراق (وعند الحظر التلقائي)");
      healthBox(el); alertToggle(el, "errors", "إيميل عند أي عطل متكرر أو توقف الموقع", "#alertErr");
      el.querySelectorAll("[data-ban]").forEach((b) => (b.onclick = async () => { if (await banEmail(b.dataset.ban, b.dataset.name)) T.route(); }));
      el.querySelectorAll("[data-unban]").forEach((b) => (b.onclick = async () => { if (await unbanEmail(b.dataset.unban)) T.route(); }));
      el.querySelector("#bAdd").onclick = async () => { const em = el.querySelector("#bEm").value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) return toast("اكتب إيميلًا صحيحًا", true); if (await banEmail(em)) T.route(); };
    }
  });
  // ===================== الإعدادات =====================
  const PRN = [["capAll", "باقة كل صفوف المعلم: كل الخدمات", "وهي أعلى سعر لأي طلب"], ["capGrade", "باقة الصف: كل الخدمات لصف واحد", ""], ["docs", "ملفات الخطة والتحليل والتحضير وحدها (للصف)", ""],
    ["recAll", "كل السجلات (للصف)", ""], ["rec1", "سجل واحد (للصف)", ""], ["ws", "أوراق العمل والاختبارات (للصف)", ""], ["wl", "الاختبارات بترويسة المعلّم (للصف)", ""], ["book", "ملزمة الدروس (للصف)", "وهي اشتراك الطالب"]];
  const GRN = [["7", "السابع"], ["8", "الثامن"], ["9", "التاسع"], ["10", "العاشر"], ["11", "الحادي عشر"], ["12", "الثاني عشر"]];
  let SG = "7";
  T.view("settings", {
    title: "الإعدادات", sub: () => "الأسعار، الفصل، الدفع، المواد، الصيانة، والتنبيهات",
    async render(el) {
      el.innerHTML = T.empty("key", "جارٍ التحميل…");
      let r; try { r = await call("a_settings_get"); } catch (e) { return fail(el, e); }
      const c = r.cfg, P = c.prices || {}, SUB = JSON.parse(JSON.stringify(c.subjects || {})), M = c.maintenance || {};
      const save = async (p, msg) => { try { await call("a_settings_set", { p }); toast(msg || "حُفظ"); T.route(); } catch (e) { toast(e.message, true); } };
      const card = (id, icn, t, body) => `<div class="card pad" style="margin-top:14px" id="${id}"><h3 style="font-size:16px;margin-bottom:12px">${ic(icn, "sm")} ${t}</h3>${body}</div>`;
      el.innerHTML = card("sPr", "key", "الأسعار (بالدينار)", `<div class="g2">${PRN.map(([k, t, h]) => `<label class="field"><span>${t}${h ? ` <small class="tiny">— ${h}</small>` : ""}</span><input class="input" type="number" min="0" max="30" step="0.05" data-pr="${k}" value="${esc(P[k])}"></label>`).join("")}</div>
          <p class="tiny" style="margin-top:8px">السعر الجديد يُطبَّق على الطلبات الجديدة فقط. الطلبات السابقة تبقى بسعرها.</p><button class="btn primary" id="sPrS" style="margin-top:10px">حفظ الأسعار</button>`)
        + card("sSe", "cal", "نهاية الفصل", `<p class="tiny" style="margin-bottom:8px">كل اشتراك، عادي أو هدية، ينتهي في هذا التاريخ. إذا تركته فارغًا يُحسب تلقائيًّا (<b>${day(r.sem_end_auto)}</b>).${r.subs_other ? ` <b>${nf(r.subs_other)} من الاشتراكات الفعّالة عليها تاريخ مختلف</b> — احفظ التاريخ من جديد لتوحيدها.` : ""}</p>
          <div class="row wrap" style="gap:8px"><input class="input" type="date" id="sSeD" value="${esc(c.sem_end || "")}" style="width:auto"><button class="btn primary" id="sSeS">حفظ</button><button class="btn ghost" id="sSeA">رجوع للتلقائي</button></div>`)
        + card("sPa", "phone", "الدفع والتواصل", `<div class="g2"><label class="field"><span>اسم CliQ الذي يحوّل عليه العملاء</span><input class="input" id="pCl" dir="ltr" value="${esc(c.cliq || "")}"></label>
            <label class="field"><span>اسم صاحب الحساب (يظهر للتأكد)</span><input class="input" id="pCn" value="${esc(c.cliq_name || "")}"></label>
            <label class="field"><span>رابط واتساب (قناة أو محادثة)</span><input class="input" id="pWa" dir="ltr" value="${esc(c.whatsapp || "")}" placeholder="https://wa.me/9627…"></label>
            <label class="field"><span>رقم التواصل</span><input class="input" id="pPh" dir="ltr" value="${esc(c.phone || "")}" placeholder="07…"></label></div><button class="btn primary" id="pS" style="margin-top:10px">حفظ</button>`)
        + card("sSu", "book", "مواد الطلاب لكل صف", `<p class="tiny" style="margin-bottom:8px">تظهر للطالب في قائمة «المادة»، وللمعلّم في الاستبانة (كل المواد من كل الصفوف).</p>
          <div class="row wrap" style="gap:6px">${GRN.map(([g, n]) => `<button class="btn sm ${g === SG ? "primary" : "ghost"}" data-sg="${g}">${n}</button>`).join("")}</div>
          <div id="suL" class="row wrap" style="gap:6px;margin-top:12px"></div>
          <div class="row wrap" style="gap:6px;margin-top:10px"><input class="input" id="suN" placeholder="اسم مادة جديدة" maxlength="40" style="width:220px"><button class="btn ghost" id="suA">إضافة</button><button class="btn ghost" id="suC">انسخ القائمة لكل الصفوف</button></div>
          <button class="btn primary" id="suS" style="margin-top:12px">حفظ المواد</button>`)
        + card("sTk", "layers", "حقول التوجيهي ومواد كل حقل", `<p class="tiny" style="margin-bottom:8px">طالب الثاني عشر يختار حقله عند التسجيل، فتظهر له مواده الأساسية ومادة اختيارية واحدة. عدّلها هنا إذا غيّرت الوزارة المواد.</p>
          <div class="row wrap" style="gap:6px" id="tkB"></div><div id="tkL" style="margin-top:12px"></div>
          <div class="row wrap" style="gap:6px;margin-top:10px"><input class="input" id="tkN" placeholder="اسم المادة" maxlength="40" style="width:220px"><button class="btn ghost" id="tkA1">أضفها للأساسية</button><button class="btn ghost" id="tkA2">أضفها للاختيارية</button></div>
          <button class="btn primary" id="tkS" style="margin-top:12px">حفظ مواد الحقول</button>`)
        + card("sRe", "check", "المحتوى الجاهز", `<p class="tiny" style="margin-bottom:8px">المادة والفصل غير المفعّلين يظهر فيهما «نجهّز المحتوى». لا يمكن تفعيل مادة ليس لها محتوى مرفوع بعد.</p>
          ${r.available.map((x) => { const [sub, t] = x.split("|"); return `<label class="row" style="gap:8px;margin:6px 0;cursor:pointer"><input type="checkbox" data-rd="${esc(x)}" ${(c.ready || []).includes(x) ? "checked" : ""} style="width:20px;height:20px">${esc(sub)} — الفصل ${t === "1" ? "الأول" : "الثاني"}</label>`; }).join("")}
          <p class="tiny">المواد الأخرى تظهر هنا تلقائيًّا عند رفع محتواها.</p><button class="btn primary" id="rS" style="margin-top:8px">حفظ</button>`)
        + card("sWm", "shield", "حماية ملفات الخطة والتحليل والتحضير", `<p class="tiny" style="margin-bottom:8px;line-height:1.9">الملفات PDF فقط، وتحويلها العادي إلى Word يطلع رموزًا بلا معنى. وأسفل كل صفحة اسم المعلم ورقم نسخته: إذا وصلتك ورقة منسوخة اكتب الرقم في بحث «العملاء» فيظهر صاحبها.</p>
          <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" id="wmC" ${c.docs_wm ? "checked" : ""} style="width:20px;height:20px"><span>اكتب اسم المعلم خفيفًا خلف كل صفحة</span></label><p class="tiny" style="margin-top:6px">يصعّب شطب الاسم أكثر، لكنه يظهر على الورق الرسمي.</p>`)
        + card("sMa", "alert", "وضع الصيانة", `<p class="tiny" style="margin-bottom:8px">يُسكّر المنصة على الكل غيرك، وتظهر لهم رسالتك. أنت تبقى تقدر تدخل وتشتغل عادي.</p>
          <label class="field"><span>الرسالة</span><input class="input" id="mM" maxlength="300" value="${esc(M.msg || "")}"></label>
          <div class="row wrap" style="gap:8px;margin-top:10px">${M.on ? `<span class="pill gold">المنصة مسكّرة الآن</span><button class="btn primary" id="mOff">افتح المنصة</button>` : `<button class="btn danger" id="mOn">سكّر المنصة للصيانة</button>`}<button class="btn ghost" id="mS">حفظ الرسالة</button></div>`)
        + card("sAl", "mail", "تنبيهات الإيميل", `<p class="tiny" style="line-height:1.9">تصلك على <b dir="ltr">${esc(r.owner_email || "")}</b> عند كل طلب اشتراك جديد وعند أي محاولة اختراق — تشغّلها وتطفيها من قسمي «الاشتراكات» و«الأمان».<br>
            إعداد مرة واحدة: 1) سجّل مجانًا في <b dir="ltr">resend.com</b> بنفس الإيميل <b dir="ltr">${esc(r.owner_email || "")}</b>. 2) من API Keys اعمل مفتاحًا جديدًا وانسخه. 3) الصقه هنا بنفسك واحفظ. المفتاح يُحفظ مشفّرًا ولا يظهر مرة ثانية.</p>
          <div class="row wrap" style="gap:8px;margin-top:8px"><span class="pill ${r.resend_ready ? "open" : ""}">${r.resend_ready ? "المفتاح محفوظ" : "لا يوجد مفتاح"}</span>
            <input class="input" id="rK" type="password" dir="ltr" autocomplete="off" placeholder="re_…" style="width:240px"><button class="btn primary" id="rKS">حفظ المفتاح</button>
            ${r.resend_ready ? `<button class="btn ghost" id="rKT">أرسل إيميل تجربة</button><button class="btn ghost" id="rKD">احذف المفتاح</button>` : ""}</div><p class="tiny" id="rKst" style="margin-top:8px"></p>`);
      // الأسعار
      el.querySelector("#sPrS").onclick = () => { const p = {}; el.querySelectorAll("[data-pr]").forEach((i) => (p[i.dataset.pr] = Number(i.value))); save({ prices: p }, "حُفظت الأسعار"); };
      el.querySelector("#wmC").onchange = (e) => save({ docs_wm: e.target.checked }, e.target.checked ? "سيظهر اسم المعلم خلف كل صفحة" : "أُزيل الاسم من خلف الصفحات");
      // الفصل
      const semSet = (v) => { const go = (all) => save({ sem_end: v, sem_apply: all }, all ? "حُفظ التاريخ، وطُبّق على كل الاشتراكات" : "حُفظ التاريخ للاشتراكات الجديدة"), n = +r.subs_on || 0;
        if (!n) return go(false);
        const b = U.openSheet(`<h3>${ic("cal", "sm")} نهاية الفصل: ${day(v || r.sem_end_auto)}</h3><p class="muted" style="margin:6px 0 14px">عندك ${n === 1 ? "اشتراك فعّال واحد" : n === 2 ? "اشتراكان فعّالان" : nf(n) + (n <= 10 ? " اشتراكات فعّالة" : " اشتراكًا فعّالًا")} (عادي وهدية). هل نغيّر تاريخ انتهائها أيضًا؟</p>
          <div style="display:grid;gap:8px"><button class="btn primary block" id="seAll">نعم، كل الاشتراكات تنتهي بهذا التاريخ</button><button class="btn outline block" id="seNew">لا، الاشتراكات الجديدة فقط</button><button class="btn ghost block" id="seNo">إلغاء</button></div>
          <p class="tiny" style="margin-top:12px">اختر «الجديدة فقط» عندما تجهّز تاريخ فصل قادم، حتى لا يتمدد اشتراك دُفع للفصل الحالي.</p>`);
        b.querySelector("#seAll").onclick = () => { U.closeSheet(); go(true); }; b.querySelector("#seNew").onclick = () => { U.closeSheet(); go(false); }; b.querySelector("#seNo").onclick = U.closeSheet; };
      el.querySelector("#sSeS").onclick = () => semSet(el.querySelector("#sSeD").value || "");
      el.querySelector("#sSeA").onclick = () => semSet("");
      // الدفع
      el.querySelector("#pS").onclick = () => save({ cliq: el.querySelector("#pCl").value, cliq_name: el.querySelector("#pCn").value, whatsapp: el.querySelector("#pWa").value, phone: el.querySelector("#pPh").value });
      // المواد
      const drawSu = () => { el.querySelector("#suL").innerHTML = (SUB[SG] || []).map((x, i) => `<span class="pill" style="display:inline-flex;align-items:center;gap:4px;padding:6px 10px">${esc(x)}<button class="iconbtn" data-rm="${i}" aria-label="إزالة ${esc(x)}" style="width:26px;height:26px">${ic("x", "sm")}</button></span>`).join("") || '<span class="tiny">لا مواد — أضف مادة.</span>';
        el.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => { SUB[SG].splice(+b.dataset.rm, 1); drawSu(); })); };
      drawSu();
      el.querySelectorAll("[data-sg]").forEach((b) => (b.onclick = () => { SG = b.dataset.sg; el.querySelectorAll("[data-sg]").forEach((x) => (x.className = "btn sm " + (x.dataset.sg === SG ? "primary" : "ghost"))); drawSu(); }));
      el.querySelector("#suA").onclick = () => { const v = el.querySelector("#suN").value.trim(); if (v.length < 2) return toast("اكتب اسم المادة", true); SUB[SG] = SUB[SG] || []; if (!SUB[SG].includes(v)) SUB[SG].push(v); el.querySelector("#suN").value = ""; drawSu(); };
      el.querySelector("#suC").onclick = () => { GRN.forEach(([g]) => (SUB[g] = SUB[SG].slice())); toast("نُسخت — اضغط «حفظ المواد»"); };
      el.querySelector("#suS").onclick = () => save({ subjects: SUB }, "حُفظت المواد");
      // حقول التوجيهي
      const TK = JSON.parse(JSON.stringify(c.tracks || Tracks.list())); let TI = TK[0].id;
      const drawTk = () => { const t = TK.find((x) => x.id === TI), li = (k) => t[k].map((x, i) => `<span class="pill" style="display:inline-flex;align-items:center;gap:4px;padding:6px 10px">${esc(x)}<button class="iconbtn" data-tr="${k}|${i}" aria-label="إزالة ${esc(x)}" style="width:26px;height:26px">${ic("x", "sm")}</button></span>`).join("") || '<span class="tiny">لا مواد</span>';
        el.querySelector("#tkB").innerHTML = TK.map((x) => `<button type="button" class="btn sm ${x.id === TI ? "primary" : "ghost"}" data-tb="${x.id}">${Tracks.META[x.id].n}</button>`).join("");
        el.querySelector("#tkL").innerHTML = `<b style="font-size:14px">المواد الأساسية</b><div class="row wrap" style="gap:6px;margin:6px 0 12px">${li("core")}</div><b style="font-size:14px">الاختيارية (يختار واحدة)</b><div class="row wrap" style="gap:6px;margin-top:6px">${li("pick")}</div>`;
        el.querySelectorAll("[data-tb]").forEach((b) => (b.onclick = () => { TI = b.dataset.tb; drawTk(); })); el.querySelectorAll("[data-tr]").forEach((b) => (b.onclick = () => { const [k, i] = b.dataset.tr.split("|"); t[k].splice(+i, 1); drawTk(); })); };
      const addTk = (k) => { const i = el.querySelector("#tkN"), v = i.value.trim(), t = TK.find((x) => x.id === TI); if (v.length < 2) return toast("اكتب اسم المادة", true); if (t.core.includes(v) || t.pick.includes(v)) return toast("هذه المادة موجودة في الحقل", true); t[k].push(v); i.value = ""; drawTk(); };
      drawTk(); el.querySelector("#tkA1").onclick = () => addTk("core"); el.querySelector("#tkA2").onclick = () => addTk("pick"); el.querySelector("#tkS").onclick = () => save({ tracks: TK }, "حُفظت مواد الحقول");
      // المحتوى الجاهز
      el.querySelector("#rS").onclick = () => save({ ready: [...el.querySelectorAll("[data-rd]:checked")].map((x) => x.dataset.rd) });
      // الصيانة
      const mt = (on) => save({ maintenance: { on, msg: el.querySelector("#mM").value } }, on ? "المنصة مسكّرة للصيانة" : "فُتحت المنصة");
      if (el.querySelector("#mOn")) el.querySelector("#mOn").onclick = async () => { if (await confirmSheet("تسكير المنصة؟", "كل المستخدمين غيرك يشوفون رسالة الصيانة وما بيقدروا يستعملوا المنصة لحد ما تفتحها.", "سكّر المنصة", true)) mt(true); };
      if (el.querySelector("#mOff")) el.querySelector("#mOff").onclick = () => mt(false);
      el.querySelector("#mS").onclick = () => save({ maintenance: { on: !!M.on, msg: el.querySelector("#mM").value } }, "حُفظت الرسالة");
      // التنبيهات
      el.querySelector("#rKS").onclick = async () => { const k = el.querySelector("#rK").value.trim(); if (!k) return toast("الصق المفتاح أولًا", true);
        try { await call("a_set_resend_key", { p_key: k }); el.querySelector("#rK").value = ""; toast("حُفظ المفتاح"); T.route(); } catch (e) { toast(e.message, true); } };
      if (el.querySelector("#rKD")) el.querySelector("#rKD").onclick = async () => { try { await call("a_set_resend_key", { p_key: "" }); toast("حُذف المفتاح"); T.route(); } catch (e) { toast(e.message, true); } };
      if (el.querySelector("#rKT")) el.querySelector("#rKT").onclick = async () => { const st = el.querySelector("#rKst");
        try { await call("a_alert_test"); st.textContent = "أُرسل… نفحص النتيجة"; setTimeout(async () => { try { const x = await call("a_alert_status"); const l = x.last;
          st.textContent = !l ? "لم تصل نتيجة بعد — افحص إيميلك." : l.status >= 200 && l.status < 300 ? "✓ أُرسل بنجاح — افحص إيميلك (وملف الرسائل غير المرغوبة)." : "لم يُرسل (" + l.status + "): تأكّد أن المفتاح صحيح وأن حساب Resend بنفس إيميلك."; } catch (e) {} }, 5000); }
        catch (e) { toast(e.message, true); } };
    }
  });

  // ===================== حسابي =====================
  T.view("me", {
    title: "حسابي", sub: () => "اسمك وطريقة دخولك",
    async render(el) {
      const { data } = await T.sb.auth.getSession(); const u = (data.session || {}).user || {};
      el.innerHTML = `<div class="card pad" style="max-width:640px"><h3 style="font-size:16px;margin-bottom:12px">${ic("user", "sm")} بياناتي</h3>
          <label class="field"><span>الإيميل</span><input class="input" dir="ltr" value="${esc(u.email || "")}" readonly></label>
          <label class="field" style="margin-top:10px"><span>الاسم</span><input class="input" id="mN" maxlength="60" value="${esc(T.ME_NAME || "")}"></label>
          <button class="btn primary" id="mNS" style="margin-top:10px">حفظ الاسم</button></div>
        <div class="card pad" style="max-width:640px;margin-top:14px"><h3 style="font-size:16px;margin-bottom:8px">${ic("shield", "sm")} الدخول</h3><p class="tiny" style="line-height:1.9">لوحة الإدارة تفتح بالدخول من Google فقط، بلا كلمة سر. حمايتها من حماية حساب Google، فأبقِ التحقق بخطوتين مفعّلًا عليه.</p></div>
        <div class="card pad" style="max-width:640px;margin-top:14px"><button class="btn ghost" id="mOut">${ic("logout", "sm")}تسجيل الخروج</button></div>`;
      el.querySelector("#mNS").onclick = async () => { const n = el.querySelector("#mN").value.trim();
        try { await call("a_me_set", { p_name: n }); T.ME_NAME = n; S.me.full_name = n; T.fillShell(); toast("حُفظ الاسم"); } catch (e) { toast(e.message, true); } };
      el.querySelector("#mOut").onclick = async () => { await T.sb.auth.signOut(); location.replace("index.html"); };
    }
  });
})();
