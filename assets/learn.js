// الموقع التجاري «نتاجاتي» — الثقافة المالية للصفوف 7–12: قسم المعلّم وقسم الطالب
// أسماء الدروس ونتاجاتها ملف ثابت (pub/g<الصف>/index.json). الأسئلة وإجاباتها والخدمات المدفوعة من الخادم بعد فحص الحساب، والتقدّم يُحفظ على جهاز الزائر.
(function () {
  const { $, esc, L, toast, rpcFetch, initSkin, skinPicker, spin, firstName } = U;
  const C = window.APP_CONFIG || {};
  initSkin("learn");
  $("lnYr").textContent = new Date().getFullYear();
  $("lnSkin").onclick = skinPicker;

  // ---------- ثوابت ----------
  const ALLG = [["7", "السابع"], ["8", "الثامن"], ["9", "التاسع"], ["10", "العاشر"], ["11", "الحادي عشر"], ["12", "الثاني عشر"]];
  // صفوف صاحب الحساب فقط (من استبانة البداية): الطالب صفه، والمعلّم صفوفه
  let GRADES = ALLG.slice();
  const GN = (g) => "الصف " + ((ALLG.find((x) => x[0] === String(g)) || [])[1] || g);
  // الأسعار (تطابق _sub_price في قاعدة البيانات)
  const PR = { rec1: 0.5, recAll: 1, ws: 1, wl: 0.5, book: 1, capGrade: 2, capAll: 5 };
  // نص السعر بالعربي: ½ دينار، دينار واحد، 1.5 دينار، 5 دنانير
  const jt = (v) => { v = Number(v); return v === 0.5 ? "½ دينار" : v === 1 ? "دينار واحد" : v === 2 ? "ديناران" : v >= 3 && v <= 10 && v % 1 === 0 ? v + " دنانير" : v.toLocaleString("ar-JO") + " دينار"; };
  const unit = (v) => (Number(v) === 2 ? "ديناران" : v >= 3 && v <= 10 && v % 1 === 0 ? "دنانير" : "دينار");
  const jn = (v) => Number(v).toLocaleString("ar-JO", { maximumFractionDigits: 2 });
  const ITEMS = { ws: "أوراق العمل والاختبارات الاحترافية", wl: "الاختبارات بترويستك الخاصة", book: "ملزمة الدروس للطباعة" };
  const LR = window.LearnRecords;
  // المواد: المعلّم يرى مواده من استبانة البداية، والطالب كل مواد صفّه. المحتوى الجاهز الآن: الثقافة المالية — الفصل الأول
  const FIN = "الثقافة المالية";
  const S_LOW = [FIN, "التربية الإسلامية", "اللغة العربية", "اللغة الإنجليزية", "الرياضيات", "العلوم", "الاجتماعيات", "المهارات الرقمية", "التربية المهنية", "التربية الفنية", "التربية الرياضية"];
  const S_MID = [FIN, "التربية الإسلامية", "اللغة العربية", "اللغة الإنجليزية", "الرياضيات", "الفيزياء", "الكيمياء", "العلوم الحياتية", "علوم الأرض والبيئة", "التاريخ", "الجغرافيا", "التربية الوطنية والمدنية", "المهارات الرقمية"];
  const S_HIGH = [FIN, "التربية الإسلامية", "اللغة العربية", "اللغة الإنجليزية", "الرياضيات", "الفيزياء", "الكيمياء", "العلوم الحياتية", "علوم الأرض والبيئة", "التاريخ", "المهارات الرقمية"];
  const STU_SUBJ = { "7": S_LOW, "8": S_LOW, "9": S_MID, "10": S_MID, "11": S_HIGH, "12": S_HIGH.concat("الجغرافيا", "الفلسفة", "علوم النفس والاجتماع") };
  const TERMS = [["1", "الفصل الأول"], ["2", "الفصل الثاني"]];

  // ---------- تخزين محلي آمن ----------
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const rid = () => { const a = new Uint8Array(18); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.random() * 256)); return "v" + Array.from(a, (x) => "abcdefghijklmnopqrstuvwxyz0123456789"[x % 36]).join(""); };
  let VID = ls.get("nitajati_pub_vid", null); if (!VID) { VID = rid(); ls.set("nitajati_pub_vid", VID); }
  let ME = ls.get("nitajati_pub_me", null);
  let G = String(ls.get("nitajati_hub_g", (ME && ME.grade) || "12"));
  const pkey = () => (G === "12" ? "nitajati_pub_prog" : "nitajati_pub_prog_g" + G);
  let P = ls.get(pkey(), { q: {}, days: [], diag: {} });
  const save = () => ls.set(pkey(), P);
  function setGrade(g) { G = String(g); ls.set("nitajati_hub_g", G); P = ls.get(pkey(), { q: {}, days: [], diag: {} }); if (BD.g !== G) resetBD(); }
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const ping = (kind, n) => rpcFetch("public_ping", { p_vid: VID, p_kind: kind, p_n: n || 1 }).catch(() => {});
  const isT = () => ME && ME.role === "teacher";
  const subjList = () => (isT() ? ((ME && ME.subjects && ME.subjects.length) ? ME.subjects : [FIN]) : (STU_SUBJ[G] || S_LOW));
  let SUBJ = ls.get("nitajati_subj", null), TERM = String(ls.get("nitajati_term", "1"));
  const curSubj = () => { const L = subjList(); return L.includes(SUBJ) ? SUBJ : L.includes(FIN) ? FIN : L[0]; };
  let READY = [FIN + "|1"];
  const ready = () => curSubj() === FIN && READY.includes(FIN + "|" + TERM);   // المحتوى المرفوع الآن: الثقافة المالية فقط
  // إعدادات المنصة من لوحة الإدارة (الأسعار، مواد كل صف، المحتوى الجاهز)
  function applyCfg(c) { if (!c) return; if (c.prices) Object.assign(PR, c.prices);
    if (c.subjects) Object.keys(c.subjects).forEach((g) => { if (Array.isArray(c.subjects[g]) && c.subjects[g].length) STU_SUBJ[g] = c.subjects[g]; });
    if (Array.isArray(c.ready)) READY = c.ready; }
  applyCfg(window.SETTINGS_CACHED);
  // المتوفر فعلًا لهذا المعلّم: خدمات الثقافة المالية (سجلات وأوراق وملزمة)، وملفات الخطة والتحضير لكل صف ومادة (plan.js). لا نعرض للبيع إلا الموجود
  const finOn = () => !isT() || (subjList().includes(FIN) && READY.some((x) => x.startsWith(FIN + "|")));
  const docGr = () => (isT() ? LearnPlan.grades() : []);
  const grFor = (a) => (a.length > 1 ? "للصفوف " : "للصف ") + a.map((g) => GN(g).replace("الصف ", "")).join(" و");
  const dmy = (d) => (d ? String(d).split("-").reverse().map(Number).join("/") : "");

  // ---------- البيانات ----------
  const D = {};
  const cur = () => D[G] || (D[G] = { idx: null, bank: {}, bk: {} });
  const lessonOf = (code) => cur().idx.lessons.find((l) => l.code === code);
  async function loadIdx() { const c = cur(); if (!c.idx) c.idx = await (await fetch("pub/g" + G + "/index.json?v=4", { cache: "no-cache" })).json(); return c.idx; }
// أسئلة الدروس من الخادم (لصفوف الحساب فقط). الطلبات المتزامنة تُجمع في نداء واحد
  let BQ = null;
  function bank(code) {
    const c = cur(); if (c.bank[code]) return Promise.resolve(c.bank[code]);
    if (!BQ || BQ.g !== G) { const q = (BQ = { g: G, c, codes: [] });
      q.p = Promise.resolve().then(async () => { if (BQ === q) BQ = null; const r = await rpcFetch("bank_get", { p_grade: q.g, p_codes: q.codes });
        if (!r || !r.ok) { const e = new Error((r && r.error) || "تعذّر تحميل الأسئلة"); e.show = true; throw e; } Object.assign(q.c.bank, r.lessons); }); }
    if (!BQ.codes.includes(code)) BQ.codes.push(code);
    return BQ.p.then(() => { if (!c.bank[code]) throw new Error("الدرس غير موجود"); return c.bank[code]; });
  }
  const loadErr = (e, d) => toast(e && e.show ? e.message : d, true);
  // محتوى الملزمة من الخادم: الدرس كامل للمشترك ولدروس المعاينة، وغير ذلك مقفل (الخادم يقرر)
  async function bkData(code) {
    const c = cur();
    if (!c.bk[code]) { const r = await rpcFetch("lesson_booklet", { p_grade: G, p_code: code, p_vid: VID }); if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر التحميل"); if (r.locked) return r; c.bk[code] = r; }
    return c.bk[code];
  }
  let RES = null;
  async function res() { if (!RES) { try { RES = await rpcFetch("public_lessons", {}); } catch (e) { RES = []; } } return RES; }
  const resOf = (l) => (G === "12" && RES ? RES.find((r) => r.u === l.u && r.l === l.l) : null) || {};
  const ytId = (u) => { const m = String(u || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/))([\w-]{11})/); return m ? m[1] : null; };

  // ---------- الاشتراكات ----------
  const has = (g, item) => LR.O.list.some((o) => o.status === "active" && (o.kind === "sub" || o.kind === "book") && (o.grades || []).includes(String(g)) && (o.items || []).includes(item)) ||
    (item === "wl" && LR.wlUnlocked());
  const subGrades = () => [...new Set(LR.O.list.filter((o) => o.status === "active" && (o.kind === "sub" || o.kind === "book")).flatMap((o) => o.grades || []))];
  // اشتراك الصف الحالي هدية من الإدارة (وليس مدفوعًا)
  const isGift = (g) => { const L = LR.O.list.filter((o) => o.status === "active" && (o.kind === "sub" || o.kind === "book") && (o.grades || []).includes(String(g))); return L.length > 0 && L.every((o) => o.gift); };
  const until = () => { const a = LR.O.list.filter((o) => o.status === "active" && o.until).map((o) => o.until).sort(); return a[a.length - 1] || ""; };
  function price(grades, items) {
    const recs = items.filter((i) => i.startsWith("rec:")).length;
    const per = Math.min(PR.capGrade, (recs === 0 ? 0 : recs === 1 ? PR.rec1 : PR.recAll) + (items.includes("ws") ? PR.ws : 0) + (items.includes("wl") ? PR.wl : 0) + (items.includes("book") ? PR.book : 0));
    const raw = ((recs === 0 ? 0 : recs === 1 ? PR.rec1 : PR.recAll) + (items.includes("ws") ? PR.ws : 0) + (items.includes("wl") ? PR.wl : 0) + (items.includes("book") ? PR.book : 0)) * grades.length;
    // بلا سقف للمجموع، إلا عند اختيار الصفوف الستة كلها فيصير السعر 5 (عرض «كل شيء»)
    const n = new Set(grades).size;
    return { total: n >= 6 ? Math.min(PR.capAll, per * 6) : per * grades.length, raw, per };
  }
  const jd = (v) => (v === 0.5 ? "½" : String(+(+v).toFixed(2)).replace(/\.5$/, "½").replace(/^0½$/, "½"));

  // ---------- التقدّم المحلي ----------
  const qs = (id) => P.q[id] || (P.q[id] = { n: 0, ok: 0, w: 0, fix: 0, last: 0 });
  function record(id, good) {
    const s = qs(id); s.n++; if (good) { s.ok++; if (s.w) s.fix++; } else { s.w = Date.now(); s.fix = 0; } s.last = Date.now();
    const d = today(); if (!P.days.includes(d)) P.days.push(d); P.days = P.days.slice(-120); save();
  }
  const isMistake = (id) => { const s = P.q[id]; return s && s.w && s.fix < 2; };
  function streak() { const set = new Set(P.days); let n = 0, d = new Date(); if (!set.has(today())) d.setDate(d.getDate() - 1);
    for (;;) { const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); if (!set.has(k)) break; n++; d.setDate(d.getDate() - 1); } return n; }
  function lessonStat(code) { let n = 0, ok = 0, mk = 0; Object.keys(P.q).forEach((id) => { if (id.startsWith(code + "-")) { n += P.q[id].n; ok += P.q[id].ok; if (isMistake(id)) mk++; } }); return { n, ok, acc: n ? Math.round((ok / n) * 100) : null, mk }; }
  const mistakesAll = () => Object.keys(P.q).filter(isMistake);

  // ---------- مساعدات العرض ----------
  const crumb = (t, s) => `<div class="crumb"><button class="iconbtn" data-go="" aria-label="الرئيسية">${ic("right")}</button><div><h2>${t}</h2>${s ? `<div class="tiny">${s}</div>` : ""}</div></div>`;
  const tbl = (t) => t && t.head ? `<div class="qtb"><table><thead><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  const gradeChips = () => GRADES.length < 2 ? "" : `<div class="g-chips" role="tablist" aria-label="الصف">${GRADES.map(([g, n]) => `<button class="g-chip ${g === G ? "on" : ""}" data-grade="${g}" role="tab" aria-selected="${g === G}"><b>${g}</b><span>${n}</span>${isT() && subGrades().includes(g) ? '<i title="مشترك">✓</i>' : ""}</button>`).join("")}</div>`;
  function wire() {
    document.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => { location.hash = b.dataset.go ? "#/" + b.dataset.go : ""; }));
    document.querySelectorAll("[data-pr]").forEach((b) => (b.onclick = () => practice(b.dataset.pr)));
    document.querySelectorAll("[data-dg]").forEach((b) => (b.onclick = () => diagnostic(+b.dataset.dg)));
    document.querySelectorAll("[data-ws]").forEach((b) => (b.onclick = () => { location.hash = "#/build/" + b.dataset.ws; }));
    document.querySelectorAll("[data-grade]").forEach((b) => (b.onclick = () => { setGrade(b.dataset.grade); route(); }));
  }
  function header() {
    const w = $("lnWho"); if (!ME) { w.classList.add("hide"); $("lnG").classList.add("hide"); return; }
    w.classList.remove("hide"); $("lnName").textContent = firstName(ME.name); $("lnRole").textContent = isT() ? "معلّم" : "طالب";
    const wm = document.querySelector("#lnHome .wm span"); if (wm && isT() && !subjList().includes(FIN)) wm.textContent = subjList().join(" · ");   // معلّم مادة أخرى يرى مادته لا «الثقافة المالية»
    $("lnG").classList.remove("hide"); $("lnG").innerHTML = `${ic("layers", "sm")}${GN(G)}`;
  }

  // ===================== الدخول: معلّم أم طالب =====================
  // لا نموذج تسجيل: بيانات القسم العام من الحساب نفسه، ونوع الحساب يحدد الواجهة (معلّم / طالب)
  async function syncMe() {
    let r; try { r = await rpcFetch("account_visitor", { p_vid: VID }); } catch (e) { r = { ok: false, error: e.message }; }
    if (!r || !r.ok) {
      if (r && (r.code === "AUTH" || r.code === "NO_ROLE")) { location.replace("index.html"); return false; }
      if (r && r.code === "SURVEY") { location.replace("survey.html"); return false; }
      $("ln").innerHTML = `<div class="card pad">${esc((r && r.error) || "تعذّر التحميل — تحقّق من الإنترنت وأعد المحاولة.")}</div>`; return false;
    }
    const mine = (r.grades || []).map(String);
    GRADES = mine.length ? ALLG.filter((g) => mine.includes(g[0])) : ALLG.slice();
    if (!GRADES.some((g) => g[0] === G)) setGrade(GRADES[0][0]);
    ME = { name: r.name, role: r.role, grade: G, subjects: (r.subjects || []).map(String) }; ls.set("nitajati_pub_me", ME);
    return true;
  }

  // ===================== الرئيسية =====================
  const tile = (go, icon, t, s, badge, cls) => `<button class="tile ${cls || ""}" data-go="${go}"><span class="tl-i">${ic(icon, "lg")}</span><span class="tl-t"><b>${t}</b><span>${s}</span></span>${badge ? `<span class="tl-b">${badge}</span>` : ""}</button>`;
  async function home() {
    await loadIdx(); LR.loadOrders(VID).then(() => {});
    const idx = cur().idx, t = isT();
    const pick = (id, lbl, opts, val) => `<label class="gp"><span>${lbl}</span><select id="${id}">${opts.map(([v, n]) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
    let h = `<section class="greet"><div class="gr-row"><h1>أهلًا ${t ? "أستاذ/ة " : ""}${esc(firstName(ME.name))}</h1>
      <div class="gr-pick">${GRADES.length > 1 ? pick("pkGr", "الصف", GRADES.map(([g, n]) => [g, n]), G) : ""}${pick("pkSub", "المادة", subjList().map((x) => [x, x]), curSubj())}${pick("pkTerm", "الفصل", TERMS, TERM)}</div></div>
      ${t || !ready() ? "" : (() => { const stk = streak(), mk = mistakesAll().length; return `<div class="kpis sm"><div class="kpi"><b class="num">${stk}</b><span>${stk === 1 ? "يوم" : "أيام"} متتالية</span></div><div class="kpi"><b class="num">${Object.values(P.q).reduce((a, s) => a + s.n, 0)}</b><span>سؤالًا حللته</span></div>
        <div class="kpi"><b class="num">${mk}</b><span>في دفتر أخطائي</span></div><div class="kpi"><b class="num">${Object.keys(P.diag).length}/${idx.units.length}</b><span>تشخيص الوحدات</span></div></div>`; })()}</section>`;
    const sg = t ? subGrades() : [], dg = docGr(), dHere = t && LearnPlan.has(G, curSubj());
    const subOk = () => `<div class="sub-ok">${ic("check", "sm")}<span><b>${sg.every(isGift) ? "اشتراكك هدية من نتاجاتي" : "اشتراكك فعّال"}${until() ? " حتى " + dmy(until()) : ""}</b> · الصفوف: ${sg.sort((a, b) => a - b).map((g) => GN(g).replace("الصف ", "")).join("، ")}</span>${sg.length === 6 ? "" : `<button class="btn outline sm" data-go="plans">وسّع اشتراكك</button>`}</div>`;
    const docTile = () => tile("plan", "cal", "الخطة الدراسية وتحليل المحتوى ودفتر التحضير", dHere ? "ثلاثة ملفات كاملة لمبحثك، مكتوب عليها اسمك ومدرستك وجاهزة للطباعة" : dg.length ? "جاهزة الآن " + grFor(dg) + "، وباقي صفوفك وموادك قيد التجهيز" : "نجهّزها لصفوفك وموادك، وستظهر هنا فور جاهزيتها", dg.length ? "جديد" : "قريبًا", "first");
    if (!ready()) {
      if (t) h += (sg.length ? subOk() : "") + `<div class="tiles">${docTile()}</div>`;
      h += `<div class="card pad soon">${ic("clock", "lg")}<div><h3>${esc(curSubj())} — ${TERMS.find((x) => x[0] === TERM)[1]}</h3>
        <p>${dHere ? "أوراق العمل والاختبارات والسجلات والملزمة لهذه المادة قيد التجهيز، وستظهر هنا فور جاهزيتها." : "نجهّز محتوى هذه المادة الآن، وسيظهر هنا فور جاهزيته."}</p>
        <div class="row wrap" style="gap:8px">${subjList().includes(FIN) && READY.some((x) => x.startsWith(FIN + "|")) ? `<button class="btn primary" id="toFin">افتح ${FIN} — الفصل الأول</button>` : ""}${t && (dg.length || finOn()) ? `<button class="btn outline" data-go="plans">الاشتراك والأسعار</button>` : ""}</div></div></div>`;
      $("ln").innerHTML = h; wire(); wirePick();
      if ($("toFin")) $("toFin").onclick = () => { SUBJ = FIN; TERM = (READY.find((x) => x.startsWith(FIN + "|")) || FIN + "|1").split("|")[1]; ls.set("nitajati_subj", SUBJ); ls.set("nitajati_term", TERM); route(); };
      return;
    }
    if (t) {
      h += sg.length ? subOk()
        : `<div class="sub-cta"><div class="sc-t"><span class="pill gold">عرض الفصل</span><h3>كل شيء لكل الصفوف بـ <b class="num">${jn(PR.capAll)}</b> ${PR.capAll >= 3 && PR.capAll <= 10 ? "دنانير" : "دينار"} فقط</h3><p>سجلاتك الثمانية، وأوراق عمل بنماذج متعددة ولكل طالب، واختباراتك بترويستك، وملزمة كل صف${dg.length ? "، ومعها الخطة والتحليل ودفتر التحضير " + grFor(dg) : ""} — طوال الفصل. أي أقل من 30 قرشًا في الأسبوع.</p></div>
          <div class="sc-b"><button class="btn gold lg" data-go="plans">اشترك الآن</button><span class="tiny">أو اختر ما تحتاجه فقط — يبدأ من ${jt(Math.min(PR.rec1, PR.wl))}</span></div></div>`;
      h += `<div class="tiles">${docTile()}
        ${tile("build", "file", "أوراق العمل والاختبارات", "اسحب أو اختر الأسئلة · مفتاح وجدول مواصفات · نماذج متعددة ولكل طالب · متمايزة", "الأكثر استخدامًا", "hot")}
        ${tile("records", "award", "السجلات الرسمية", "8 سجلات بأسماء طلابك ونتاجات الكتاب حرفيًّا — جاهزة على A4", "")}
        ${tile("lessons", "book", "ملزمة الدروس", "تلخيص بصري لكل درس: مفاهيم ومخططات وخرائط ذهنية — للعرض والطباعة", "")}
        ${tile("diag", "target", "الاختبارات التشخيصية", "اختبار لكل وحدة للطباعة أو لتجربته إلكترونيًّا", "")}
        ${tile("plans", "key", "الاشتراك والأسعار", "اختر الصفوف والخدمات بنفسك · أو كل شيء بـ" + jt(PR.capAll), sg.length ? "مشترك" : "من " + jt(Math.min(PR.rec1, PR.wl)), "gold")}
        ${tile("saas", "users", "منصة كاملة لطلابك", "اختبارات إلكترونية محمية ورصد تلقائي للنتاجات وتقارير لكل طالب", "")}</div>`;
      if (!sg.length) h += whyBlock();
      h += unitsBlock(true);
    } else {
      const mk = mistakesAll().length;
      h += `<div class="tiles">${tile("lessons", "book", "دروسي", "شرح مصمّم لكل درس: المفاهيم والمخططات وأهم ما تعلّمته", "")}
        ${tile("smart", "spark", "تدرّب", "10 أسئلة ذكية من الدروس التي تحتاجها أكثر — بشرح فوري", "", "hot")}
        ${tile("diag", "target", "اختبر نفسك", "تشخيص لكل وحدة يرتّب لك خطة المراجعة", "")}
        ${tile("mistakes", "flag", "دفتر أخطائي", mk ? mk + " سؤالًا تحتاج إتقانه" : "فارغ — أحسنت", mk ? String(mk) : "")}
        ${tile("progress", "chart", "تقدّمي", "دقّتك في كل درس وسلسلة أيامك", "")}
        ${tile("plans", "printer", "ملزمتي للطباعة", "ملزمة الصف كاملة بـ" + jt(PR.book) + " طوال الفصل", has(G, "book") ? (isGift(G) ? "هدية" : "مفعّلة") : jt(PR.book), "gold")}</div>`;
      h += unitsBlock(false);
    }
    $("ln").innerHTML = h; wire(); wirePick();
    document.querySelectorAll('.tile[data-go="smart"]').forEach((b) => (b.onclick = () => practice("smart")));
    document.querySelectorAll('.tile[data-go="mistakes"]').forEach((b) => (b.onclick = () => practice("mistakes")));
    document.querySelectorAll('.tile[data-go="saas"]').forEach((b) => (b.onclick = () => window.open(C.WHATSAPP || "#", "_blank", "noopener")));
  }
  function wirePick() {
    if ($("pkGr")) $("pkGr").onchange = (e) => { setGrade(e.target.value); route(); };
    $("pkSub").onchange = (e) => { SUBJ = e.target.value; ls.set("nitajati_subj", SUBJ); route(); };
    $("pkTerm").onchange = (e) => { TERM = e.target.value; ls.set("nitajati_term", TERM); route(); };
  }
  function whyBlock() {
    return `<section class="why"><h2>${ic("spark")} ماذا تكسب عندما تشترك؟</h2>
      <div class="why-g">
        <div><span>${ic("clock")}</span><b>ساعات إعداد أقل كل أسبوع</b><p>ورقة عمل أو اختبار بمفتاحه وجدول مواصفاته وربط كل سؤال بنتاجه — في دقيقة، من بنك مبني على الكتاب سؤالًا سؤالًا.</p></div>
        <div><span>${ic("shield")}</span><b>نموذج لكل طالب</b><p>أسئلة وترتيب مختلفان لكل طالب يحدّان من النقل، ومفتاح مجمّع يصحّح به الصفّ كلّه بسرعة.</p></div>
        <div><span>${ic("layers")}</span><b>تعليم متمايز بضغطة</b><p>ثلاث أوراق للنتاج نفسه: داعمة وأساسية ومتقدّمة — تثبت بها التمايز أمام المشرف.</p></div>
        <div><span>${ic("award")}</span><b>سجلاتك الرسمية جاهزة</b><p>التجميعي والتفصيلي وقائمة الشطب والقياس بالأدوات والتقدير اللفظي والحضور والرصد اليومي — بأسماء طلابك وترويسة مدرستك ونتاجات الكتاب حرفيًّا.</p></div>
        <div><span>${ic("file")}</span><b>اختباراتك بترويستك</b><p>الأول والنهائي باسمك ومدرستك والتاريخ الذي تريده، دون اسم المنصة، وبألوان تبقى واضحة بالأبيض والأسود.</p></div>
        <div><span>${ic("book")}</span><b>ملزمة لطلابك</b><p>تلخيص كامل لكل درس بالمخططات والخرائط الذهنية والأمثلة ومسرد المصطلحات — تطبعها وتوزّعها.</p></div></div>
      <table class="cmp-t"><thead><tr><th></th><th>مجانًا</th><th class="pro">مشترك</th></tr></thead><tbody>
        <tr><td>تصفّح كل الصفوف والدروس والملزمة على الشاشة</td><td>✓</td><td class="pro">✓</td></tr>
        <tr><td>ورقة عمل أو اختبار بنموذج واحد (حتى 20 سؤالًا) باسم المنصة</td><td>10 دروس يوميًا</td><td class="pro">✓</td></tr>
        <tr><td>نماذج متعددة (2–4) أو نموذج لكل طالب بمفتاح مجمّع</td><td>—</td><td class="pro">✓</td></tr>
        <tr><td>أوراق متمايزة بثلاثة مستويات وأكثر من 20 سؤالًا</td><td>—</td><td class="pro">✓</td></tr>
        <tr><td>الاختبار الأول والنهائي بترويستك دون اسم المنصة</td><td>معاينة</td><td class="pro">✓</td></tr>
        ${docGr().length ? `<tr><td>الخطة الدراسية وتحليل المحتوى ودفتر التحضير (${grFor(docGr())})</td><td>معاينة</td><td class="pro">✓</td></tr>` : ""}
        <tr><td>السجلات الرسمية الثمانية بأسماء طلابك</td><td>معاينة</td><td class="pro">✓</td></tr>
        <tr><td>طباعة ملزمة الصف كاملة</td><td>معاينة</td><td class="pro">✓</td></tr></tbody></table>
      <div class="why-cta"><button class="btn gold lg" data-go="plans">اشترك بـ${jt(PR.capAll)} لكل شيء</button><span class="tiny">الدفع عبر CliQ · التفعيل بعد التأكد من التحويل · صالح حتى نهاية الفصل</span></div></section>`;
  }
  function cmpTable() { const R = [["تتصفّح الدروس على الشاشة", "✓"], ["ورقة عمل أو اختبار بنموذج واحد (لحد 20 سؤال)", "10 دروس باليوم"], ["نموذج لكل طالب، أو 2–4 نماذج مع المفتاح", "—"], ["أوراق متمايزة، وأكثر من 20 سؤال", "—"], ...(docGr().length ? [["الخطة وتحليل المحتوى ودفتر التحضير " + grFor(docGr()), "معاينة"]] : []), ["السجلات الثمانية بأسماء طلابك", "معاينة"], ["اختباراتك بترويستك وبدون اسم المنصة", "معاينة"], ["طباعة ملزمة الصف كاملة", "معاينة"]];
    return `<section class="why"><h2>${ic("spark")} شو الفرق لما تشترك؟</h2><table class="cmp-t"><thead><tr><th></th><th>مجانًا</th><th class="pro">مشترك</th></tr></thead><tbody>${R.map(([t, f]) => `<tr><td>${t}</td><td>${f}</td><td class="pro">✓</td></tr>`).join("")}</tbody></table></section>`; }
  function unitsBlock(t) {
    const idx = cur().idx;
    return idx.units.map((u) => `<div class="lbl" style="margin:22px 0 8px">الوحدة ${u.seq}: ${esc(u.title)}</div><div class="ln-grid">` +
      idx.lessons.filter((l) => l.u === u.seq).map((l) => { const s = lessonStat(l.code), dr = P.diag[u.seq] && P.diag[u.seq].per[l.code], weak = !t && dr && dr[0] / dr[1] < 0.67;
        return `<div class="card pad ln-l ${weak ? "weak" : ""}"><b>الدرس ${l.l}: ${esc(l.title)}</b><span class="tiny">${t ? l.n + " سؤالًا · صفحات الكتاب " + l.pages[0] + "–" + l.pages[1] : s.n ? `حللت ${s.n} سؤالًا بدقّة ${s.acc}٪` : "لم تتدرّب بعد"}${weak ? " · يحتاج مراجعة" : ""}</span>
          ${!t && s.n ? `<div class="bar" style="margin-top:8px"><i style="width:${s.acc}%"></i></div>` : ""}
          <div class="row wrap" style="margin-top:10px;gap:6px">${t ? `<button class="btn primary sm" data-ws="${l.code}">${ic("printer", "sm")}ورقة عمل</button>` : `<button class="btn primary sm" data-pr="${l.code}">تدرّب</button>`}<button class="btn ghost sm" data-go="lesson/${l.code}">${ic("book", "sm")}${l.bk ? "الملزمة" : "الشرح"}</button></div></div>`; }).join("") +
      (t ? `<div class="card pad ln-l ln-dg"><b>اختبار تشخيصي للوحدة ${u.seq}</b><span class="tiny">أسئلة من كل درس لمعرفة مستوى صفّك</span><div class="row wrap" style="margin-top:10px;gap:6px"><button class="btn outline sm" data-ws="U${u.seq}">${ic("printer", "sm")}اطبعه</button><button class="btn ghost sm" data-dg="${u.seq}">جرّبه</button></div></div>` : "") + "</div>").join("");
  }

  // ===================== الدروس والملزمة =====================
  async function lessonsPage() {
    await loadIdx(); await LR.loadOrders(VID); const idx = cur().idx, any = idx.lessons.some((l) => l.bk);
    let h = crumb(isT() ? "ملزمة الدروس" : "دروسي", GN(G) + " · " + idx.lessons.length + " درسًا") + gradeChips();
    if (any) h += `<div class="bk-print"><span>${ic("printer")}</span><div class="grow"><b>ملزمة ${GN(G)} كاملة</b><span class="tiny">غلاف وفهرس وكل الدروس بالمخططات والخرائط الذهنية ومسرد المصطلحات و«أختبر نفسي» بإجاباتها — A4</span></div>
      <button class="btn ${has(G, "book") ? "primary" : "outline"}" id="bkAll">${has(G, "book") ? "اطبع الملزمة" : "معاينة الملزمة"}</button>${has(G, "book") ? "" : `<button class="btn gold" id="bkBuy">اطبعها بدينار</button>`}</div>`;
    h += idx.units.map((u) => `<div class="lbl" style="margin:20px 0 8px">الوحدة ${u.seq}: ${esc(u.title)}</div><div class="ln-grid">` + idx.lessons.filter((l) => l.u === u.seq).map((l) =>
      `<button class="card pad ln-l lsn" data-go="lesson/${l.code}"><span class="pill">${ic("book", "sm")} الدرس ${l.l}</span><b>${esc(l.title)}</b><span class="tiny">${l.outcomes.length} نتاجات · صفحات الكتاب ${l.pages[0]}–${l.pages[1]}</span></button>`).join("") + "</div>").join("");
    $("ln").innerHTML = h; wire();
    if ($("bkAll")) $("bkAll").onclick = () => printBooklet();
    if ($("bkBuy")) $("bkBuy").onclick = () => buy([G], ["book"], () => lessonsPage());
  }
  // الملزمة المطبوعة يجهّزها الخادم: كاملة باسم المشترك ورقم طلبه، أو معاينة أول 10 صفحات لغيره
  async function printBooklet() {
    const idx = cur().idx;
    toast("جارٍ تجهيز الملزمة…");
    const win = window.open("", "_blank");   // نفتح النافذة فورًا مع الضغطة حتى لا يحجبها المتصفح
    if (win) win.document.write('<p dir="rtl" style="font:16px Tahoma,sans-serif;padding:30px">جارٍ تجهيز الملزمة…</p>');
    let r; try { r = await rpcFetch("booklet_print", { p_grade: G, p_vid: VID }); if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر التحميل"); }
    catch (e) { if (win) win.close(); toast(e.message, true); return; }
    const items = r.lessons.map((x) => { const l = idx.lessons.find((y) => y.code === x.code) || {};
      return { d: x.data, meta: { gradeName: GN(G), unit: l.u, lesson: l.l, unitTitle: (idx.units.find((u) => u.seq === l.u) || {}).title, pages: l.pages } }; });
    const w = Booklet.print(items, { gradeName: GN(G), subject: idx.subject, owner: r.locked ? "" : (r.owner || ME.name), win },
      r.locked ? "معاينة أول 10 صفحات — اشترك لعرض الملزمة كاملة وطباعتها" : null);
    if (r.locked && w) {
      const left = Math.max(0, r.total - r.lessons.filter((x) => !x.partial).length);
      const sec = w.document.createElement("section"); sec.className = "pg";
      sec.innerHTML = `<div style="text-align:center;padding:30mm 10mm;line-height:2"><h2 style="font-size:26px;color:#06402a">انتهت المعاينة المجانية</h2><p style="font-size:17px">باقي الملزمة (${left} ${left > 10 ? "درسًا" : "دروس"}) يظهر بعد الاشتراك.<br>ارجع للمنصة واضغط «اشترك» لعرضها كاملة وطباعتها.</p></div>`;
      const ans = w.document.querySelectorAll("section.pg"); const last = ans[ans.length - 1]; last.parentNode.insertBefore(sec, last);
    }
    if (!r.locked) ping("sheet");
  }
  async function lessonPage(code) {
    await loadIdx(); const l = lessonOf(code); if (!l) { location.hash = ""; return; }
    const idx = cur().idx, u = idx.units.find((x) => x.seq === l.u), s = lessonStat(code), t = isT();
    const bar = `<div class="lsn-bar"><button class="btn primary sm" data-pr="${code}">${ic("spark", "sm")}تدرّب على الدرس</button>${t ? `<button class="btn outline sm" data-ws="${code}">${ic("printer", "sm")}ورقة عمل</button>` : ""}
      ${l.bk ? `<button class="btn ghost sm" id="bkP">${ic("printer", "sm")}اطبع ملزمة الصف</button>` : ""}<span class="grow"></span>${s.n ? `<span class="tiny">حللت ${s.n} سؤالًا بدقّة ${s.acc}٪</span>` : ""}</div>`;
    $("ln").innerHTML = crumb("الدرس " + l.l + ": " + esc(l.title), "الوحدة " + l.u + " · صفحات الكتاب " + l.pages[0] + "–" + l.pages[1]) + '<div class="card pad tiny">جارٍ التحميل…</div>';
    let h = crumb("الدرس " + l.l + ": " + esc(l.title), GN(G) + " · الوحدة " + l.u + " · صفحات الكتاب " + l.pages[0] + "–" + l.pages[1]) + bar;
    if (l.bk) {
      let r; try { r = await bkData(code); } catch (e) { $("ln").innerHTML = h + `<div class="card pad">${esc(e.message || "تعذّر التحميل — تحقّق من الإنترنت.")}</div>`; wire(); return; }
      const lockCard = `<div class="card pad bk-lock" style="margin-top:14px;text-align:center;border:2px solid var(--gold)"><h3 style="font-size:17px">${ic("lock", "sm")} باقي ${r.data.booklet ? "هذا الدرس" : "شرح هذا الدرس"} للمشتركين</h3>
        <p class="tiny" style="margin:6px 0 10px;line-height:1.9">المعاينة المجانية تشمل أول 10 صفحات من الملزمة. اشترك لعرض كل الدروس وطباعة الملزمة كاملة.</p><button class="btn gold" id="bkLockBuy">اشترك الآن</button></div>`;
      if (r.data.booklet) h += Booklet.render(r.data, { gradeName: GN(G), unit: l.u, lesson: l.l, unitTitle: u && u.title, pages: l.pages }, false) + (r.locked ? lockCard : "");
      else h += `<div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:8px">${ic("target", "sm")} نتاجات الدرس</h3><ol class="ln-outs">${(r.data.outcomes || l.outcomes).map((o) => `<li>${esc(o)}</li>`).join("")}</ol></div>` + lockCard;
    } else {
      await res(); const r = resOf(l), yt = ytId(r.video);
      if (yt) { h += `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="فيديو الدرس" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`; ping("video"); }
      else if (r.video) h += `<a class="btn primary" target="_blank" rel="noopener" href="${esc(r.video)}">${ic("video", "sm")}شاهد فيديو الشرح</a>`;
      if (r.summary) h += `<div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:8px">${ic("book", "sm")} ملخص الدرس</h3><div class="sum">${esc(r.summary)}</div></div>`;
      h += `<div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:8px">${ic("target", "sm")} نتاجات الدرس</h3><ol class="ln-outs">${l.outcomes.map((o) => `<li>${esc(o)}</li>`).join("")}</ol></div>`;
    }
    h += `<div class="row wrap" style="margin:16px 0 6px;gap:8px">${bar.replace('class="lsn-bar"', 'class="lsn-bar end"').replace('id="bkP"', 'id="bkP2"')}</div>`;
    $("ln").innerHTML = h; wire();
    ["bkP", "bkP2"].forEach((id) => { if ($(id)) $(id).onclick = async () => { await LR.loadOrders(VID); await printBooklet(); if (!has(G, "book")) setTimeout(() => buy([G], ["book"]), 400); }; });
    if ($("bkLockBuy")) $("bkLockBuy").onclick = () => (isT() ? (location.hash = "#plans") : buy([G], ["book"], () => { cur().bk = {}; lessonPage(code); }));
    window.scrollTo(0, 0);
  }

  // ===================== التقدّم =====================
  async function progressPage() {
    await loadIdx(); const idx = cur().idx, stk = streak();
    let h = crumb("تقدّمي", GN(G)) + `<div class="kpis"><div class="kpi"><b class="num">${stk}</b><span>أيام متتالية</span></div><div class="kpi"><b class="num">${Object.values(P.q).reduce((a, s) => a + s.n, 0)}</b><span>سؤالًا حللته</span></div><div class="kpi"><b class="num">${mistakesAll().length}</b><span>في دفتر أخطائي</span></div></div>`;
    h += idx.units.map((u) => `<div class="lbl" style="margin:18px 0 8px">الوحدة ${u.seq}: ${esc(u.title)}${P.diag[u.seq] ? ` · التشخيص ${P.diag[u.seq].pct}٪` : ""}</div>` + idx.lessons.filter((l) => l.u === u.seq).map((l) => { const s = lessonStat(l.code);
      return `<div class="pg-row"><span class="grow">الدرس ${l.l}: ${esc(l.title)}</span><span class="bar" style="width:140px"><i style="width:${s.acc || 0}%"></i></span><b class="num" style="width:54px;text-align:left">${s.n ? s.acc + "٪" : "—"}</b><button class="btn ghost sm" data-pr="${l.code}">تدرّب</button></div>`; }).join("")).join("");
    $("ln").innerHTML = h; wire();
  }

  // ===================== التدريب (بتصحيح وشرح فوري) =====================
  const DORD = { "سهل": 1, "متوسط": 2, "صعب": 3 };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  async function pool(what) {
    await loadIdx(); const idx = cur().idx;
    if (what === "mistakes") { const ids = mistakesAll(), codes = [...new Set(ids.map((i) => i.split("-")[0]))].filter((c) => idx.lessons.some((l) => l.code === c)); const all = (await Promise.all(codes.map(bank))).flat(); return all.filter((q) => ids.includes(q.id)); }
    if (what === "smart") {
      const sc = idx.lessons.map((l) => { const s = lessonStat(l.code), dr = Object.values(P.diag).map((d) => d.per[l.code]).find(Boolean);
        const acc = dr ? dr[0] / dr[1] : s.n ? s.acc / 100 : 0.5; return { l, w: (1.2 - acc) * (0.5 + Math.random()) }; }).sort((a, b) => b.w - a.w).slice(0, 3);
      return (await Promise.all(sc.map((x) => bank(x.l.code)))).flat();
    }
    return bank(what);
  }
  const R = { qs: [], i: 0, ok: 0, done: 0, what: "" };
  async function practice(what) {
    let all; try { all = await pool(what); } catch (e) { loadErr(e, "تعذّر تحميل الأسئلة — تحقّق من الإنترنت"); return; }
    if (!all.length) { toast(what === "mistakes" ? "دفتر أخطائك فارغ — أحسنت!" : "لا أسئلة"); return; }
    const score = (q) => { const s = P.q[q.id]; return (isMistake(q.id) ? 3 : !s ? 2 : s.ok / s.n < 0.6 ? 1.5 : s.last > Date.now() - 2 * 864e5 ? 0.2 : 0.8) * (0.4 + Math.random()); };
    const pick = all.map((q) => ({ q, s: score(q) })).sort((a, b) => b.s - a.s).slice(0, 10).map((x) => x.q).sort((a, b) => DORD[a.d] - DORD[b.d]);
    Object.assign(R, { qs: pick, i: 0, ok: 0, done: 0, what }); location.hash = "#/practice"; drawQ();
  }
  function drawQ() {
    const q = R.qs[R.i], n = R.qs.length, l = lessonOf(q.id.split("-")[0]);
    const opts = shuffle(q.opts.map((t, k) => ({ t, k })));
    $("ln").innerHTML = `<div class="crumb"><button class="iconbtn" id="pX" aria-label="إنهاء">${ic("x")}</button><div><h2>${R.what === "mistakes" ? "دفتر أخطائي" : "تدريب"} · ${R.i + 1} من ${n}</h2>
        <div class="tiny">الدرس ${l.l}: ${esc(l.title)} · ${esc(q.d)} · صحيح ${R.ok} من ${R.done}</div></div></div>
      <div class="bar" style="margin-bottom:14px"><i style="width:${(R.i / n) * 100}%"></i></div>
      <div class="card pad pq"><div class="stem">${esc(q.s)}</div>${tbl(q.tb)}<div class="opts">${opts.map((o, j) => `<button class="opt" data-k="${o.k}"><span class="L">${L[j]}</span><span class="grow">${esc(o.t)}</span></button>`).join("")}</div><div id="pFb"></div></div>`;
    $("pX").onclick = endPractice;
    document.querySelectorAll(".pq .opt").forEach((b) => (b.onclick = () => answer(+b.dataset.k)));
    calcOn(() => { const nx = document.getElementById("pN"); return { el: document.querySelector("#ln .pq"), label: "تدريب · " + (R.i + 1) + " من " + R.qs.length, next: nx ? () => nx.click() : "off" }; });
  }
  // الآلة الحاسبة العلمية (fx-82MS) بجانب السؤال دون أن تغطيه
  function calcOn(q) { if (window.NitajatiCalc) window.NitajatiCalc.attach({ root: $("ln"), q }); }
  function calcOff() { if (window.NitajatiCalc) window.NitajatiCalc.detach(); }
  function answer(k) {
    const q = R.qs[R.i], good = k === q.c; R.done++; if (good) R.ok++; record(q.id, good);
    document.querySelectorAll(".pq .opt").forEach((b) => { b.disabled = true; b.classList.add("rvo"); const kk = +b.dataset.k; if (kk === q.c) b.classList.add("is-ok"); if (kk === k && !good) b.classList.add("is-bad"); });
    const last = R.i === R.qs.length - 1;
    $("pFb").innerHTML = `<div class="pfb ${good ? "ok" : "bad"}"><b>${good ? "إجابة صحيحة، أحسنت!" : "إجابة خاطئة — الصحيحة بالأخضر"}</b><p class="ln-e">${esc(q.e)}</p>
      <button class="btn primary" id="pN">${last ? "النتيجة" : "التالي"}${ic("left", "sm")}</button></div>`;
    $("pN").onclick = () => { if (last) endPractice(); else { R.i++; drawQ(); window.scrollTo(0, 0); } }; $("pN").focus();
  }
  function endPractice() {
    calcOff();
    if (R.done) ping("practice", R.done);
    const n = R.done, p = n ? Math.round((R.ok / n) * 100) : 0, mk = mistakesAll().length;
    if (!n) { location.hash = ""; return; }
    $("ln").innerHTML = crumb("نتيجة التدريب") + `<div class="card pad" style="text-align:center"><div class="score-ring" style="--p:${p}"><div><div><b class="num">${R.ok}/${n}</b><span class="tiny">${p}٪</span></div></div></div>
      <p class="muted">${p >= 85 ? "ممتاز! أنت تتقن هذه الأسئلة." : p >= 60 ? "جيد — راجع أخطاءك لترتفع أكثر." : "لا بأس — راجع ملزمة الدرس ثم أعد المحاولة."}</p>
      <div class="row wrap" style="justify-content:center;margin-top:10px;gap:8px"><button class="btn primary" data-pr="${R.what}">تدريب جديد</button>${mk ? `<button class="btn outline" data-pr="mistakes">دفتر أخطائي (${mk})</button>` : ""}<button class="btn ghost" data-go="">الرئيسية</button></div></div>`;
    wire();
  }

  // ===================== الاختبار التشخيصي =====================
  async function diagSet(u, per) {
    await loadIdx(); const ls2 = cur().idx.lessons.filter((l) => l.u === u), k = per || (ls2.length >= 6 ? 2 : 3), out = [];
    await Promise.all(ls2.map((l) => bank(l.code)));
    for (const l of ls2) { const b = await bank(l.code), by = (d) => shuffle(b.filter((q) => q.d === d));
      const want = k === 2 ? ["سهل", "متوسط"] : ["سهل", "متوسط", "صعب"];
      want.forEach((d) => { const q = by(d).find((x) => !out.includes(x)) || shuffle(b.slice()).find((x) => !out.includes(x)); if (q) out.push(q); }); }
    return out;
  }
  const GD = { u: 0, qs: [], ans: {}, i: 0 };
  async function diagPick() {
    await loadIdx(); const idx = cur().idx;
    $("ln").innerHTML = crumb(isT() ? "الاختبارات التشخيصية" : "اختبر نفسك", GN(G) + " — اختر الوحدة") + gradeChips() + `<div class="ln-grid" style="margin-top:12px">${idx.units.map((u) => { const r = P.diag[u.seq];
      return `<div class="card pad ln-l"><b>الوحدة ${u.seq}: ${esc(u.title)}</b><span class="tiny">${idx.lessons.filter((l) => l.u === u.seq).length} دروس${r ? " · آخر نتيجة " + r.pct + "٪" : ""}</span>
        <div class="row wrap" style="margin-top:10px;gap:6px"><button class="btn primary sm" data-dg="${u.seq}">${isT() ? "جرّبه إلكترونيًّا" : "ابدأ"}</button>${isT() ? `<button class="btn outline sm" data-ws="U${u.seq}">${ic("printer", "sm")}اطبعه لصفّك</button>` : ""}</div></div>`; }).join("")}</div>`;
    wire();
  }
  async function diagnostic(u) {
    let qs2; try { qs2 = await diagSet(u); } catch (e) { loadErr(e, "تعذّر تحميل الأسئلة"); return; }
    Object.assign(GD, { u, qs: qs2, ans: {}, i: 0 }); location.hash = "#/diagrun"; drawD();
  }
  function drawD() {
    const q = GD.qs[GD.i], n = GD.qs.length, u = cur().idx.units.find((x) => x.seq === GD.u);
    if (!q.sh) q.sh = shuffle(q.opts.map((t, k) => ({ t, k })));
    $("ln").innerHTML = `<div class="crumb"><button class="iconbtn" data-go="" aria-label="إلغاء">${ic("x")}</button><div><h2>تشخيص الوحدة ${GD.u} · ${GD.i + 1} من ${n}</h2><div class="tiny">${esc(u.title)} — أجب بما تعرفه، والنتيجة في النهاية</div></div></div>
      <div class="bar" style="margin-bottom:14px"><i style="width:${(GD.i / n) * 100}%"></i></div>
      <div class="card pad pq"><div class="stem">${esc(q.s)}</div>${tbl(q.tb)}<div class="opts">${q.sh.map((o, j) => `<button class="opt" data-k="${o.k}" aria-checked="${GD.ans[q.id] === o.k}"><span class="L">${L[j]}</span><span class="grow">${esc(o.t)}</span></button>`).join("")}</div>
      <div class="row sp" style="margin-top:14px"><button class="btn ghost" id="dP" ${GD.i ? "" : "disabled"}>السابق</button><button class="btn ghost" id="dS">لا أعرف</button><button class="btn primary" id="dN">${GD.i === n - 1 ? "النتيجة" : "التالي"}</button></div></div>`;
    wire();
    document.querySelectorAll(".pq .opt").forEach((b) => (b.onclick = () => { GD.ans[q.id] = +b.dataset.k; document.querySelectorAll(".pq .opt").forEach((z) => z.setAttribute("aria-checked", z === b)); }));
    const next = () => { if (GD.i === n - 1) diagResult(); else { GD.i++; drawD(); window.scrollTo(0, 0); } };
    $("dN").onclick = next; $("dS").onclick = () => { delete GD.ans[q.id]; next(); }; $("dP").onclick = () => { GD.i--; drawD(); };
    calcOn(() => ({ el: document.querySelector("#ln .pq"), label: "تشخيص الوحدة " + GD.u + " · " + (GD.i + 1) + " من " + n, prev: GD.i ? () => $("dP").click() : "off", next: () => $("dN").click() }));
  }
  async function diagResult() {
    calcOff();
    const per = {}; let ok = 0;
    GD.qs.forEach((q) => { const c = q.id.split("-")[0], good = GD.ans[q.id] === q.c; per[c] = per[c] || [0, 0]; per[c][1]++; if (good) { per[c][0]++; ok++; } if (GD.ans[q.id] != null) record(q.id, good); });
    const pct = Math.round((ok / GD.qs.length) * 100); P.diag[GD.u] = { at: Date.now(), pct, per }; save(); ping("diag");
    const rows = Object.entries(per).map(([c, [a, n]]) => ({ l: lessonOf(c), a, n, r: a / n })).sort((x, y) => x.r - y.r);
    const lvl = (r) => (r >= 0.67 ? ["متمكّن", "open"] : r >= 0.34 ? ["يحتاج مراجعة", "warn"] : ["ابدأ به أولًا", "bad"]);
    let h = crumb("نتيجة تشخيص الوحدة " + GD.u) + `<div class="card pad" style="text-align:center"><div class="score-ring" style="--p:${pct}"><div><div><b class="num">${ok}/${GD.qs.length}</b><span class="tiny">${pct}٪</span></div></div></div>
      <p class="muted">${pct >= 80 ? "مستواك ممتاز في هذه الوحدة. حافظ عليه بالتدريب." : "هذه خطتك: ابدأ بالدروس الأضعف بالترتيب أدناه."}</p></div>
      <div class="lbl" style="margin:18px 0 8px">خطتك بالترتيب</div>` + rows.map((x, i) => { const [t, c] = lvl(x.r);
        return `<div class="card pad ln-plan" style="margin-bottom:10px"><div class="row sp wrap"><b>${i + 1}. الدرس ${x.l.l}: ${esc(x.l.title)}</b><span class="pill ${c}">${t} · ${x.a}/${x.n}</span></div>
          ${x.r < 0.67 ? `<div class="tiny" style="margin-top:6px">راجع ملزمة الدرس، ثم تدرّب على 10 أسئلة منه حتى تصل دقّتك إلى 80٪ فأكثر.</div>` : ""}
          <div class="row wrap" style="margin-top:8px;gap:6px">${x.r < 0.67 ? `<button class="btn ghost sm" data-go="lesson/${x.l.code}">${ic("book", "sm")}الملزمة</button>` : ""}<button class="btn ${x.r < 0.67 ? "primary" : "outline"} sm" data-pr="${x.l.code}">تدرّب</button></div></div>`; }).join("") +
      `<details class="card pad" style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">مراجعة الإجابات مع الشرح</summary>` + GD.qs.map((q, i) => { const a = GD.ans[q.id], good = a === q.c;
        return `<div class="ln-rv ${good ? "ok" : "bad"}"><div class="tiny">${i + 1}. ${good ? "صحيحة" : a == null ? "لم تُجب" : "خاطئة"}</div><b>${esc(q.s)}</b>${tbl(q.tb)}
          <div class="tiny" style="margin-top:4px">${a != null && !good ? "إجابتك: " + esc(q.opts[a]) + " · " : ""}الصحيحة: <b>${esc(q.opts[q.c])}</b></div><p class="ln-e">${esc(q.e)}</p></div>`; }).join("") + "</details>";
    $("ln").innerHTML = h; wire();
  }

  // ===================== مصمّم ورقة العمل / الاختبار =====================
  const BD = {};
  function resetBD() { Object.assign(BD, { g: G, kind: "worksheet", lessons: [], mode: "random", n: 15, mix: "bal", picked: [], drawn: [], title: "", teacher: "", school: "", duration: "", showOutcome: false, explain: true, fo: "", fd: "", q: "",
    forms: 1, names: "", diff: false, wl: { on: false, exam: "الاختبار الأول" } }); }
  resetBD();
  const MIX = { bal: [0.3, 0.43, 0.27], easy: [0.5, 0.35, 0.15], hard: [0.15, 0.4, 0.45] };
  const ocOf = (q) => { const l = lessonOf(q.id.split("-")[0]); return { oc: "د" + l.u + "." + l.l + "/ن" + q.o, ot: l.outcomes[q.o - 1] || "", lesson: "الدرس " + l.l + ": " + l.title, l }; };
  function drawSet(n, mx, exclude) {
    n = Math.min(n, BD.lessons.reduce((a, c) => a + cur().bank[c].length, 0));
    const want = { "سهل": Math.round(n * mx[0]), "صعب": Math.round(n * mx[2]) }; want["متوسط"] = n - want["سهل"] - want["صعب"];
    const out = [], byL = {}, ex = exclude || new Set();
    BD.lessons.forEach((c) => (byL[c] = shuffle(cur().bank[c].slice()).sort((a, b) => (ex.has(a.id) ? 1 : 0) - (ex.has(b.id) ? 1 : 0))));
    ["سهل", "متوسط", "صعب"].forEach((d) => { let k = want[d], guard = 0; while (k > 0 && guard++ < 500) { for (const c of BD.lessons) { if (k <= 0) break; const q = byL[c].find((x) => x.d === d && !out.includes(x)); if (q) { out.push(q); k--; } } if (!BD.lessons.some((c) => byL[c].some((x) => x.d === d && !out.includes(x)))) break; } });
    BD.lessons.flatMap((c) => byL[c]).forEach((q) => { if (out.length < n && !out.includes(q)) out.push(q); });
    return out.sort((a, b) => DORD[a.d] - DORD[b.d] || a.id.localeCompare(b.id));
  }
  async function builder(arg) {
    await loadIdx(); await LR.loadOrders(VID); const idx = cur().idx;
    if (BD.g !== G) resetBD();
    if (arg) {
      if (arg.startsWith("U")) { const u = +arg.slice(1); BD.lessons = idx.lessons.filter((l) => l.u === u).map((l) => l.code); BD.kind = "test"; BD.n = Math.min(20, BD.lessons.length * 3); }
      else if (lessonOf(arg)) { BD.lessons = [arg]; BD.kind = "worksheet"; }
      BD.picked = []; BD.drawn = []; BD.title = ""; history.replaceState(null, "", "#/build");
    }
    if (!BD.lessons.length) BD.lessons = [idx.lessons[0].code];
    await loadMys(); if (!BD.school) BD.school = (MYS && (MYS.school_name || MYS.school_other)) || "";
    if (!BD.teacher && isT()) BD.teacher = ME.name || "";
    await Promise.all(BD.lessons.map(bank));
    const pool = BD.lessons.flatMap((c) => cur().bank[c]), avail = pool.length, pro = has(G, "ws");
    const ls2 = BD.lessons.map(lessonOf);
    const defTitle = (BD.kind === "test" ? "اختبار" : "ورقة عمل") + " — " + (ls2.length === 1 ? "الدرس " + ls2[0].l + ": " + ls2[0].title : ls2.length + " دروس");
    const lockI = pro ? "" : `<span class="pro-tag">${ic("key", "sm")}للمشتركين</span>`;
    let h = crumb("مصمّم أوراق العمل والاختبارات", GN(G) + " — كل سؤال من الكتاب ومربوط بنتاجه") + gradeChips();
    h += `<div class="bd"><aside class="card pad bd-side">
      <div class="lbl">النوع</div><div class="seg" id="bK"><button data-v="worksheet" aria-pressed="${BD.kind === "worksheet"}">${ic("file", "sm")}ورقة عمل</button><button data-v="test" aria-pressed="${BD.kind === "test"}">${ic("award", "sm")}اختبار</button></div>
      <div class="lbl" style="margin-top:14px">الدروس <span class="tiny">(درس أو أكثر)</span></div>
      <div class="bd-ls">${idx.units.map((u) => `<div class="bd-u"><b>الوحدة ${u.seq}: ${esc(u.title)}</b>${idx.lessons.filter((l) => l.u === u.seq).map((l) => `<label class="chip lchip ${BD.lessons.includes(l.code) ? "on" : ""}" title="${esc(l.title)}"><input type="checkbox" class="bL" value="${l.code}" ${BD.lessons.includes(l.code) ? "checked" : ""}>الدرس ${l.l}</label>`).join("")}</div>`).join("")}</div>
      <div class="lbl" style="margin-top:14px">طريقة اختيار الأسئلة</div><div class="seg" id="bM"><button data-v="random" aria-pressed="${BD.mode === "random"}">${ic("spark", "sm")}عشوائي من النظام</button><button data-v="manual" aria-pressed="${BD.mode === "manual"}">${ic("list", "sm")}أختارها بنفسي</button></div>
      ${BD.mode === "random" ? `<div class="fields two" style="margin-top:10px"><label class="field"><span>عدد الأسئلة</span><select class="input" id="bN">${[5, 10, 12, 15, 20, 25, 30, 40, 50].filter((x) => x <= avail).map((x) => `<option value="${x}" ${x === BD.n ? "selected" : ""}>${x}${x > 20 && !pro ? " ★" : ""}</option>`).join("")}</select></label>
        <label class="field"><span>مستوى الصعوبة</span><select class="input" id="bX"><option value="bal" ${BD.mix === "bal" ? "selected" : ""}>متوازن</option><option value="easy" ${BD.mix === "easy" ? "selected" : ""}>أسهل</option><option value="hard" ${BD.mix === "hard" ? "selected" : ""}>أصعب</option></select></label></div>
        <button class="btn primary block" id="bDraw" style="margin-top:10px">${ic("spark", "sm")}اسحب ${BD.drawn.length ? "من جديد" : "الأسئلة"}</button>` : `<p class="tiny" style="margin-top:8px">علّم الأسئلة من القائمة. ترتيبها في الورقة = ترتيب اختيارك.</p>`}
      <div class="probox"><div class="lbl">نماذج الورقة ${lockI}</div>
        <div class="seg sm" id="bF">${[1, 2, 3, 4].map((k) => `<button data-v="${k}" aria-pressed="${BD.forms === k && !BD.diff}">${k === 1 ? "نموذج واحد" : k + " نماذج"}</button>`).join("")}<button data-v="S" aria-pressed="${BD.forms === "S" && !BD.diff}">لكل طالب</button></div>
        ${BD.forms === "S" && !BD.diff ? `<label class="field" style="margin-top:8px"><span>أسماء الطلبة (اسم في كل سطر — الصقها من Excel)</span><textarea class="input" id="bNames" rows="5">${esc(BD.names)}</textarea></label><div class="tiny" id="bNc"></div>` : ""}
        <label class="check" style="margin-top:8px"><input type="checkbox" id="bDf" ${BD.diff ? "checked" : ""}> <span><b>ورقة متمايزة</b> — ثلاث أوراق للدروس نفسها: داعمة وأساسية ومتقدّمة</span></label>
        <p class="tiny" style="margin:6px 0 0">${BD.forms === "S" ? "لكل طالب أسئلة وترتيب مختلفان، والمفتاح المجمّع في آخر الملف." : BD.forms > 1 ? "النماذج مختلفة الأسئلة والترتيب، ولكل نموذج مفتاحه." : "اختر عدة نماذج للحدّ من النقل بين الطلبة."}</p></div>
      <div class="lbl" style="margin-top:16px">بيانات الورقة</div>
      <label class="field"><span>العنوان</span><input class="input" id="bT" value="${esc(BD.title)}" placeholder="${esc(defTitle)}"></label>
      ${BD.kind === "test" && BD.wl.on ? idCard() : `<div class="fields two"><label class="field"><span>المدرسة</span><input class="input" id="bS" value="${esc(BD.school)}"></label><label class="field"><span>المعلّم/ة (اختياري)</span><input class="input" id="bTe" value="${esc(BD.teacher)}"></label></div>`}
      ${BD.kind === "test" ? `<label class="field"><span>المدة (دقيقة، اختياري)</span><input class="input" id="bDu" inputmode="numeric" value="${esc(BD.duration)}"></label>` : ""}
      ${BD.kind === "test" ? `<div class="wlbox"><label class="check"><input type="checkbox" id="bWL" ${BD.wl.on ? "checked" : ""}> <span><b>ترويستي الخاصة — بدون اسم المنصة</b><span class="tiny" style="display:block">للاختبار الأول والنهائي: اسمك ومدرستك والتاريخ الذي تريده${has(G, "wl") ? " · مفعّلة لك" : " · " + jt(PR.wl) + " للصف طوال الفصل"}</span></span></label>
        ${BD.wl.on ? `<div class="fields two" style="margin-top:8px"><label class="field"><span>اسم الاختبار</span><select class="input" id="wE">${["الاختبار الأول", "الاختبار النهائي", "اختبار قصير", "امتحان تجريبي"].map((x) => `<option ${x === BD.wl.exam ? "selected" : ""}>${x}</option>`).join("")}</select></label>
          <label class="field"><span>التاريخ</span><input class="input" id="wT" value="${esc(BD.wl.date || "")}" placeholder="مثال: الأحد 2026/11/2"></label></div>
          <label class="field"><span>الشعبة</span><input class="input" id="wS" value="${esc(BD.wl.section || "")}" placeholder="أ"></label>
          <div class="fields two"><label class="field"><span>العلامة الكلية</span><input class="input" id="wM" inputmode="numeric" value="${esc(BD.wl.marks || "")}" placeholder="عدد الأسئلة"></label><label class="field"><span>الفصل</span><input class="input" id="wF" value="${esc(BD.wl.term || "الأول 2026/2027")}"></label></div>
          <p class="tiny">الاسم والمدرسة والمديرية والصف من حسابك (في «بيانات الورقة»)، والمدة من خانة المدة.</p>` : ""}</div>` : ""}
      <label class="check" style="margin-top:8px"><input type="checkbox" id="bO" ${BD.showOutcome ? "checked" : ""}> إظهار رمز النتاج بجانب كل سؤال في ورقة الطالب</label>
      <label class="check"><input type="checkbox" id="bE" ${BD.explain ? "checked" : ""}> شرح الإجابات في صفحة المفتاح</label>
    </aside><section class="bd-main"><div class="bd-bar"><b id="bCount"></b><span class="grow"></span><button class="btn ghost sm" id="bClr">مسح</button><button class="btn primary" id="bPrint">${ic("printer", "sm")}معاينة وطباعة</button></div><div id="bList"></div></section></div>`;
    $("ln").innerHTML = h; wire();
    const rerender = () => { keep(); builder().catch((e) => loadErr(e, "تعذّر تحميل الأسئلة")); };
    document.querySelectorAll("#bK button").forEach((b) => (b.onclick = () => { BD.kind = b.dataset.v; rerender(); }));
    document.querySelectorAll("#bM button").forEach((b) => (b.onclick = () => { BD.mode = b.dataset.v; rerender(); }));
    document.querySelectorAll("#bF button").forEach((b) => (b.onclick = () => { BD.forms = b.dataset.v === "S" ? "S" : +b.dataset.v; BD.diff = false; rerender(); }));
    if ($("bDf")) $("bDf").onchange = (e) => { BD.diff = e.target.checked; if (BD.diff) BD.forms = 1; rerender(); };
    if ($("bNames")) { const cnt = () => { BD.names = $("bNames").value; const n = LR.parseNames(BD.names).length; $("bNc").textContent = n ? n + " طالبًا = " + n + " نموذجًا" : "الصق الأسماء"; }; $("bNames").oninput = cnt; cnt(); }
    document.querySelectorAll(".bL").forEach((c) => (c.onchange = () => { BD.lessons = [...document.querySelectorAll(".bL:checked")].map((x) => x.value); if (!BD.lessons.length) { c.checked = true; BD.lessons = [c.value]; toast("اختر درسًا واحدًا على الأقل"); }
      BD.drawn = BD.drawn.filter((id) => BD.lessons.includes(id.split("-")[0])); BD.picked = BD.picked.filter((id) => BD.lessons.includes(id.split("-")[0])); rerender(); }));
    const keepWl = () => { if (!$("wE")) return; Object.assign(BD.wl, { exam: $("wE").value, date: $("wT").value.trim(), section: $("wS").value.trim(), marks: $("wM").value.replace(/\D/g, ""), term: $("wF").value.trim() }); };
    if ($("bWL")) $("bWL").onchange = (e) => { BD.wl.on = e.target.checked; rerender(); };
    ["wE", "wT", "wS", "wM", "wF"].forEach((id) => { if ($(id)) $(id).onchange = keepWl; });
    function keep() { if (!$("bT")) return; BD.title = $("bT").value.trim(); if ($("bS")) { BD.school = $("bS").value.trim(); BD.teacher = $("bTe").value.trim(); } BD.showOutcome = $("bO").checked; BD.explain = $("bE").checked; if ($("bDu")) BD.duration = $("bDu").value.replace(/\D/g, ""); if ($("bNames")) BD.names = $("bNames").value; keepWl(); }
    ["bT", "bS", "bTe", "bO", "bE", "bDu"].forEach((id) => { if ($(id)) $(id).onchange = keep; });
    if ($("bN")) $("bN").onchange = (e) => { BD.n = +e.target.value; };
    if ($("bX")) $("bX").onchange = (e) => { BD.mix = e.target.value; };
    if ($("bDraw")) $("bDraw").onclick = () => { BD.drawn = drawSet(BD.n, MIX[BD.mix]).map((q) => q.id); listDraw(pool); };
    $("bClr").onclick = () => { if (BD.mode === "random") BD.drawn = []; else BD.picked = []; listDraw(pool); };
    $("bPrint").onclick = () => doPrint(pool, defTitle);
    listDraw(pool);
  }
  function toPrintQ(q, perm) {   // perm: ترتيب البدائل كما قرّره الخادم، مثل "2031"
    const m = ocOf(q), ord = (perm || "0123").split("").map(Number);
    return { s: q.s, opts: ord.map((k) => q.opts[k]), c: ord.indexOf(q.c), e: q.e, d: q.d, oc: m.oc, ot: m.ot, lesson: m.lesson, tb: q.tb };
  }
  // ورقة بنموذج واحد حتى 20 سؤالًا باسم المنصة مجانية وتُطبع مباشرة.
  // النماذج المتعددة والمتمايزة وأكثر من 20 سؤالًا والترويسة الخاصة يبنيها الخادم بعد فحص الاشتراك (paper_build)
  async function doPrint(pool, defTitle) {
    if ($("bT")) { BD.title = $("bT").value.trim(); if ($("bS")) { BD.school = $("bS").value.trim(); BD.teacher = $("bTe").value.trim(); } BD.showOutcome = $("bO").checked; BD.explain = $("bE").checked; if ($("bDu")) BD.duration = $("bDu").value.replace(/\D/g, ""); if ($("bNames")) BD.names = $("bNames").value; }
    const ids = BD.mode === "random" ? BD.drawn : BD.picked; if (!ids.length) return toast(BD.mode === "random" ? "اضغط «اسحب الأسئلة» أولًا" : "اختر سؤالًا واحدًا على الأقل", true);
    const by = {}; pool.forEach((q) => (by[q.id] = q)); const n = ids.length, idx = cur().idx, g = G;
    const names = BD.forms === "S" && !BD.diff ? LR.parseNames(BD.names) : [];
    if (BD.forms === "S" && !BD.diff && !names.length) return toast("الصق أسماء الطلبة لعمل نموذج لكل طالب", true);
    const lsN = [...new Set(ids.map((id) => id.split("-")[0]))].map(lessonOf);
    const base = { kind: BD.kind, title: BD.title || defTitle, subtitle: lsN.map((l) => "الدرس " + l.l + ": " + l.title).join(" · "), subject: idx.subject, grade: idx.grade,
      school: BD.school, teacher: BD.teacher, duration: BD.duration, showOutcome: BD.showOutcome, withExplain: BD.explain };
    const wlOn = BD.kind === "test" && BD.wl.on, k = BD.diff ? 3 : BD.forms === "S" ? names.length : BD.forms;
    if (k === 1 && BD.forms !== "S" && n <= 20 && !wlOn) { PrintPro.printPro(Object.assign(base, { forms: [{ label: "", student: "", questions: ids.map((id) => toPrintQ(by[id])) }] })); ping("sheet"); return; }
    const spec = { codes: BD.lessons, ids, mode: BD.mode, mix: BD.mix, forms: k, students: BD.forms === "S" && !BD.diff, diff: !!BD.diff,
      wl: wlOn ? Object.assign({}, BD.wl, { duration: BD.duration, marks: BD.wl.marks || String(n) }) : null };   // أسماء الطلبة لا تُرسل
    const run = async () => {
      const win = window.open("", "_blank");   // تُفتح فورًا مع الضغطة حتى لا يحجبها المتصفح
      if (!win) { toast("اسمح للمتصفح بفتح نافذة جديدة للطباعة", true); return null; }
      win.document.write('<p dir="rtl" style="font:16px Tahoma,sans-serif;padding:30px">جارٍ تجهيز الورقة…</p>');
      let r; try { r = await rpcFetch("paper_build", { p_grade: g, p_spec: spec }); if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر التجهيز"); }
      catch (e) { win.close(); toast(e.message, true); return null; }
      const forms = r.forms.map((f, i) => ({ label: f.label, note: f.note, student: names[i] || "", questions: f.q.filter((x) => by[x[0]]).map((x) => toPrintQ(by[x[0]], x[1])) }));
      win.document.open();
      PrintPro.printPro(Object.assign({}, base, { win, forms }, r.wl ? { wl: r.wl } : {}, r.locked ? { locked: "معاينة أول 5 أسئلة — " + r.missing.map((m) => ITEMS[m]).join(" و") + " للمشتركين" } : {}));
      if (!r.locked) ping("sheet");
      return r;
    };
    const r = await run(); if (r && r.locked) setTimeout(() => upsell(r.missing, run), 300);
  }
  function listDraw(pool) {
    const by = {}; pool.forEach((q) => (by[q.id] = q));
    const card = (q, sel, idx, swap) => { const m = ocOf(q);
      return `<div class="bq ${sel ? "on" : ""}" data-id="${q.id}">${BD.mode === "manual" ? `<span class="bq-k">${sel ? idx : "＋"}</span>` : `<span class="bq-k">${idx}</span>`}
        <div class="grow"><div class="bq-s">${esc(q.s)}</div>${tbl(q.tb)}<div class="bq-o">${q.opts.map((t, j) => `<span class="${j === q.c ? "ok" : ""}">${L[j]}) ${esc(t)}</span>`).join("")}</div>
          <div class="bq-m"><span class="pill">${esc(m.lesson.split(":")[0])}</span><span class="pill gold" title="${esc(m.ot)}">${esc(m.oc)} · ${esc(m.ot.length > 46 ? m.ot.slice(0, 46) + "…" : m.ot)}</span><span class="pill ${q.d === "سهل" ? "open" : q.d === "صعب" ? "warn" : ""}">${esc(q.d)}</span><span class="pill">${esc(q.b)}</span></div></div>
        ${swap ? `<button class="btn ghost sm bq-sw" title="بدّله بسؤال آخر من الدرس والصعوبة نفسيهما">${ic("refresh", "sm")}</button>` : ""}</div>`; };
    let h = "";
    if (BD.mode === "random") {
      h = BD.drawn.length ? BD.drawn.filter((id) => by[id]).map((id, i) => card(by[id], true, i + 1, true)).join("") : `<div class="card pad empty-b">${ic("spark", "lg")}<b>اختر الدروس والعدد، ثم «اسحب الأسئلة»</b><span class="tiny">ستظهر هنا لتراجعها، ويمكنك تبديل أي سؤال بزر واحد.</span></div>`;
      $("bCount").textContent = BD.drawn.length ? "الأسئلة المسحوبة: " + BD.drawn.length : "";
    } else {
      const outs = [...new Set(pool.map((q) => ocOf(q).oc))];
      const vis = pool.filter((q) => (!BD.fo || ocOf(q).oc === BD.fo) && (!BD.fd || q.d === BD.fd) && (!BD.q || q.s.includes(BD.q)));
      h = `<div class="bd-f"><select class="input sm" id="fO"><option value="">كل النتاجات</option>${outs.map((o) => `<option ${o === BD.fo ? "selected" : ""}>${o}</option>`).join("")}</select>
          <select class="input sm" id="fD"><option value="">كل الصعوبات</option>${["سهل", "متوسط", "صعب"].map((d) => `<option ${d === BD.fd ? "selected" : ""}>${d}</option>`).join("")}</select>
          <input class="input sm grow" id="fQ" placeholder="بحث في نص السؤال" value="${esc(BD.q)}"><button class="btn outline sm" id="fAll">اختر الظاهر (${vis.length})</button></div>` +
        vis.map((q) => { const i = BD.picked.indexOf(q.id); return card(q, i >= 0, i + 1, false); }).join("");
      $("bCount").textContent = "اخترت " + BD.picked.length + " من " + pool.length;
    }
    $("bList").innerHTML = h;
    document.querySelectorAll(".bq").forEach((el) => {
      const id = el.dataset.id;
      if (BD.mode === "manual") el.onclick = () => { const i = BD.picked.indexOf(id); if (i >= 0) BD.picked.splice(i, 1); else BD.picked.push(id); listDraw(pool); };
      const sw = el.querySelector(".bq-sw"); if (sw) sw.onclick = (e) => { e.stopPropagation(); const q = by[id], alt = shuffle(cur().bank[id.split("-")[0]].filter((x) => x.d === q.d && !BD.drawn.includes(x.id)))[0] || shuffle(pool.filter((x) => !BD.drawn.includes(x.id)))[0];
        if (!alt) return toast("لا يوجد بديل متاح"); BD.drawn[BD.drawn.indexOf(id)] = alt.id; listDraw(pool); };
    });
    if ($("fO")) { $("fO").onchange = (e) => { BD.fo = e.target.value; listDraw(pool); }; $("fD").onchange = (e) => { BD.fd = e.target.value; listDraw(pool); };
      $("fQ").onchange = (e) => { BD.q = e.target.value.trim(); listDraw(pool); };
      $("fAll").onclick = () => { pool.filter((q) => (!BD.fo || ocOf(q).oc === BD.fo) && (!BD.fd || q.d === BD.fd) && (!BD.q || q.s.includes(BD.q))).forEach((q) => { if (!BD.picked.includes(q.id)) BD.picked.push(q.id); }); listDraw(pool); }; }
  }

  // ===================== الشراء والترغيب =====================
  function buy(grades, items, onActive) {
    const its = items.slice(), p = price(grades, its);
    const label = !isT() ? "ملزمة " + grades.map(GN).join("، ") : grades.length === 6 && p.total === PR.capAll ? "اشتراك كامل لكل الصفوف" : "اشتراك " + grades.map(GN).join("، ");
    LR.buySheet({ vid: VID, me: ME, kind: isT() ? "sub" : "book", grades, items: its, amount: p.total, label,
      perks: perks(grades, its), onActive: () => { onActive ? onActive() : route(); } });
  }
  // ما يأخذه المشترك: فائدة واضحة بأيقونة بدل سطر طويل
  function perks(grades, items) {
    const recs = items.filter((i) => i.startsWith("rec:")).map((i) => i.slice(4)), L = [];
    const dg = grades.filter((g) => isT() && LearnPlan.has(g)), fin = finOn();   // نذكر المتوفر لهذا المعلّم فقط
    if (recs.length > 1) { if (fin) L.push(["award", "سجلاتك الثمانية جاهزة بأسماء طلابك", "اطبع وسلّم، بلا رسم جداول ولا نسخ نتاجات"]);
      if (dg.length) L.push(["cal", "خطتك وتحليلك ودفتر تحضيرك", (dg.length < grades.length ? grFor(dg) + "، " : "") + "باسمك ومدرستك وبتواريخ الفصل"]); }
    else if (recs.length && fin) L.push(["award", "«" + ((LR.REC.find((r) => r[0] === recs[0]) || [])[1] || "سجل") + "» بأسماء طلابك", "لكل شعبك طوال الفصل"]);
    if (fin && items.includes("ws")) L.push(["file", "ورقة عمل أو اختبار في دقيقة", "نموذج مختلف لكل طالب، والمفتاح جاهز"]);
    if (fin && items.includes("wl")) L.push(["shield", "اختباراتك باسمك ومدرستك", "بترويستك أنت، ودون اسم المنصة"]);
    if (fin && items.includes("book")) L.push(["book", isT() ? "ملزمة الصف كاملة لطلابك" : "ملزمة صفّك كاملة", "مخططات وخرائط ذهنية وأسئلة بإجاباتها"]);
    return `<ul class="perks">${L.map(([i, t, d]) => `<li><span>${ic(i, "sm")}</span><div><b>${esc(t)}</b><small>${esc(d)}</small></div></li>`).join("")}</ul><p class="perks-g">${ic("layers", "sm")}${grades.length === 6 ? "لكل الصفوف 7–12" : grades.map(GN).map(esc).join("، ")} · حتى نهاية الفصل</p>`;
  }
  function describe(grades, items) {
    const recs = items.filter((i) => i.startsWith("rec:")).map((i) => i.slice(4)), parts = [];
    const dg = isT() && grades.some((g) => LearnPlan.has(g)), fin = finOn();
    if (recs.length) parts.push(recs.length >= 2 ? [fin || !dg ? "السجلات الرسمية الثمانية" : "", dg ? "الخطة والتحليل ودفتر التحضير" : ""].filter(Boolean).join(" و") : "سجل «" + ((LR.REC.find((r) => r[0] === recs[0]) || [])[1] || "") + "»");
    if (fin) ["ws", "wl", "book"].forEach((k) => { if (items.includes(k)) parts.push(ITEMS[k]); });
    return parts.join(" + ") + " — " + (grades.length === 6 ? "لكل الصفوف" : grades.map(GN).join("، ")) + "، حتى نهاية الفصل.";
  }
  function upsell(missing, onActive) {
    const allP = price(ALLG.map((g) => g[0]), ["ws", "wl", "book", "rec:sum", "rec:det"]).total, one = price([G], missing).total;
    const b = U.openSheet(`<h3>${ic("key", "sm")} هذه الميزة للمشتركين</h3>
      <p class="muted" style="margin:4px 0 12px">${missing.map((m) => "«" + ITEMS[m] + "»").join(" و")} — افتحها لـ${GN(G)} طوال الفصل، أو خذ كل شيء لكل الصفوف.</p>
      <div class="up-g"><button class="up-o" id="upOne"><b class="num">${jd(one)}</b><span>دينار</span><em>${missing.map((m) => ITEMS[m]).join(" + ")}<br>${GN(G)}</em></button>
        <button class="up-o best" id="upAll"><i>الأوفر</i><b class="num">${allP}</b><span>دنانير</span><em>كل شيء لكل الصفوف 7–12<br>سجلات${docGr().length ? " وتحضير" : ""} + أوراق عمل + ترويسة + ملزمة</em></button></div>
      <button class="btn ghost block" id="upPl" style="margin-top:10px">اختر بنفسك من صفحة الاشتراكات</button>`);
    b.querySelector("#upOne").onclick = () => { U.closeSheet(); buy([G], missing, onActive); };
    b.querySelector("#upAll").onclick = () => { U.closeSheet(); buy(ALLG.map((g) => g[0]), ["ws", "wl", "book", ...LR.REC.map((r) => "rec:" + r[0])], onActive); };
    b.querySelector("#upPl").onclick = () => { U.closeSheet(); location.hash = "#/plans"; };
  }

  // ===================== صفحة الاشتراكات (مربعات اختيار + سعر حيّ) =====================
  const PL = { grades: null, items: null, dg: null };
  const payInfo = () => `<ul class="pl-f"><li>${ic("bolt", "sm")}<span>ادفع من تلفونك عبر CliQ إلى <b dir="ltr">${esc(C.CLIQ || "sahm1990")}</b></span></li><li>${ic("check", "sm")}<span>بنفعّلك أول ما يوصل التحويل، وغالبًا بوقت قصير</span></li><li>${ic("shield", "sm")}<span>بضل شغّال لآخر الفصل، على 3 أجهزة إلك</span></li><li>${ic("chat", "sm")}<span>عندك سؤال؟ <a href="https://wa.me/962${String(C.CONTACT_PHONE || "").replace(/^0/, "")}" target="_blank" rel="noopener">احكي معنا واتساب</a></span></li></ul>`;
  const ordList = (ord) => (ord.length ? `<div class="lbl" style="margin:20px 0 8px">طلباتي واشتراكاتي</div>` + ord.map((o) => `<div class="card pad row sp wrap" style="margin-bottom:8px"><span><b>${o.gift ? "اشتراك هدية" : "طلب " + o.no}</b> · ${o.kind === "sub" || o.kind === "book" ? esc(describe(o.grades || [], o.items || [])) : o.kind === "wl" ? "اختبار بترويسة خاصة" : "سجلات " + esc(o.section)}</span>
      <span class="pill ${o.status === "active" ? "open" : o.status === "pending" ? "soon" : ""}">${o.status === "active" ? "مفعّل حتى " + dmy(o.until) : o.status === "pending" ? "بانتظار التأكيد" : "منتهي"}</span></div>`).join("") : "");
  // معلّم مادة لم تجهز خدماتها بعد: نعرض له ملفات الخطة والتحضير إن وُجدت لصفوفه، ولا نبيعه ما ليس موجودًا
  function docPlans(ord) {
    const dg = docGr(), sel = (PL.dg = (PL.dg || dg).filter((g) => dg.includes(g))), recs = LR.REC.map((r) => "rec:" + r[0]);
    let h = crumb("الاشتراك والأسعار", dg.length ? "ادفع مرة وحدة، واطبع لآخر الفصل" : "");
    if (!dg.length) h += `<div class="card pad soon">${ic("clock", "lg")}<div><h3>مادتك لسا عم نجهّزها</h3><p>ما بدنا ناخذ منك إشي قبل ما تجهز. أول ما تنزل بتلاقيها هون.</p><a class="btn outline" target="_blank" rel="noopener" href="${waLink("بدي أعرف متى تجهز مادتي على نتاجاتي: " + subjList().join("، ") + ".")}">${ic("chat", "sm")}احكي معنا واتساب</a></div></div>`;
    else { const p = price(sel, recs), subs = [...new Set(sel.flatMap((g) => LearnPlan.subjects(g)))];
      h += `<div class="best-deal"><div><span class="pill gold">جاهزين هسا</span><h2>خطتك وتحليلك ودفتر تحضيرك، عليهم اسمك ومدرستك</h2><p>ملفات كاملة ${grFor(dg)}، مكتوبة درس درس للفصل كله. عبّي اسم المدير والمشرف مرة وحدة، وكبسة طباعة وخلصنا.</p></div>
          <div class="bd-p"><b class="num">${jd(PR.recAll)}</b><span>${unit(PR.recAll)} للصف طول الفصل</span><button class="btn gold lg" data-go="plan">شوفهم قبل ما تدفع</button></div></div>
        <div class="pl"><section class="card pad">${dg.length > 1 ? `<h3 class="pl-h">${ic("layers", "sm")} شو صفوفك؟</h3><div class="pl-g" style="margin-bottom:16px">${dg.map((g) => `<label class="pl-c ${sel.includes(g) ? "on" : ""}"><input type="checkbox" class="plD" value="${g}" ${sel.includes(g) ? "checked" : ""}><b>${g}</b><span>${GN(g).replace("الصف ", "")}</span></label>`).join("")}</div>` : ""}
          <h3 class="pl-h">${ic("file", "sm")} شو رح توخذ؟</h3><div class="pl-recs big">${Object.keys(LearnPlan.KINDS).map((k) => `<span class="pl-r on">✓ ${esc(LearnPlan.KINDS[k][0])}</span>`).join("")}</div>
          <p class="tiny" style="font-size:14px">لمبحث: ${esc(subs.join("، "))}. أوراق العمل والسجلات لمادتك لسا قيد التجهيز، ومش محسوبة بهالسعر.</p></section>
        <aside class="card pad pl-sum"><h3>${ic("key", "sm")} المجموع</h3><div class="pl-tot"><b class="num">${jd(p.total)}</b><span>${unit(p.total)}</span></div>
          ${sel.length ? perks(sel, recs) : `<p class="tiny">اختار صف واحد على الأقل.</p>`}<button class="btn primary block lg" id="plGo" ${sel.length ? "" : "disabled"}>اشترك هسا · ${jd(p.total)} دينار</button>${payInfo()}</aside></div>`; }
    $("ln").innerHTML = h + ordList(ord); wire();
    document.querySelectorAll(".plD").forEach((c) => (c.onchange = () => { PL.dg = [...document.querySelectorAll(".plD:checked")].map((x) => x.value); docPlans(ord); }));
    if ($("plGo")) $("plGo").onclick = () => buy(sel, recs, () => { location.hash = "#/plan"; route(); });
  }
  async function plansPage() {
    await LR.loadOrders(VID, true);
    if (!isT()) return studentPlans();
    if (!PL.grades) { PL.grades = [G]; PL.items = ["ws", "wl", "book", "rec:sum", "rec:det"]; }
    const recSel = PL.items.filter((i) => i.startsWith("rec:"));
    const p = price(PL.grades, PL.items), all = price(ALLG.map((g) => g[0]), ["ws", "wl", "book", "rec:sum", "rec:det"]).total;
    const ord = LR.O.list.filter((o) => o.kind === "sub" || o.kind === "book" || o.kind === "records" || o.kind === "wl");
    if (!finOn()) return docPlans(ord);
    const dall = docGr(), dsel = PL.grades.filter((g) => LearnPlan.has(g));   // صفوف لها ملفات خطة وتحضير جاهزة
    const every = LR.REC.map((r) => "rec:" + r[0]), full = recSel.length >= 2, mineIt = PL.items.concat(full ? every : []);
    const chip = (t, on) => `<span class="pl-r ${on ? "on" : ""}">${on ? "✓ " : ""}${esc(t)}</span>`;
    let h = crumb("الاشتراك والأسعار", "اختار اللي بلزمك بس، والسعر بينحسب قدّامك") + `
      <div class="best-deal"><div><span class="pill gold">الأوفر إلك</span><h2>كل إشي لكل الصفوف، وارتاح طول الفصل</h2><p>جهّز ملفك كامل من مكان واحد: سجلات وأوراق عمل واختبارات وملازم${dall.length ? "، ومعهم الخطة والتحضير " + grFor(dall) : ""}. كبسة طباعة وخلصنا.</p></div>
        <div class="bd-p"><b class="num">${all}</b><span>دنانير للفصل كله</span><button class="btn gold lg" id="plAll">بدّي كل إشي</button><span class="tiny" style="color:#f6ecd3">بدل <s>${price(ALLG.map((g) => g[0]), ["ws", "wl", "book", "rec:sum", "rec:det"]).per * ALLG.length}</s> دينار لو أخذت كل صف لحاله</span></div></div>
      <section class="card pad pl-top"><h3 class="pl-h">${ic("award", "sm")} شو بتطبع بكبسة وحدة؟</h3>
        <p class="tiny">8 سجلات رسمية بأسماء طلابك${dsel.length ? "، ومعهم 3 ملفات للتحضير" + (PL.grades.length > dsel.length ? " " + grFor(dsel) : "") : ""}. كلهم بـ${jt(PR.recAll)} للصف طول الفصل.${dall.length && !dsel.length ? " ملفات الخطة والتحضير جاهزة هسا " + grFor(dall) + "." : ""}</p>
        <div class="pl-recs big">${LR.REC.map(([k, t]) => chip(t, full || recSel[0] === "rec:" + k)).join("")}${dsel.length ? Object.keys(LearnPlan.KINDS).map((k) => chip(LearnPlan.KINDS[k][0], full)).join("") : ""}</div>
        <div class="seg" id="plRm"><button data-v="all" aria-pressed="${full}">بدّي الكل · ${jd(PR.recAll)} د</button><button data-v="1" aria-pressed="${recSel.length === 1}">سجل واحد · ${jd(PR.rec1)} د</button><button data-v="0" aria-pressed="${recSel.length === 0}">بدون سجلات</button></div>
        ${recSel.length === 1 ? `<select class="input" id="plR1" style="margin-top:8px" aria-label="اختر السجل">${LR.REC.map(([k, t]) => `<option value="rec:${k}" ${recSel[0] === "rec:" + k ? "selected" : ""}>${esc(t)}</option>`).join("")}</select><p class="tiny" style="margin-top:6px">زيد ${jd(+(PR.recAll - PR.rec1).toFixed(2))} دينار بس، وخذ الثمانية${dsel.length ? " ومعهم الخطة ودفتر التحضير" : " كلهم"}.</p>` : ""}</section>
      <div class="pl"><section class="card pad"><h3 class="pl-h">${ic("layers", "sm")} شو صفوفك؟</h3>
        <div class="pl-g">${GRADES.map(([g, n]) => `<label class="pl-c ${PL.grades.includes(g) ? "on" : ""}"><input type="checkbox" class="plG" value="${g}" ${PL.grades.includes(g) ? "checked" : ""}><b>${g}</b><span>${n}</span></label>`).join("")}
          <label class="pl-c all ${PL.grades.length === GRADES.length ? "on" : ""}"><input type="checkbox" id="plGA" ${PL.grades.length === GRADES.length ? "checked" : ""}><b>${ic("check", "sm")}</b><span>${GRADES.length < ALLG.length ? "كل صفوفي" : "كل الصفوف"}</span></label></div>
        <h3 class="pl-h" style="margin-top:18px">${ic("file", "sm")} شو كمان بتحب تضيف؟ <span class="tiny">(السعر للصف الواحد)</span></h3>
        ${[["ws", "أوراق عمل واختبارات بدقيقة", "لكل طالب نموذج غير زميله، والمفتاح جاهز. ومعها أوراق داعمة وأساسية ومتقدّمة، لحد 50 سؤال", PR.ws],
           ["wl", "اختباراتك باسمك إنت", "الأول والنهائي بترويسة مدرستك وتاريخك، وبدون اسم المنصة", PR.wl],
           ["book", "ملزمة الصف كاملة", "مخططات وخرائط ذهنية وأسئلة بإجاباتها. اطبعها ووزّعها على طلابك", PR.book]].map(([k, t, d, pr]) =>
          `<label class="pl-i ${PL.items.includes(k) ? "on" : ""}"><input type="checkbox" class="plI" value="${k}" ${PL.items.includes(k) ? "checked" : ""}><span class="grow"><b>${t}</b><span class="tiny">${d}</span></span><span class="pl-pr"><b class="num">${jd(pr)}</b> د</span></label>`).join("")}</section>
        <aside class="card pad pl-sum"><h3>${ic("key", "sm")} شو رح توخذ؟</h3>
          <div class="pl-tot"><b class="num">${jd(p.total)}</b><span>${unit(p.total)}</span></div>
          ${PL.grades.length && PL.items.length ? perks(PL.grades, mineIt) : `<p class="tiny">${PL.grades.length ? "اختار إشي واحد على الأقل." : "اختار صف واحد على الأقل."}</p>`}
          ${p.raw > p.total ? `<div class="pl-save">${ic("spark", "sm")} وفّرت ${jd(+(p.raw - p.total).toFixed(2))} دينار لأنك أخذتهم مع بعض</div>` : ""}
          ${PL.grades.length < 6 && p.total > all ? `<div class="pl-nudge hot">اختيارك بـ<b class="num">${jd(p.total)}</b> دنانير، و<b>كل إشي لكل الصفوف</b> بـ<b class="num">${all}</b> بس! وفّر ${jd(+(p.total - all).toFixed(2))} دينار. <button class="btn gold sm" id="plUp">خذ الكل بـ${all}</button></div>`
            : PL.grades.length < 6 && p.total >= 3 && p.total < all ? `<div class="pl-nudge">زيد ${jd(+(all - p.total).toFixed(2))} بس، وخذ <b>كل إشي لكل الصفوف</b>. <button class="btn gold sm" id="plUp">خذ الكل بـ${all}</button></div>`
            : PL.grades.length < 6 && p.total === all ? `<div class="pl-nudge">بنفس السعر بتوخذ <b>كل إشي لكل الصفوف</b>. <button class="btn gold sm" id="plUp">خذ الكل بـ${all}</button></div>` : ""}
          <button class="btn primary block lg" id="plGo" ${PL.grades.length && PL.items.length ? "" : "disabled"}>اشترك هسا · ${jd(p.total)} دينار</button>
          ${payInfo()}</aside></div>`;
    h += ordList(ord);
    h += cmpTable();
    $("ln").innerHTML = h; wire();
    const redraw = () => plansPage();
    document.querySelectorAll(".plG").forEach((c) => (c.onchange = () => { PL.grades = [...document.querySelectorAll(".plG:checked")].map((x) => x.value); redraw(); }));
    $("plGA").onchange = (e) => { PL.grades = e.target.checked ? GRADES.map((g) => g[0]) : [G]; redraw(); };
    document.querySelectorAll(".plI").forEach((c) => (c.onchange = () => { PL.items = PL.items.filter((i) => i.startsWith("rec:")).concat([...document.querySelectorAll(".plI:checked")].map((x) => x.value)); redraw(); }));
    document.querySelectorAll("#plRm button").forEach((x) => (x.onclick = () => { const v = x.dataset.v; PL.items = PL.items.filter((i) => !i.startsWith("rec:")).concat(v === "0" ? [] : v === "1" ? ["rec:sum"] : ["rec:sum", "rec:det"]); redraw(); }));
    if ($("plR1")) $("plR1").onchange = (e) => { PL.items = PL.items.filter((i) => !i.startsWith("rec:")).concat([e.target.value]); redraw(); };
    $("plGo").onclick = () => buy(PL.grades, mineIt.filter((v, i, a) => a.indexOf(v) === i), () => { location.hash = ""; route(); });
    $("plAll").onclick = () => buy(ALLG.map((g) => g[0]), ["ws", "wl", "book", ...LR.REC.map((r) => "rec:" + r[0])], () => { location.hash = ""; route(); });
    if ($("plUp")) $("plUp").onclick = () => $("plAll").click();
  }
  async function studentPlans() {
    await LR.loadOrders(VID, true); const ok = has(G, "book");
    $("ln").innerHTML = crumb("ملزمتي للطباعة", GN(G)) + `<div class="best-deal"><div><span class="pill gold">ملزمة ${GN(G)}</span><h2>اطبع ملزمة صفّك كاملة</h2><p>تلخيص كل دروس الفصل بالمخططات والخرائط الذهنية والأمثلة ومسرد المصطلحات و«أختبر نفسي» بإجاباتها — تطبعها متى شئت حتى نهاية الفصل. عرض الدروس على الشاشة يبقى مجانيًّا دائمًا.</p></div>
      <div class="bd-p">${ok && isGift(G) ? `<b style="font-size:26px">اشتراكك هدية</b><span>من نتاجاتي${until() ? " · حتى " + dmy(until()) : ""}</span>` : `<b class="num">${jn(PR.book)}</b><span>دينار للفصل</span>`}${ok ? `<button class="btn primary lg" id="spP">اطبع الملزمة</button>` : `<button class="btn gold lg" id="spB">اطلبها الآن</button><button class="btn ghost sm" id="spV">معاينة مجانية</button>`}</div></div>`;
    wire(); await loadIdx();
    if ($("spP")) $("spP").onclick = () => printBooklet();
    if ($("spV")) $("spV").onclick = () => printBooklet();
    if ($("spB")) $("spB").onclick = () => buy([G], ["book"], () => studentPlans());
  }

  // رابط محادثة واتساب مع رقم التواصل، برسالة جاهزة فيها الاسم والصف
  const waLink = (t) => { const ph = String(C.CONTACT_PHONE || "").replace(/\D/g, ""); return "https://wa.me/" + (ph.startsWith("0") ? "962" + ph.slice(1) : ph) + "?text=" + encodeURIComponent("مرحبًا، " + t + "\nالاسم: " + ((ME && ME.name) || "") + "\n" + (isT() ? "صفوفي الآن: " : "صفّي الآن: ") + GRADES.map((g) => g[1]).join("، ")); };

  // ===================== السجلات الرسمية بأسماء طلابك =====================
  const stN = (n) => (n === 1 ? "طالب واحد" : n === 2 ? "طالبان" : n + (n >= 3 && n <= 10 ? " طلاب" : " طالبًا"));
  // المعلّم ومدرسته ومديريته وصفّه من حسابه إجباريًّا (الخادم يفرضها في records_build)، والطلاب محفوظون لكل صف وشعبة (roster.js)
  let MYS = null;
  async function loadMys() { if (!MYS) { try { MYS = await rpcFetch("my_survey", {}); } catch (e) {} } return MYS || {}; }
  // بطاقة بيانات المعلّم الثابتة: تظهر في السجلات وفي الاختبار بالترويسة الخاصة
  function idCard() { const me = MYS || {}, line = (t, v) => `<div class="rw-l"><span>${t}</span><b>${esc(v || "—")}</b></div>`;
    return `<div class="rw">${line("المعلّم/ة", me.real_name || (ME && ME.name))}${line("المدرسة", me.school_name || me.school_other)}${line("المديرية", me.directorate)}${line("الصف", GN(G).replace("الصف ", ""))}</div>
        <p class="tiny" style="margin:6px 0 12px">من بيانات حسابك، وتظهر على الورقة إجباريًّا. فيها خطأ؟ <a target="_blank" rel="noopener" href="${waLink("أريد تصحيح بياناتي التي تظهر على السجلات والاختبارات.")}">راسلنا على واتساب</a></p>`; }
  async function recordsPage() {
    const RO = window.Roster; await loadIdx(); await LR.loadOrders(VID, true); await RO.init();
    await loadMys(); const g0 = G, mine = GRADES.map((x) => x[0]);
    const F = ls.get("nitajati_pub_rec", {}), mNow = new Date(), ym = F.month || (mNow.getFullYear() + "-" + String(mNow.getMonth() + 1).padStart(2, "0"));
    if ((F.names || []).length) { if (!RO.grade(G).list.length) RO.setNames(G, RO.cleanSec(F.section) || "أ", F.names); ["names", "section", "teacher", "school", "directorate"].forEach((k) => delete F[k]); ls.set("nitajati_pub_rec", F); }   // نقل القائمة القديمة مرة واحدة
    if (!RO.grade(G).list.length) RO.setNames(G, "أ", []);
    const sel = F.sel || ["sum"];
    let h = crumb("السجلات الرسمية بأسماء طلابك", GN(G) + " — بنتاجات الكتاب حرفيًّا، فارغة للتعبئة اليدوية، بترويسة مدرستك") + gradeChips() +
      `<div class="rec-promo">${ic("award", "lg")}<div><b>سجلاتك الثمانية لـ${GN(G)} بـ${jt(PR.recAll)} طوال الفصل — ولكل شعبك</b><span>سجل واحد ${jt(PR.rec1)}، أو كل شيء لكل الصفوف بـ${jt(PR.capAll)}. عاين مجانًا بأسماء طلابك، وادفع عند الطباعة فقط عبر CliQ.</span></div></div>
      <div class="bd rec-bd" style="margin-top:14px"><aside class="card pad bd-side">
        <div class="lbl">${ic("lock", "sm")} السجل باسمك</div>
        ${idCard()}
        <div class="lbl">${ic("users", "sm")} طلاب ${GN(G)}</div>
        <div class="row wrap" style="gap:6px" id="rSec"></div>
        <textarea class="input" id="rN" rows="9" style="margin-top:8px" placeholder="اكتب الأسماء أو الصقها من Excel — اسم في كل سطر"></textarea>
        <div class="row sp wrap" style="gap:6px;margin-top:4px"><span class="tiny" id="rNc"></span><button class="btn ghost sm" id="rEd">تعديل الشعبة</button></div>
        <div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn outline sm" id="rTp">${ic("file", "sm")}نزّل القالب</button><button class="btn outline sm" id="rIm">${ic("layers", "sm")}استيراد من Excel</button><input type="file" id="rF" accept=".xlsx,.csv,.xls" class="hide"><button class="btn ghost sm hide" id="rEx">نزّل طلابي</button></div>
        <p class="tiny" style="margin:8px 0 12px">أسماء طلابك تُحفظ على هذا الجهاز فقط ولا تُرسل إلينا. لنقلها إلى جهاز آخر، نزّلها هنا واستوردها هناك.</p>
        <label class="field"><span>الفصل والعام</span><input class="input" id="rY" value="${esc(F.term || "الفصل الأول 2026/2027")}"></label>
        <label class="field"><span>شهر كشف الحضور</span><input class="input" type="month" id="rM" value="${ym}"></label>
      </aside><section class="bd-main"><div class="bd-bar"><b id="rSum"></b><span class="grow"></span><button class="btn outline" id="rPrev">${ic("eye", "sm")}معاينة مجانية</button><button class="btn primary" id="rPrint">${ic("printer", "sm")}اطبع</button></div>
        <div class="rec-list">${LR.REC.map(([k, t, d, o]) => `<label class="rec-c ${sel.includes(k) ? "on" : ""}"><input type="checkbox" class="rK" value="${k}" ${sel.includes(k) ? "checked" : ""}>
          <span class="rec-i">${ic(k === "attendance" ? "cal" : k === "daily" ? "bolt" : k === "verbal" ? "award" : "list")}</span><span class="grow"><b>${t}</b><span class="tiny">${d} · ${o === "l" ? "A4 أفقي" : "A4 عمودي"}</span></span><span class="rec-st"></span></label>`).join("")}</div></section></div>`;
    $("ln").innerHTML = h; wire();
    const names = () => LR.parseNames($("rN").value).map(RO.cleanName).filter((x) => x.length >= 3);
    const ctx = () => ({ section: RO.grade(g0).cur, term: $("rY").value.trim(), month: $("rM").value || ym, names: names() });
    const chosen = () => [...document.querySelectorAll(".rK:checked")].map((c) => c.value);
    const unlocked = (k) => has(G, "rec:" + k);   // للعرض فقط — الخادم هو من يقرر عند الطباعة
    const count = (saved) => { const n = names().length; $("rNc").textContent = n ? stN(n) + (saved === false ? " — تعذّر الحفظ على هذا الجهاز" : " · محفوظ ✓") : "لم تُدخل أسماء بعد"; };
    const drawSec = () => { const x = RO.grade(g0);
      $("rSec").innerHTML = x.list.map((s) => `<button type="button" class="btn sm ${s === x.cur ? "primary" : "outline"}" data-sec="${esc(s)}" aria-pressed="${s === x.cur}">شعبة ${esc(s)} <span class="num">(${x.sec[s].length})</span></button>`).join("") + `<button type="button" class="btn ghost sm" id="rAdd">＋ شعبة</button>`;
      document.querySelectorAll("#rSec [data-sec]").forEach((b) => (b.onclick = () => { RO.select(g0, b.dataset.sec); draw(); })); $("rAdd").onclick = () => secSheet(null);
      $("rEx").classList.toggle("hide", !mine.some((g) => { const y = RO.grade(g); return y.list.some((s) => y.sec[s].length); })); };
    const draw = () => { const x = RO.grade(g0); $("rN").value = (x.sec[x.cur] || []).join("\n"); drawSec(); count(); };
    // إضافة شعبة أو تغيير اسمها أو حذفها
    function secSheet(old) {
      const x = RO.grade(g0); if (!old && x.list.length >= RO.MAXSEC) return toast("وصلت للحد الأعلى من الشعب", true);
      const b = U.openSheet(`<h3>${ic("users", "sm")} ${old ? "تعديل شعبة " + esc(old) : "شعبة جديدة"} — ${GN(g0)}</h3><label class="field" style="margin:10px 0 14px"><span>اسم الشعبة</span><input class="input" id="scN" maxlength="12" value="${esc(old || "")}" placeholder="مثال: ب"></label>
        <div class="row wrap"><button class="btn primary grow" id="scOk">${old ? "حفظ" : "إضافة"}</button>${old ? `<button class="btn danger" id="scDel">حذف الشعبة</button>` : ""}<button class="btn ghost" id="scNo">إلغاء</button></div>`);
      const inp = b.querySelector("#scN"); inp.focus();
      const ok = () => { const v = RO.cleanSec(inp.value); if (!v) return toast("اكتب اسم الشعبة", true); if (v !== old && x.list.includes(v)) return toast("هذه الشعبة موجودة", true); if (old) RO.rename(g0, old, v); else RO.setNames(g0, v, []); U.closeSheet(); draw(); };
      b.querySelector("#scOk").onclick = ok; inp.onkeydown = (e) => { if (e.key === "Enter") ok(); }; b.querySelector("#scNo").onclick = U.closeSheet;
      if (old) b.querySelector("#scDel").onclick = async () => { const n = x.sec[old].length; if (n && !(await U.confirmSheet("حذف شعبة " + old + "؟", `ستُحذف الأسماء من هذا الجهاز (${stN(n)}).`, "احذف", true))) return; RO.remove(g0, old); if (!RO.grade(g0).list.length) RO.setNames(g0, "أ", []); U.closeSheet(); draw(); };
    }
    // استيراد: يعرض ما وجده لكل صف وشعبة قبل الحفظ
    async function importFile(file) {
      let r; try { r = await RO.readFile(file, { g: g0, s: RO.grade(g0).cur }); } catch (e) { return toast(e.message, true); }
      const { groups, skip } = RO.group(r.items, mine), sk = Object.keys(skip), has0 = groups.some((x) => ((RO.grade(x.g).sec[x.s]) || []).length);
      if (!groups.length) return toast("الأسماء في الملف لصفوف ليست من صفوفك: " + sk.map((g) => RO.GN[g]).join("، "), true);
      const b = U.openSheet(`<h3>${ic("users", "sm")} وجدنا ${stN(groups.reduce((a, x) => a + x.names.length, 0))}</h3>
        <div class="rw" style="margin:10px 0">${groups.map((x) => { const o = ((RO.grade(x.g).sec[x.s]) || []).length; return `<div class="rw-l"><span>${GN(x.g)} — شعبة ${esc(x.s)}</span><b>${stN(x.names.length)}${o ? ` <small class="tiny">(عندك الآن ${o})</small>` : ""}</b></div>`; }).join("")}</div>
        ${sk.length ? `<p class="tiny">لن نستورد ${sk.map((g) => skip[g] + " من " + RO.GN[g]).join("، ")}: ليست من صفوف حسابك.</p>` : ""}${r.bad ? `<p class="tiny">تركنا أسطرًا لم نعرف صفّها: ${r.bad}.</p>` : ""}
        <div class="row wrap" style="margin-top:12px"><button class="btn primary grow" id="imA">${has0 ? "أضف الجدد للموجودين" : "احفظ الطلاب"}</button>${has0 ? `<button class="btn outline" id="imR">استبدل القوائم</button>` : ""}<button class="btn ghost" id="imN">إلغاء</button></div>`);
      const go = (rep) => { const a = RO.apply(groups, rep); U.closeSheet(); if (!groups.some((x) => x.g === g0)) { toast("حُفظ الطلاب عند " + [...new Set(groups.map((x) => GN(x.g)))].join("، ")); } else toast(!a.ok ? "تعذّر الحفظ على هذا الجهاز" : a.cut ? "حُفظ الطلاب. الزائد عن 80 للشعبة لم يُحفظ (" + a.cut + ")" : "حُفظ الطلاب", !a.ok); 
        const e = RO.grade(g0); if (!e.sec[e.cur].length) { const f = e.list.find((s) => e.sec[s].length); if (f) RO.select(g0, f); } draw(); };
      b.querySelector("#imA").onclick = () => go(false); if (has0) b.querySelector("#imR").onclick = () => go(true); b.querySelector("#imN").onclick = U.closeSheet;
    }
    const refresh = () => {
      const c = ctx(), ks = chosen(); ls.set("nitajati_pub_rec", { term: c.term, month: c.month, sel: ks });
      document.querySelectorAll(".rec-c").forEach((el) => { const k = el.querySelector("input").value; el.classList.toggle("on", el.querySelector("input").checked);
        el.querySelector(".rec-st").innerHTML = unlocked(k) ? '<span class="pill open">مفعّل ✓</span>' : ""; });
      const need = ks.filter((k) => !unlocked(k));
      $("rSum").textContent = ks.length ? (need.length ? `المختار ${ks.length} · الطباعة: ${need.length === 1 ? jt(PR.rec1) : jt(PR.recAll) + " لكل السجلات"} لـ${GN(G)}` : "كل المختار مفعّل — اطبع متى شئت") : "اختر سجلًّا واحدًا على الأقل";
    };
    $("rN").oninput = () => { const ok = RO.setNames(g0, RO.grade(g0).cur, names()); count(ok); drawSec(); };
    ["rY", "rM"].forEach((id) => ($(id).oninput = refresh)); document.querySelectorAll(".rK").forEach((c) => (c.onchange = refresh));
    $("rEd").onclick = () => secSheet(RO.grade(g0).cur);
    $("rTp").onclick = () => { RO.template(); toast("نُزّل القالب: اختر الصف والشعبة والعدد من فوق، واكتب الأسماء، ثم ارفعه من «استيراد من Excel»"); };
    $("rEx").onclick = async () => { const b = $("rEx"); b.disabled = true; try { await RO.exportAll(mine); } catch (e) { toast(e.message, true); } b.disabled = false; };
    $("rIm").onclick = () => $("rF").click(); $("rF").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) await importFile(f); };
    draw(); refresh();
    const valid = () => { const c = ctx(); if (!chosen().length) { toast("اختر سجلًّا واحدًا على الأقل", true); return null; } if (!c.names.length) { toast("أضف أسماء طلابك أولًا", true); return null; } return c; };
    $("rPrev").onclick = () => { const c = valid(); if (!c) return; LR.printRecords(G, chosen(), c, true); };
    $("rPrint").onclick = () => { const c = valid(); if (!c) return; const ks = chosen(), need = ks.filter((k) => !unlocked(k));
      if (!need.length) { LR.printRecords(G, ks, c, false).then((ok) => ok && ping("sheet")); return; }
      buy([G], need.map((k) => "rec:" + k), () => { recordsPage(); LR.printRecords(G, ks, c, false); }); };
  }

  // ===================== الخطة وتحليل المحتوى ودفتر التحضير (plan.js) =====================
  async function planPage() {
    await Promise.all([LR.loadOrders(VID, true), Roster.init()]); const se = await NA.session();
    const sections = (g) => { const x = Roster.grade(g); return x.list.filter((s) => x.sec[s].length); };   // شعب فيها طلاب محفوظون على هذا الجهاز
    return LearnPlan.page({ $, G, GN, ls, has, crumb, gradeChips, wire, toast, buy, jt, PR, sections, subj: curSubj(), recs: LR.REC.map((r) => "rec:" + r[0]), uid: (se && se.user && se.user.id) || "x" }).catch(() => toast("تعذّر التحميل", true));
  }

  // ===================== الموجّه =====================
  function route() {
    if (!ME) { $("ln").innerHTML = '<div class="card pad tiny">جارٍ التحميل…</div>'; syncMe().then((ok) => ok && route()); return; }
    header();
    const [k, a] = (location.hash || "").replace("#/", "").split("/");
    if (k && k !== "plans" && !(k === "plan" && isT()) && !ready()) { location.hash = ""; return; }
    if (k === "lesson" && a) return lessonPage(a).catch(() => toast("تعذّر التحميل", true));
    if (k === "lessons") return lessonsPage();
    if (k === "build") return builder(a).catch((e) => loadErr(e, "تعذّر تحميل الأسئلة"));
    if (k === "records") return recordsPage();
    if (k === "plan") return isT() ? planPage() : void (location.hash = "");
    if (k === "plans") return plansPage();
    if (k === "diag") return diagPick();
    if (k === "progress") return progressPage();
    if ((k === "practice" && !R.qs.length) || (k === "diagrun" && !GD.qs.length)) { location.hash = ""; return; }
    if (k === "practice" || k === "diagrun") return;
    calcOff();
    home().catch(() => ($("ln").innerHTML = '<div class="card pad">تعذّر التحميل — تحقّق من الإنترنت وأعد المحاولة.</div>'));
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);
  $("lnHome").onclick = (e) => { e.preventDefault(); location.hash = ""; route(); };
  $("lnWho").onclick = () => $("lnG").click();
  $("lnG").onclick = () => { const b = U.openSheet(`<h3>${ic("layers", "sm")} ${GRADES.length < 2 ? "صفّك" : "اختر الصف"}</h3>${GRADES.length < 2 ? `<p class="tiny">${GN(G)}</p>` : gradeChips()}<p class="tiny" style="margin-top:12px">${isT() ? "صفوفك وموادك ثابتة" : "صفّك ثابت"} حسب ما اخترته عند إنشاء الحساب. إذا اخترت بالخطأ راسلنا على واتساب ونصحّحه لك.</p><a class="btn outline block" style="margin-top:10px" target="_blank" rel="noopener" href="${waLink(isT() ? "أريد تغيير صفوفي أو موادي على نتاجاتي." : "أريد تغيير صفّي على نتاجاتي.")}">${ic("chat", "sm")}راسلنا على واتساب</a>`); b.querySelectorAll("[data-grade]").forEach((x) => (x.onclick = () => { U.closeSheet(); setGrade(x.dataset.grade); route(); })); };
  if (ME && ls.get("nitajati_pub_open", "") !== today()) { ls.set("nitajati_pub_open", today()); ping("open"); }
  else if (!ME) ping("open");
  // في كل فتح نحدّث البيانات من الحساب (لو تغيّر الحساب على نفس الجهاز)، ثم نعرض الواجهة المناسبة
  syncMe().then(async (ok) => {
    if (!ok) return;
    try { applyCfg(await Promise.race([window.SETTINGS, new Promise((r) => setTimeout(r, 2500))])); } catch (e) {}
    await Promise.all([LR.loadOrders(VID), isT() ? LearnPlan.load() : null]); header();
    route();
  });
})();
