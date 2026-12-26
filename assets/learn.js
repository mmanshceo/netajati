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
  const forG = (g) => GN(g).replace(/^الصف/, "للصف");
  // الأسعار (تطابق _sub_price في قاعدة البيانات)
  const PR = { rec1: 0.5, recAll: 1, ws: 1, wl: 0.5, book: 1, docs: 1, capGrade: 2, capAll: 6 };
  // نص السعر بالعربي: ½ دينار، دينار واحد، 1.5 دينار، 5 دنانير
  const jt = (v) => { v = Number(v); return v === 0.5 ? "½ دينار" : v === 1 ? "دينار واحد" : v === 2 ? "ديناران" : v >= 3 && v <= 10 && v % 1 === 0 ? v + " دنانير" : v.toLocaleString("ar-JO") + " دينار"; };
  const unit = (v) => (v >= 3 && v <= 10 && v % 1 === 0 ? "دنانير" : "دينار");
  // السعر بعد الباء: بنصف دينار، بدينار، بدينارين، بـ6 دنانير
  const jb = (v) => { v = Number(v); return v === 0.5 ? "بنصف دينار" : v === 1 ? "بدينار" : v === 2 ? "بدينارين" : "بـ" + jd(v) + " " + unit(v); };
  const jn = (v) => Number(v).toLocaleString("ar-JO", { maximumFractionDigits: 2 });
  const ITEMS = { docs: "ملفات الخطة والتحليل والتحضير", ws: "أوراق العمل والاختبارات الاحترافية", wl: "الاختبارات بترويستك الخاصة", book: "ملزمة الدروس للطباعة" };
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
  // المعلّم يرى مباحثه في صفوفها فقط، مهما كانت باقته (ME.teach: {المبحث: [صفوفه]}). صاحب المنصة يرى كل المواد
  // طالب الثاني عشر: مواده من حقله (الأعمال، الصحي، الهندسي، اللغات)
  const ownSubj = () => ((ME && ME.subjects && ME.subjects.length) ? ME.subjects : [FIN]);
  const teaches = (s, g) => OWN || !ME || !ME.teach || (ME.teach[s] || []).includes(String(g));
  const subjList = () => (isT() && !OWN ? ownSubj().filter((s) => teaches(s, G)) : !isT() && G === "12" && ME && ME.track && ME.subjects.length ? ME.subjects : (STU_SUBJ[G] || S_LOW));
  let SUBJ = ls.get("nitajati_subj", null), TERM = String(ls.get("nitajati_term", "1"));
  const curSubj = () => { const L = subjList(); return L.includes(SUBJ) ? SUBJ : L.includes(FIN) ? FIN : L[0]; };
  let READY = [FIN + "|1"], SEM = "";   // SEM: آخر يوم في الاشتراك (من الإعدادات)
  const ready = () => curSubj() === FIN && READY.includes(FIN + "|" + TERM);   // المحتوى المرفوع الآن: الثقافة المالية فقط
  // إعدادات المنصة من لوحة الإدارة (الأسعار، مواد كل صف، المحتوى الجاهز)
  function applyCfg(c) { if (!c) return; if (c.prices) Object.assign(PR, c.prices);
    if (c.subjects) Object.keys(c.subjects).forEach((g) => { if (Array.isArray(c.subjects[g]) && c.subjects[g].length) STU_SUBJ[g] = c.subjects[g]; });
    if (Array.isArray(c.ready)) READY = c.ready; if (c.sem_end) SEM = c.sem_end; }
  applyCfg(window.SETTINGS_CACHED);
  // المتوفر فعلًا لهذا المعلّم: خدمات الثقافة المالية (سجلات وأوراق وملزمة)، وملفات الخطة والتحضير لكل صف ومادة (plan.js). لا نعرض للبيع إلا الموجود
  let OWN = false;   // صاحب المنصة: كل شيء مفتوح له بلا اشتراك
  const finOn = (g) => READY.some((x) => x.startsWith(FIN + "|")) && (!isT() || teaches(FIN, g));   // خدمات الثقافة المالية جاهزة لهذا الصف وهو يدرّسها فيه
  const finG = () => GRADES.map((x) => x[0]).filter(finOn), docGr = () => (isT() ? LearnPlan.ready() : []);
  const rdyG = () => { const d = docGr(); return GRADES.map((x) => x[0]).filter((g) => finOn(g) || d.includes(g)); };   // صفوفه التي جهز فيها شيء: هي فقط ما نبيعه
  const grFor = (a) => (a.length > 2 ? "للصفوف " : a.length === 2 ? "للصفين " : "للصف ") + a.map((g) => GN(g).replace("الصف ", "")).join(" و");
  const dmy = (d) => (d ? String(d).split("-").reverse().map(Number).join("/") : "");

  // رقم آخر انتقال: صفحة تأخرت بياناتها لا تُرسم فوق صفحة فُتحت بعدها
  let NAV = 0;
  const alive = () => { const n = NAV; return () => n === NAV; };
  const termN = (a) => a.map((t) => (TERMS.find((x) => x[0] === String(t)) || [])[1]).filter(Boolean).join(" و");
  const finT = () => termN(READY.filter((x) => x.startsWith(FIN + "|")).map((x) => x.split("|")[1]));   // فصول الثقافة المالية الجاهزة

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
  const has = (g, item) => OWN || LR.O.list.some((o) => o.status === "active" && (o.kind === "sub" || o.kind === "book") && (o.grades || []).includes(String(g)) && (o.items || []).includes(item)) ||
    (item === "wl" && LR.wlUnlocked());
  const subGrades = () => OWN ? ALLG.map((g) => g[0]) : [...new Set(LR.O.list.filter((o) => o.status === "active" && (o.kind === "sub" || o.kind === "book")).flatMap((o) => o.grades || []))].filter((g) => !isT() || GRADES.some((x) => x[0] === g));
  // اشتراك الصف الحالي هدية من الإدارة (وليس مدفوعًا)
  const isGift = (g) => { const L = LR.O.list.filter((o) => o.status === "active" && (o.kind === "sub" || o.kind === "book") && (o.grades || []).includes(String(g))); return L.length > 0 && L.every((o) => o.gift); };
  const until = () => { const a = LR.O.list.filter((o) => o.status === "active" && o.until).map((o) => o.until).sort(); return a[a.length - 1] || ""; };
  function price(grades, items) {
    const recs = items.filter((i) => i.startsWith("rec:")).length, on = (k) => (items.includes(k) ? PR[k] : 0);
    const one = (recs === 0 ? 0 : recs === 1 ? PR.rec1 : PR.recAll) + on("docs") + on("ws") + on("wl") + on("book"), n = new Set(grades).size, per = Math.min(PR.capGrade, one);
    return { total: Math.min(PR.capAll, per * n), raw: one * n, per };   // لا أحد يدفع أكثر من الباقة الشاملة
  }
  const ALLI = () => ["docs", "ws", "wl", "book"].concat(LR.REC.map((r) => "rec:" + r[0]));
  // خدمات المعلم الخمس كما تظهر في الباقات وفي خريطة «المفتوح لك»
  const SV = [["docs", "cal", "الخطة والتحليل ودفتر التحضير"], ["rec", "award", "السجلات الرسمية الثمانية"], ["ws", "file", "أوراق العمل والاختبارات بكل النماذج"], ["wl", "shield", "الاختبارات بترويسة مدرستك"], ["book", "book", "ملزمة الصف للطباعة"]];
  const svOn = (g, k) => (k === "rec" ? LR.REC.every((r) => has(g, "rec:" + r[0])) : has(g, k));
  const svReady = (g, k) => (k === "docs" ? docGr().includes(String(g)) : finOn(g));   // جاهز لمبحثه في هذا الصف الآن
  const known = () => OWN || (LR.O.at > 0 && (!isT() || LearnPlan.ok));   // وصلت قائمة اشتراكه وقائمة الجاهز لمباحثه. قبلهما لا نعرض أي طلب اشتراك
  const gFull = (g) => SV.every(([k]) => svOn(g, k)), allFull = () => GRADES.every(([g]) => gFull(g));   // اشتراكه يشمل كل صفوفه بالكامل
  const soonIn = () => isT() && !OWN && LearnPlan.ok && GRADES.some(([g]) => SV.some(([k]) => svOn(g, k) && !svReady(g, k)));   // في اشتراكه خدمة لم تجهز بعد لمباحثه: لا نقول إنها مفتوحة
  const svPend = (g, k) => !!pendFor([g], k === "rec" ? LR.REC.map((r) => "rec:" + r[0]) : [k]);   // في طلب بانتظار التأكيد
  const more = () => GRADES.some(([g]) => SV.some(([k]) => svReady(g, k) && !svOn(g, k) && !svPend(g, k)));   // بقي شيء جاهز لصفوفه لم يشترك به ولم يطلبه
  // طلب أرسله وينتظر التأكيد: نعرض حالته بدل السعر، ولا نطلب منه التحويل مرة ثانية
  const pend = () => LR.O.list.filter((o) => o.status === "pending" && (o.kind === "sub" || o.kind === "book"));
  const pendFor = (grades, items) => pend().find((o) => grades.every((g) => (o.grades || []).includes(String(g))) && items.every((i) => (o.items || []).includes(i)));
  const pendBox = (o) => `<div class="sub-ok wait">${ic("clock", "sm")}<span><b>طلبك رقم ${o.no} وصلنا، وبانتظار تأكيد التحويل</b><span class="so-l">${esc(ordName(o))}، ${jt(o.amount)}. يُفتح لك وحده فور التأكيد.</span></span><button class="btn outline sm" data-pn="${o.id}">تفاصيل الطلب</button></div>`;
  const pendSheet = (o, onActive) => LR.buySheet({ vid: VID, me: ME, kind: o.kind, wait: o, amount: o.amount, label: ordName(o), onActive: () => activated(onActive) });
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
  const dayW = (n) => n === 1 ? "يوم" : n === 2 ? "يومان" : n > 10 ? "يومًا متتاليًا" : "أيام متتالية";
  const mistakesAll = () => Object.keys(P.q).filter(isMistake);

  // ---------- مساعدات العرض ----------
  const crumb = (t, s) => `<div class="crumb"><button class="iconbtn" data-go="" aria-label="الرئيسية">${ic("right")}</button><div><h2>${t}</h2>${s ? `<div class="tiny">${s}</div>` : ""}</div></div>`;
  const tbl = (t) => t && t.head ? `<div class="qtb"><table><thead><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : "";
  const gradeChips = (only) => { const L = only ? GRADES.filter((x) => only.includes(x[0])) : GRADES; return L.length < 2 ? "" : `<div class="g-chips" role="tablist" aria-label="الصف">${L.map(([g, n]) => `<button class="g-chip ${g === G ? "on" : ""}" data-grade="${g}" role="tab" aria-selected="${g === G}"><b>${g}</b><span>${n}</span>${isT() && subGrades().includes(g) ? '<i title="مشترك">✓</i>' : ""}</button>`).join("")}</div>`; };
  function wire() {
    document.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => { if (b.dataset.to) setGrade(b.dataset.to); location.hash = b.dataset.go ? "#/" + b.dataset.go : ""; }));
    document.querySelectorAll("[data-pr]").forEach((b) => (b.onclick = () => practice(b.dataset.pr)));
    document.querySelectorAll("[data-dg]").forEach((b) => (b.onclick = () => diagnostic(+b.dataset.dg)));
    document.querySelectorAll("[data-ws]").forEach((b) => (b.onclick = () => { location.hash = "#/build/" + b.dataset.ws; }));
    document.querySelectorAll("[data-grade]").forEach((b) => (b.onclick = () => { setGrade(b.dataset.grade); route(); }));
    document.querySelectorAll("[data-pn]").forEach((b) => (b.onclick = () => { const o = pend().find((x) => String(x.id) === b.dataset.pn); o ? pendSheet(o) : route(); }));
  }
  let WM = "";
  function header() {
    const w = $("lnWho"); if (!ME) { w.classList.add("hide"); $("lnG").classList.add("hide"); return; }
    w.classList.remove("hide"); $("lnName").textContent = firstName(ME.name); $("lnRole").textContent = isT() ? "معلّم" : "طالب";
    const wm = document.querySelector("#lnHome .wm span"); if (wm) { WM = WM || wm.textContent; wm.textContent = isT() && !OWN ? ownSubj().join(" · ") : OWN || subjList().includes(FIN) ? WM : ME.track && G === "12" ? Tracks.META[ME.track].f : GN(G); }   // المعلم يرى مباحثه، ومن لا يدرس الثقافة المالية يرى مادته أو حقله
    $("lnG").classList.remove("hide"); $("lnG").innerHTML = `${ic("layers", "sm")}${GN(G)}`;
  }

  // ===================== الدخول: معلّم أم طالب =====================
  // لا نموذج تسجيل: بيانات القسم العام من الحساب نفسه، ونوع الحساب يحدد الواجهة (معلّم / طالب)
  async function syncMe(quiet) {   // quiet: لو تعذّر الاتصال نبقي الصفحة كما هي
    let r; try { r = await rpcFetch("account_visitor", { p_vid: VID }); } catch (e) { r = { ok: false, error: e.message }; }
    if (!r || !r.ok) {
      if (r && (r.code === "AUTH" || r.code === "NO_ROLE")) { location.replace("index.html"); return false; }
      if (r && r.code === "SURVEY") { location.replace("survey.html"); return false; }
      if (quiet) return false;
      $("ln").innerHTML = `<div class="card pad">${esc((r && r.error) || "تعذّر التحميل — تحقّق من الإنترنت وأعد المحاولة.")}</div>`; return false;
    }
    const mine = (r.grades || []).map(String);
    GRADES = mine.length ? ALLG.filter((g) => mine.includes(g[0])) : ALLG.slice();
    if (!GRADES.some((g) => g[0] === G)) setGrade(GRADES[0][0]);
    OWN = !!r.owner; ME = { name: r.name, role: r.role, grade: G, subjects: (r.subjects || []).map(String), teach: r.teach || null, track: r.track || "", pick: r.pick || "", parent: r.account_role === "parent" }; ls.set("nitajati_pub_me", ME);
    return true;
  }

  // ===================== الرئيسية =====================
  // بلاطة بصورة متحركة من صفحات الخدمة نفسها (scenes.js)
  const tile = (go, scene, t, s, badge, cls) => `<button class="tile px ${cls || ""}" data-go="${go}"><span class="px-s">${window.Scenes ? Scenes.html(scene, scene === "s-mistakes" ? mistakesAll().length : scene === "s-progress" ? streak() : undefined) : ""}</span><span class="tl-t"><span class="tl-h"><b>${t}</b>${badge || ""}</span><span class="tl-d">${s}</span></span></button>`;
  const bdg = (t, c) => `<span class="st ${c || ""}">${t}</span>`;
  // حالة الخدمة للصف المعروض: مفتوحة، أو ما المجاني منها. من فُتح له كل شيء لا يحتاج علامات
  const stB = (k, free) => (allFull() || !known() ? "" : svOn(G, k) ? bdg(ic("check", "sm") + "مفتوح لك", "on") : bdg(free));
  const grList = (a) => a.slice().sort((x, y) => x - y).map((g) => GN(g).replace("الصف ", "")).join("، ");
  // ما المفتوح للمعلم، مجمّعًا: [["كل الخدمات", ["12"]], ["ملفات الخطة والتحليل والتحضير", ["11"]]]
  function openSum() {
    const m = new Map();
    subGrades().forEach((g) => { const on = SV.filter(([k]) => svOn(g, k)), one = svOn(g, "rec") ? [] : LR.REC.filter((r) => has(g, "rec:" + r[0])).map((r) => "سجل «" + r[1] + "»");
      const rd = on.filter(([k]) => svReady(g, k)), t = on.length < SV.length ? on.map((x) => x[2]).concat(one).join(" + ") : "كل الخدمات" + (rd.length === SV.length ? "" : rd.length ? "، والجاهز منها الآن: " + rd.map((x) => x[2]).join(" + ") : "، وهي قيد التجهيز لمباحثك"); if (t) m.set(t, (m.get(t) || []).concat(g)); });
    return [...m];
  }
  const unknown = () => `<div class="card pad row sp wrap" style="margin-top:12px"><span>تعذّر التحقق من اشتراكك الآن. إذا كنت مشتركًا فاشتراكك محفوظ.</span><button class="btn outline sm" id="ordRe">أعد المحاولة</button></div>`;
  const wireRe = () => { if ($("ordRe")) $("ordRe").onclick = async () => { await orders(true); route(); }; };
  function subLine() {
    if (OWN) return "";
    const wt = pend().slice(0, 2).map(pendBox).join(""), sg = subGrades(), u = until() ? " حتى " + dmy(until()) : "", gift = sg.length && sg.every(isGift) ? "هدية من نتاجاتي: " : "";
    if (allFull()) return `<div class="sub-ok">${ic("check", "sm")}<span><b>${gift}${soonIn() ? "اشتراكك شامل" : "كل شيء مفتوح لك"}${u}</b><span class="so-l">${OWN ? "كل الصفوف وكل المواد" : GRADES.length > 1 ? "كل صفوفك ومباحثك" : "كل خدمات " + GN(GRADES[0][0])}${soonIn() ? ". الجاهز منها مفتوح لك الآن، والباقي يُفتح وحده فور نزوله" : ""}</span></span></div>`;
    if (sg.length) return `<div class="sub-ok">${ic("check", "sm")}<span><b>${gift}مفتوح لك${u}</b>${openSum().map(([t, g]) => `<span class="so-l"><em>${g.length > 1 ? "الصفوف " : "الصف "}${grList(g)}:</em> ${esc(t)}</span>`).join("")}</span><button class="btn outline sm" data-go="plans">التفاصيل</button></div>` + wt;
    if (!known()) return unknown();
    if (wt) return wt;
    const fin = finG(), dg = docGr(), rg = rdyG(), n = rg.length; if (!n) return "";
    const or = [n > 1 ? "صف واحد " + jb(PR.capGrade) : "", dg.length ? "ملفات الخطة والتحليل والتحضير وحدها " + jb(PR.docs) : ""].filter(Boolean);
    return fin.length ? `<div class="sub-cta"><div class="sc-t"><h3>كل الخدمات ${n > 1 ? (allOf(rg) ? "لكل صفوفك" : grFor(rg)) : forG(rg[0])} <b>${jb(price(rg, ALLI()).total)}</b>${SEM ? " حتى " + dmy(SEM) : " للفصل"}</h3><p>${or.length ? "أو " + or.join("، أو ") + ". " : ""}تعاين كل شيء مجانًا قبل أن تدفع.</p></div><button class="btn gold lg" data-go="plans">شاهد الباقات</button></div>`
      : `<div class="sub-cta"><div class="sc-t"><h3>خطتك وتحليلك ودفتر تحضيرك ${dg.length === 1 ? forG(dg[0]) + " " : ""}<b>${jb(PR.docs)}</b>${dg.length > 1 ? " للصف" : ""}</h3><p>ملفات كاملة لمبحثك، عليها اسمك ومدرستك. شاهدها قبل أن تدفع.</p></div><button class="btn gold lg" data-go="plan" data-to="${dg.includes(G) ? G : dg[0] || G}">شاهد الملفات</button></div>`;
  }
  // طالب الثاني عشر الذي لم يختر حقله بعد: نسأله مرة واحدة، لأن مواده تختلف من حقل إلى آخر
  function trackAsk() {
    const st = { track: null, pick: null }, par = ME.parent;
    $("ln").innerHTML = `<section class="card pad tk-ask"><h1>${par ? "ما حقل ابنك أو ابنتك في التوجيهي؟" : "ما حقلك في التوجيهي؟"}</h1><p class="muted">مواد الصف الثاني عشر تختلف من حقل إلى آخر. اختر الحقل والمادة الاختيارية لتظهر المواد الصحيحة.</p><div id="tkBox"></div>
      <div class="row wrap" style="gap:12px;margin-top:18px"><button class="btn primary lg" id="tkSv">احفظ واعرض موادي</button><span class="tiny grow">تختاره مرة واحدة. لتغييره لاحقًا راسلنا على واتساب.</span></div></section>`;
    Tracks.chooser($("tkBox"), st);
    $("tkSv").onclick = async () => { const m = Tracks.missing(st), b = $("tkSv"); if (m) return toast(m, true); spin(b, true, "جارٍ الحفظ…");
      try { const r = await rpcFetch("track_set", { p_track: st.track, p_pick: st.pick || null }); if ((!r || !r.ok) && !(r && r.code === "DONE")) throw new Error((r && r.error) || "تعذّر الحفظ، حاول مرة ثانية"); SUBJ = null; ls.set("nitajati_subj", null); if (await syncMe()) { header(); route(); } }
      catch (e) { spin(b, false); toast(e.message, true); } };
  }
  // مواد طالب التوجيهي من حقله. نكتب حالة كل مادة فقط إن كان بينها ما هو جاهز
  const subjOn = (x) => x === FIN && READY.some((y) => y.startsWith(FIN + "|"));
  const mySubj = () => { const L = subjList(), any = L.some(subjOn); return `<section class="card pad my-sb"><h3>${ic("layers", "sm")} مواد ${Tracks.META[ME.track].f}</h3><div class="tk-s">${L.map((x) => `<button class="sb-c ${x === curSubj() && any ? "on" : ""} ${subjOn(x) ? "rd" : ""}" data-sb="${esc(x)}">${esc(x)}${any ? `<small>${subjOn(x) ? "جاهزة" : "قيد التجهيز"}</small>` : ""}</button>`).join("")}</div></section>`; };
  async function home() {
    if (!isT() && G === "12" && !ME.track) return trackAsk();
    const live = alive(); await loadIdx(); if (!live()) return;
    const idx = cur().idx, t = isT();
    const pick = (id, lbl, opts, val) => `<label class="gp"><span>${lbl}</span><select id="${id}">${opts.map(([v, n]) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
    let h = `<section class="greet"><div class="gr-row"><h1>أهلًا ${t ? "أستاذ/ة " : ""}${esc(firstName(ME.name))}</h1>
      <div class="gr-pick">${GRADES.length > 1 ? pick("pkGr", "الصف", GRADES.map(([g, n]) => [g, n]), G) : ""}${pick("pkSub", t ? "المبحث" : "المادة", subjList().map((x) => [x, x]), curSubj())}${pick("pkTerm", "الفصل", TERMS, TERM)}</div></div>
      ${t || !ready() ? "" : (() => { const stk = streak(), mk = mistakesAll().length; return `<div class="kpis sm"><div class="kpi"><b class="num">${stk}</b><span>${dayW(stk)}</span></div><div class="kpi"><b class="num">${Object.values(P.q).reduce((a, s) => a + s.n, 0)}</b><span>سؤالًا حللته</span></div>
        <div class="kpi"><b class="num">${mk}</b><span>في دفتر أخطائي</span></div><div class="kpi"><b class="num">${Object.keys(P.diag).length}/${idx.units.length}</b><span>تشخيص الوحدات</span></div></div>`; })()}</section>`;
    const dg = docGr(), dHere = t && LearnPlan.has(G, curSubj());
    const docTile = () => tile("plan", "plan", "الخطة وتحليل المحتوى ودفتر التحضير", !LearnPlan.ok ? "ملفات كاملة لمبحثك، عليها اسمك ومدرستك." : dHere ? "ثلاثة ملفات كاملة لمبحثك، عليها اسمك ومدرستك. نزّلها PDF بضغطة واحدة، أو عدّلها واطبعها." : dg.length ? "جاهزة الآن " + grFor(dg) + "، وباقي صفوفك ومباحثك قيد التجهيز." : "نجهّزها لصفوفك ومباحثك، وستظهر هنا فور جاهزيتها.",
      dHere ? stB("docs", "عاينها مجانًا") : dg.length || !LearnPlan.ok ? "" : bdg("قريبًا"), "wide");
    if (!ready()) {
      if (t) h += subLine() + `<div class="tiles px-g">${docTile()}</div>`; else if (ME.track && G === "12") h += mySubj();
      const none = !t && ME.track && G === "12" && !subjList().some(subjOn);   // حقل لم يجهز من مواده شيء بعد
      h += `<div class="card pad soon">${ic("clock", "lg")}<div><h3>${none ? "موادك قيد التجهيز" : esc(curSubj()) + " — " + TERMS.find((x) => x[0] === TERM)[1]}</h3>
        <p>${none ? "نجهّز محتوى مواد " + Tracks.META[ME.track].f + " الآن، وسيظهر هنا فور جاهزيته." : dHere ? "أوراق العمل والاختبارات والسجلات والملزمة لهذه المادة قيد التجهيز، وستظهر هنا فور جاهزيتها." : "نجهّز محتوى هذه المادة الآن، وسيظهر هنا فور جاهزيته."}</p>
        <div class="row wrap" style="gap:8px">${subjList().includes(FIN) && READY.some((x) => x.startsWith(FIN + "|")) ? `<button class="btn primary" id="toFin">افتح ${FIN} — الفصل الأول</button>` : ""}${t && known() && more() ? `<button class="btn outline" data-go="plans">الاشتراك والأسعار</button>` : ""}</div></div></div>`;
      paint(h);
      if ($("toFin")) $("toFin").onclick = () => { SUBJ = FIN; TERM = (READY.find((x) => x.startsWith(FIN + "|")) || FIN + "|1").split("|")[1]; ls.set("nitajati_subj", SUBJ); ls.set("nitajati_term", TERM); route(); };
      return;
    }
    if (t) {
      h += subLine() + `<div class="tiles px-g">${docTile()}
        ${tile("build", "build", "أوراق العمل والاختبارات", "اختر الدروس، والمفتاح وجدول المواصفات جاهزان. نماذج متعددة أو نموذج لكل طالب.", stB("ws", "نموذج واحد مجانًا"))}
        ${tile("records", "records", "السجلات الرسمية", "ثمانية سجلات بأسماء طلابك ونتاجات الكتاب حرفيًّا، جاهزة على A4.", stB("rec", "عاينها مجانًا"))}
        ${tile("lessons", "lessons", "ملزمة الدروس", "كل درس بمفاهيمه ومخططاته وخرائطه الذهنية، للعرض والطباعة.", stB("book", "أول 10 صفحات مجانًا"))}
        ${tile("diag", "diag", "الاختبارات التشخيصية", "اختبار لكل وحدة يبيّن الدروس التي يحتاج صفّك أن يعيدها.", allFull() ? "" : bdg("مجانًا"))}
        ${tile("plans", "plans", !known() || subGrades().length ? "اشتراكي" : "الاشتراك والأسعار", allFull() ? (OWN ? "كل الصفوف وكل الخدمات مفتوحة لك" : soonIn() ? "اشتراكك شامل كل خدمات " + (GRADES.length > 1 ? "صفوفك" : "صفّك") : GRADES.length > 1 ? "كل خدمات صفوفك مفتوحة لك" : "كل خدمات صفّك مفتوحة لك") + (until() && !OWN ? " حتى " + dmy(until()) : "") + "." : !known() ? "شاهد ما هو مفتوح لك في كل صف." : subGrades().length ? "شاهد ما هو مفتوح لك في كل صف." : "باقات واضحة، والدفع مرة واحدة.", "")}
        ${tile("saas", "saas", "منصة كاملة لطلابك", "طلابك يختبرون على هواتفهم، والعلامات والنتاجات تُرصد لك وحدها.", allFull() ? "" : bdg("راسلنا"))}</div>`;
      h += unitsBlock(true);
    } else {
      const mk = mistakesAll().length, bk = has(G, "book"), wt = !bk && pendFor([G], ["book"]);
      h += `<div class="tiles px-g">${tile("lessons", "s-lessons", "دروسي", "شرح مصمّم لكل درس: المفاهيم والمخططات وأهم ما تعلّمته.", "")}
        ${tile("smart", "s-smart", "تدرّب", "10 أسئلة من الدروس التي تحتاجها أكثر، مع الشرح فورًا.", "")}
        ${tile("diag", "s-diag", "اختبر نفسك", "تشخيص لكل وحدة يرتّب لك خطة المراجعة.", "")}
        ${tile("mistakes", "s-mistakes", "دفتر أخطائي", mk ? mk + " سؤالًا تحتاج إتقانه." : "فارغ الآن. أحسنت!", mk ? bdg(String(mk)) : "")}
        ${tile("progress", "s-progress", "تقدّمي", "دقّتك في كل درس وسلسلة أيامك.", "")}
        ${tile("plans", "s-print", "ملزمتي للطباعة", bk ? "ملزمة صفّك كاملة مفتوحة لك. اقرأها واطبعها متى شئت." : wt ? "طلبك رقم " + wt.no + " بانتظار تأكيد التحويل." : known() ? "ملزمة صفّك كاملة " + jb(PR.book) + "، للقراءة والطباعة." : "ملزمة صفّك كاملة، للقراءة والطباعة.", bk ? bdg(ic("check", "sm") + (isGift(G) ? "هدية" : "مفتوحة لك"), "on") : "")}</div>`;
      if (ME.track && G === "12") h += mySubj();
      h += unitsBlock(false);
    }
    paint(h);
    document.querySelectorAll('.tile[data-go="smart"]').forEach((b) => (b.onclick = () => practice("smart")));
    document.querySelectorAll('.tile[data-go="mistakes"]').forEach((b) => (b.onclick = () => practice("mistakes")));
    document.querySelectorAll('.tile[data-go="saas"]').forEach((b) => (b.onclick = () => window.open(waLink("أريد منصة الاختبارات الكاملة لطلابي."), "_blank", "noopener")));
  }
  function paint(h) {
    $("ln").innerHTML = h; wire(); wirePick(); if (window.Scenes) Scenes.mount($("ln"));
    document.querySelectorAll("[data-sb]").forEach((b) => (b.onclick = () => { SUBJ = b.dataset.sb; ls.set("nitajati_subj", SUBJ); route(); }));
    wireRe();
  }
  function wirePick() {
    if ($("pkGr")) $("pkGr").onchange = (e) => { setGrade(e.target.value); route(); };
    $("pkSub").onchange = (e) => { SUBJ = e.target.value; ls.set("nitajati_subj", SUBJ); route(); };
    $("pkTerm").onchange = (e) => { TERM = e.target.value; ls.set("nitajati_term", TERM); route(); };
  }
  function cmpTable() { const f = finG().length > 0, R = [...(f ? [["شرح الدروس على الشاشة", "أول 10 صفحات"], ["ورقة عمل أو اختبار بنموذج واحد (لحد 20 سؤال)", "10 دروس باليوم"], ["نموذج لكل طالب، أو 2–4 نماذج مع المفتاح", "—"], ["أوراق متمايزة، وأكثر من 20 سؤال", "—"]] : []), ...(docGr().length ? [["الخطة وتحليل المحتوى ودفتر التحضير " + grFor(docGr()), "معاينة أول الصفحات"]] : []), ...(f ? [["السجلات الثمانية بأسماء طلابك", "معاينة"], ["اختباراتك بترويستك وبدون اسم المنصة", "معاينة"], ["طباعة ملزمة الصف كاملة", "معاينة"]] : [])];
    return R.length < 3 ? "" : `<section class="why"><h2>${ic("spark")} شو الفرق لما تشترك؟</h2><table class="cmp-t"><thead><tr><th></th><th>مجانًا</th><th class="pro">مشترك</th></tr></thead><tbody>${R.map(([t, f]) => `<tr><td>${t}</td><td>${f}</td><td class="pro">✓</td></tr>`).join("")}</tbody></table></section>`; }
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
    const live = alive(); await loadIdx(); await orders(); if (!live()) return; const idx = cur().idx, any = idx.lessons.some((l) => l.bk), wt = pendFor([G], ["book"]);
    let h = crumb(isT() ? "ملزمة الدروس" : "دروسي", GN(G) + " · " + idx.lessons.length + " درسًا") + gradeChips(isT() && finG());
    if (any) h += `<div class="bk-print"><span>${ic("printer")}</span><div class="grow"><b>ملزمة ${GN(G)} كاملة</b><span class="tiny">غلاف وفهرس وكل الدروس بالمخططات والخرائط الذهنية ومسرد المصطلحات و«أختبر نفسي» بإجاباتها — A4</span></div>
      <button class="btn ${has(G, "book") ? "primary" : "outline"}" id="bkAll">${has(G, "book") ? "اطبع الملزمة" : "معاينة الملزمة"}</button>${has(G, "book") || !known() ? "" : wt ? `<button class="btn ghost" data-pn="${wt.id}">طلبك رقم ${wt.no} بانتظار التأكيد</button>` : `<button class="btn gold" id="bkBuy">اطبعها ${jb(PR.book)}</button>`}</div>`;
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
    const live = alive(); await loadIdx(); if (!live()) return; const l = lessonOf(code); if (!l) { location.hash = ""; return; }
    const idx = cur().idx, u = idx.units.find((x) => x.seq === l.u), s = lessonStat(code), t = isT();
    const bar = `<div class="lsn-bar"><button class="btn primary sm" data-pr="${code}">${ic("spark", "sm")}تدرّب على الدرس</button>${t ? `<button class="btn outline sm" data-ws="${code}">${ic("printer", "sm")}ورقة عمل</button>` : ""}
      ${l.bk ? `<button class="btn ghost sm" id="bkP">${ic("printer", "sm")}اطبع ملزمة الصف</button>` : ""}<span class="grow"></span>${s.n ? `<span class="tiny">حللت ${s.n} سؤالًا بدقّة ${s.acc}٪</span>` : ""}</div>`;
    $("ln").innerHTML = crumb("الدرس " + l.l + ": " + esc(l.title), "الوحدة " + l.u + " · صفحات الكتاب " + l.pages[0] + "–" + l.pages[1]) + '<div class="card pad tiny">جارٍ التحميل…</div>';
    let h = crumb("الدرس " + l.l + ": " + esc(l.title), GN(G) + " · الوحدة " + l.u + " · صفحات الكتاب " + l.pages[0] + "–" + l.pages[1]) + bar;
    if (l.bk) {
      let r; try { r = await bkData(code); if (!live()) return; } catch (e) { if (!live()) return; $("ln").innerHTML = h + `<div class="card pad">${esc(e.message || "تعذّر التحميل — تحقّق من الإنترنت.")}</div>`; wire(); return; }
      const lockCard = `<div class="card pad bk-lock" style="margin-top:14px;text-align:center;border:2px solid var(--gold)"><h3 style="font-size:17px">${ic("lock", "sm")} باقي ${r.data.booklet ? "هذا الدرس" : "شرح هذا الدرس"} للمشتركين</h3>
        <p class="tiny" style="margin:6px 0 10px;line-height:1.9">المعاينة المجانية تشمل أول 10 صفحات من الملزمة. اشترك لعرض كل الدروس وطباعة الملزمة كاملة.</p><button class="btn gold" id="bkLockBuy">اشترك الآن</button></div>`;
      if (r.data.booklet) h += Booklet.render(r.data, { gradeName: GN(G), unit: l.u, lesson: l.l, unitTitle: u && u.title, pages: l.pages }, false) + (r.locked ? lockCard : "");
      else h += `<div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:8px">${ic("target", "sm")} نتاجات الدرس</h3><ol class="ln-outs">${(r.data.outcomes || l.outcomes).map((o) => `<li>${esc(o)}</li>`).join("")}</ol></div>` + lockCard;
    } else {
      await res(); if (!live()) return; const r = resOf(l), yt = ytId(r.video);
      if (yt) { h += `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="فيديو الدرس" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`; ping("video"); }
      else if (r.video) h += `<a class="btn primary" target="_blank" rel="noopener" href="${esc(r.video)}">${ic("video", "sm")}شاهد فيديو الشرح</a>`;
      if (r.summary) h += `<div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:8px">${ic("book", "sm")} ملخص الدرس</h3><div class="sum">${esc(r.summary)}</div></div>`;
      h += `<div class="card pad" style="margin-top:14px"><h3 style="font-size:16px;margin-bottom:8px">${ic("target", "sm")} نتاجات الدرس</h3><ol class="ln-outs">${l.outcomes.map((o) => `<li>${esc(o)}</li>`).join("")}</ol></div>`;
    }
    h += `<div class="row wrap" style="margin:16px 0 6px;gap:8px">${bar.replace('class="lsn-bar"', 'class="lsn-bar end"').replace('id="bkP"', 'id="bkP2"')}</div>`;
    $("ln").innerHTML = h; wire();
    ["bkP", "bkP2"].forEach((id) => { if ($(id)) $(id).onclick = async () => { await LR.loadOrders(VID); await printBooklet(); if (!has(G, "book")) setTimeout(() => buy([G], ["book"]), 400); }; });
    if ($("bkLockBuy")) $("bkLockBuy").onclick = () => (isT() ? (location.hash = "#/plans") : buy([G], ["book"], () => { cur().bk = {}; lessonPage(code); }));
    window.scrollTo(0, 0);
  }

  // ===================== التقدّم =====================
  async function progressPage() {
    const live = alive(); await loadIdx(); if (!live()) return; const idx = cur().idx, stk = streak();
    let h = crumb("تقدّمي", GN(G)) + `<div class="kpis"><div class="kpi"><b class="num">${stk}</b><span>${dayW(stk)}</span></div><div class="kpi"><b class="num">${Object.values(P.q).reduce((a, s) => a + s.n, 0)}</b><span>سؤالًا حللته</span></div><div class="kpi"><b class="num">${mistakesAll().length}</b><span>في دفتر أخطائي</span></div></div>`;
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
    const live = alive(); let all; try { all = await pool(what); if (!live()) return; } catch (e) { if (!live()) return; loadErr(e, "تعذّر تحميل الأسئلة — تحقّق من الإنترنت"); return; }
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
    const live = alive(); await loadIdx(); if (!live()) return; const idx = cur().idx;
    $("ln").innerHTML = crumb(isT() ? "الاختبارات التشخيصية" : "اختبر نفسك", GN(G) + " — اختر الوحدة") + gradeChips(isT() && finG()) + `<div class="ln-grid" style="margin-top:12px">${idx.units.map((u) => { const r = P.diag[u.seq];
      return `<div class="card pad ln-l"><b>الوحدة ${u.seq}: ${esc(u.title)}</b><span class="tiny">${idx.lessons.filter((l) => l.u === u.seq).length} دروس${r ? " · آخر نتيجة " + r.pct + "٪" : ""}</span>
        <div class="row wrap" style="margin-top:10px;gap:6px"><button class="btn primary sm" data-dg="${u.seq}">${isT() ? "جرّبه إلكترونيًّا" : "ابدأ"}</button>${isT() ? `<button class="btn outline sm" data-ws="U${u.seq}">${ic("printer", "sm")}اطبعه لصفّك</button>` : ""}</div></div>`; }).join("")}</div>`;
    wire();
  }
  async function diagnostic(u) {
    const live = alive(); let qs2; try { qs2 = await diagSet(u); if (!live()) return; } catch (e) { if (!live()) return; loadErr(e, "تعذّر تحميل الأسئلة"); return; }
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
    const live = alive(); await loadIdx(); await orders(); if (!live()) return; const idx = cur().idx;
    if (BD.g !== G) resetBD();
    if (arg) {
      if (arg.startsWith("U")) { const u = +arg.slice(1); BD.lessons = idx.lessons.filter((l) => l.u === u).map((l) => l.code); BD.kind = "test"; BD.n = Math.min(20, BD.lessons.length * 3); }
      else if (lessonOf(arg)) { BD.lessons = [arg]; BD.kind = "worksheet"; }
      BD.picked = []; BD.drawn = []; BD.title = ""; history.replaceState(null, "", "#/build");
    }
    if (!BD.lessons.length) BD.lessons = [idx.lessons[0].code];
    await loadMys(); const sch = (MYS && (MYS.school_name || MYS.school_other)) || "", own = (MYS && MYS.real_name) || ME.name || "";
    if (!OWN) { BD.school = sch; BD.teacher = own; }   // اسم المعلم ومدرسته من حسابه على كل ورقة، ولا تُكتب بيده
    else { BD.school = BD.school || sch; BD.teacher = BD.teacher || own; }
    await Promise.all(BD.lessons.map(bank)); if (!live()) return;
    const pool = BD.lessons.flatMap((c) => cur().bank[c]), avail = pool.length, pro = has(G, "ws");
    const ls2 = BD.lessons.map(lessonOf);
    const defTitle = (BD.kind === "test" ? "اختبار" : "ورقة عمل") + " — " + (ls2.length === 1 ? "الدرس " + ls2[0].l + ": " + ls2[0].title : ls2.length + " دروس");
    const lockI = pro || !known() ? "" : `<span class="pro-tag">${ic("key", "sm")}للمشتركين</span>`;
    let h = crumb("مصمّم أوراق العمل والاختبارات", GN(G) + " — كل سؤال من الكتاب ومربوط بنتاجه") + gradeChips(finG());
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
      ${!OWN || (BD.kind === "test" && BD.wl.on) ? idCard() : `<div class="fields two"><label class="field"><span>المدرسة</span><input class="input" id="bS" value="${esc(BD.school)}"></label><label class="field"><span>المعلّم/ة (اختياري)</span><input class="input" id="bTe" value="${esc(BD.teacher)}"></label></div>`}
      ${BD.kind === "test" ? `<label class="field"><span>المدة (دقيقة، اختياري)</span><input class="input" id="bDu" inputmode="numeric" value="${esc(BD.duration)}"></label>` : ""}
      ${BD.kind === "test" ? `<div class="wlbox"><label class="check"><input type="checkbox" id="bWL" ${BD.wl.on ? "checked" : ""}> <span><b>ترويستي الخاصة — بدون اسم المنصة</b><span class="tiny" style="display:block">للاختبار الأول والنهائي: اسمك ومدرستك والتاريخ الذي تريده${has(G, "wl") ? " · مفعّلة لك" : known() ? " · " + jt(PR.wl) + " للصف" : ""}</span></span></label>
        ${BD.wl.on ? `<div class="fields two" style="margin-top:8px"><label class="field"><span>اسم الاختبار</span><select class="input" id="wE">${["الاختبار الأول", "الاختبار النهائي", "اختبار قصير", "امتحان تجريبي"].map((x) => `<option ${x === BD.wl.exam ? "selected" : ""}>${x}</option>`).join("")}</select></label>
          <label class="field"><span>التاريخ</span><input class="input" id="wT" value="${esc(BD.wl.date || "")}" placeholder="مثال: الأحد 2026/11/2"></label></div>
          <div class="field"><span>الشعبة</span><button type="button" class="input sc-btn" id="wS"><span>${esc(BD.wl.section || "اختر الشعبة")}</span>${ic("grid", "sm")}</button></div>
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
    const keepWl = () => { if (!$("wE")) return; Object.assign(BD.wl, { exam: $("wE").value, date: $("wT").value.trim(), marks: $("wM").value.replace(/\D/g, ""), term: $("wF").value.trim() }); };
    if ($("bWL")) $("bWL").onchange = (e) => { BD.wl.on = e.target.checked; rerender(); };
    ["wE", "wT", "wM", "wF"].forEach((id) => { if ($(id)) $(id).onchange = keepWl; });
    if ($("wS")) $("wS").onclick = async () => { const v = await Tracks.ask({ title: "الشعبة على الورقة", grade: G, value: BD.wl.section ? [BD.wl.section] : [], voc: subjList().includes("التاريخ"), ok: "حفظ" }); if (v && v !== "del") { BD.wl.section = v[0]; $("wS").firstElementChild.textContent = v[0]; } };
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
    const r = await run(); if (r && r.locked) setTimeout(() => upsell(r.missing, () => { if (PG() === "build") route(); }), 300);   // بعد التفعيل يطبع بضغطة منه: المتصفح يحجب نافذة تُفتح وحدها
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
  const isAll = (items) => ALLI().every((i) => items.includes(i)), gPart = (grades) => (grades.length > 1 ? "الصفوف " : "الصف ") + grList(grades);
  const inMine = (a) => { const m = a.filter((g) => GRADES.some((x) => x[0] === String(g))); return m.length ? m : a; };
  // ما بقي جاهزًا في الصف ولم يفتحه ولم يطلبه. والصف الذي بقي فيه أقل من سعر الباقة لا نبيعه الباقة، بل ما بقي وحده
  const remOf = (g) => SV.filter(([k]) => svReady(g, k) && !svOn(g, k) && !svPend(g, k)).flatMap(([k]) => (k === "rec" ? LR.REC.map((r) => "rec:" + r[0]) : [k]));
  const restG = () => rdyG().filter((g) => { const r = remOf(g); return r.length > 0 && (!SV.some(([k]) => svOn(g, k) || svPend(g, k)) || price([g], r).total >= PR.capGrade); });
  const allOf = (a) => GRADES.every(([g]) => a.includes(g)) || price(a, ALLI()).total >= PR.capAll;   // «كل صفوفك» نقولها فقط إن شملتها فعلًا، أو وصل أعلى سعر فيأخذها كلها
  // اسم ما يشتريه: الباقة الشاملة، باقة الصف، ملفات الخطة، أو خدمة وحدها
  const packName = (grades, items) => (!isT() ? "ملزمة " + grades.map(GN).join("، ") : isAll(items) ? "باقة " + (GRADES.length > 1 && allOf(grades) ? "كل صفوفك" : gPart(inMine(grades))) : items.length === 1 && items[0] === "docs" ? "ملفات الخطة والتحليل والتحضير، " + gPart(grades) : "اشتراك " + gPart(grades));
  // بعد إرسال الطلب: الصفحة التي خلف النافذة تعرض حالته بدل السعر
  const PG = () => (location.hash || "").replace("#/", "").split("/")[0];
  const sent = () => { if (["", "plans", "plan", "lessons", "records"].includes(PG())) route(); watchPend(); };
  // طلب بانتظار التأكيد: نتحقق منه بهدوء والصفحة ظاهرة، وتُفتح الخدمات وحدها فور التفعيل
  let WT = 0; const WID = new Set();   // أرقام الطلبات التي كانت بانتظار، حتى لا يفوتنا تفعيلها مهما كانت الشاشة التي عرفت أولًا
  const sheetOn = () => { const d = $("sheet"); return !!d && d.classList.contains("on"); };
  const left = () => { const p = new Set(pend().map((o) => o.id)), d = [...WID].filter((id) => !p.has(id)); d.forEach((id) => WID.delete(id)); return d.some((id) => LR.O.list.some((o) => o.id === id && o.status === "active")); };   // خرج طلب من الانتظار إلى مفعّل
  const fresh = async () => { await syncMe(); if (isT()) await LearnPlan.load(true); header(); toast("تم التفعيل. اشتراكك مفتوح لك الآن"); };
  const orders = async (force) => { await Promise.all([LR.loadOrders(VID, force), isT() && !LearnPlan.ok ? LearnPlan.load() : null]); if (left()) await fresh(); };   // تحميل الاشتراكات لأي صفحة
  function watchPend(ms) {
    clearTimeout(WT); pend().forEach((o) => WID.add(o.id)); if (!WID.size || document.hidden) return;
    WT = setTimeout(async () => {
      if (!sheetOn()) { await LR.loadOrders(VID, true); if (!sheetOn() && left()) { await fresh(); const a = document.activeElement; if (!(["records", "build"].includes(PG()) && a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) && !["practice", "diagrun"].includes(PG())) route(); } }   // نافذة الطلب المفتوحة تتابع وحدها، ولا نقطع عليه كتابته أو تدريبه
      watchPend();
    }, ms || 30000);
  }
  document.addEventListener("visibilitychange", () => watchPend(1500));
  async function activated(then) { left(); await syncMe(); if (isT()) await LearnPlan.load(true); header(); then ? then() : route(); }
  // قبل نافذة الدفع نتأكد من اشتراكه: المشترك لا نعرض عليه دفعًا، ومن أرسل الطلب نفسه نعرض له حالته
  async function buy(grades, items, onActive) {
    if (!known() || Date.now() - LR.O.at > 15000) { const live = alive(), b = document.activeElement, sp = b && b.tagName === "BUTTON" && $("ln").contains(b), who = () => JSON.stringify([GRADES, ME.teach, ME.track]), was = who(); if (sp) spin(b, true, "لحظة…");
      await Promise.all([LR.loadOrders(VID, true), syncMe(true), isT() && !LearnPlan.ok ? LearnPlan.load() : null]); if (sp && b.isConnected) spin(b, false); if (!live()) return;
      if (who() !== was) { if (isT()) await LearnPlan.load(true); toast(isT() ? "تحدّثت مباحثك أو صفوفك. راجع الأسعار من جديد." : "تحدّث صفّك. راجع السعر من جديد."); return route(); } }   // عدّلها صاحب المنصة والصفحة مفتوحة: لا نطلب دفعًا يرفضه الخادم
    const cap = isT() && isAll(items) && price(grades, items).total >= PR.capAll; if (cap) grades = rdyG();   // وصل أعلى سعر: كل صفوفه بنفس المبلغ
    if (!known()) return toast("تعذّر التحقق من اشتراكك الآن. تأكد من الإنترنت وحاول مرة ثانية.", true);
    if (grades.every((g) => items.every((i) => has(g, i)))) { toast("هذا مفتوح لك أصلًا"); return activated(onActive); }
    const o = pendFor(grades, items); if (o) return pendSheet(o, onActive);
    LR.buySheet({ vid: VID, me: ME, kind: isT() ? "sub" : "book", grades, items: items.slice(), amount: price(grades, items).total, label: packName(grades, items), until: SEM && dmy(SEM),
      perks: perks(cap ? GRADES.map((x) => x[0]) : grades, items), onSent: sent, onActive: () => activated(onActive) });
  }
  // ما يأخذه المشترك: فائدة واضحة بأيقونة بدل سطر طويل
  function perks(grades, items) {
    const recs = items.filter((i) => i.startsWith("rec:")).map((i) => i.slice(4)), L = [], fg = grades.filter(finOn), fin = fg.length > 0;   // نذكر المتوفر لهذا المعلّم فقط
    const dg = grades.filter((g) => isT() && svReady(g, "docs"));
    if (items.includes("docs") && dg.length) L.push(["cal", "خطتك وتحليلك ودفتر تحضيرك", "جاهزين هسا " + grFor(dg) + "، " + termN(LearnPlan.terms()) + ". عليهم اسمك ومدرستك، وبتنزّلهم PDF بكبسة"]);
    if (recs.length > 1) { if (fin) L.push(["award", "سجلاتك الثمانية جاهزة بأسماء طلابك", "اطبع وسلّم، بلا رسم جداول ولا نسخ نتاجات"]); }
    else if (recs.length && fin) L.push(["award", "«" + ((LR.REC.find((r) => r[0] === recs[0]) || [])[1] || "سجل") + "» بأسماء طلابك", "لكل شعبك"]);
    if (fin && items.includes("ws")) L.push(["file", "ورقة عمل أو اختبار في دقيقة", "نموذج مختلف لكل طالب، والمفتاح جاهز"]);
    if (fin && items.includes("wl")) L.push(["shield", "اختباراتك باسمك ومدرستك", "بترويستك أنت، ودون اسم المنصة"]);
    if (fin && items.includes("book")) L.push(["book", isT() ? "ملزمة الصف كاملة لطلابك" : "ملزمة صفّك كاملة", "مخططات وخرائط ذهنية وأسئلة بإجاباتها"]);
    if (fin && items.some((i) => i !== "docs")) L.push(["clock", (isT() && items.includes("docs") ? "باقي الخدمات جاهزة هسا" : "الجاهز هسا") + ": " + FIN + (fg.length < grades.length ? " " + grFor(fg) : "") + "، " + finT(), isT() ? "وأي جديد لمبحثك في الصف خلال اشتراكك بينفتح إلك" : "وأي جديد للصف خلال اشتراكك بينفتح إلك"]);
    if (isT() && !fin && isAll(items)) L.push(["clock", "السجلات وأوراق العمل والملزمة لمبحثك قيد التجهيز", "بتنفتح إلك أول ما تنزل خلال اشتراكك، بدون ما تدفع زيادة"]);
    return `<ul class="perks">${L.map(([i, t, d]) => `<li><span>${ic(i, "sm")}</span><div><b>${esc(t)}</b><small>${esc(d)}</small></div></li>`).join("")}</ul><p class="perks-g">${ic("layers", "sm")}${esc(gPart(inMine(grades)))} · ${SEM ? "حتى " + dmy(SEM) : "حتى نهاية الفصل"}</p>`;
  }
  async function upsell(missing, onActive) {
    if (!known()) await orders(true); if (!known()) return;   // لا نعرض سعرًا على من لم نعرف اشتراكه
    const wt = pendFor([G], missing); if (wt) return pendSheet(wt, onActive);
    const rest = restG(), one = price([G], missing).total, grd = price([G], ALLI()).total, names = missing.map((m) => ITEMS[m]).join(" + ");
    const o = (id, v, t, d, c) => `<button class="up-o ${c || ""}" id="${id}"><b class="num">${jd(v)}</b><span>${unit(v)}</span><em><strong>${t}</strong><br>${d}</em></button>`;
    const b = U.openSheet(`<h3>${ic("key", "sm")} هذه الميزة للمشتركين</h3>
      <p class="muted" style="margin:4px 0 12px">${missing.map((m) => "«" + ITEMS[m] + "»").join(" و")} غير مفتوحة لك في ${GN(G)}.</p>
      <div class="up-g">${one < grd ? o("upOne", one, esc(names), GN(G)) : ""}${one >= grd || rest.includes(G) ? o("upGr", grd, "كل الخدمات", GN(G)) : ""}${rest.length > 1 ? o("upAll", price(rest, ALLI()).total, "كل الخدمات", allOf(rest) ? "لكل صفوفك" : esc(gPart(rest)), "best") : ""}</div>
      <button class="btn ghost block" id="upPl" style="margin-top:10px">شاهد كل الباقات</button>`);
    const go = (id, g, i) => { const x = b.querySelector(id); if (x) x.onclick = () => { U.closeSheet(); buy(g, i, onActive); }; };
    go("#upOne", [G], missing); go("#upGr", [G], ALLI()); go("#upAll", rest, ALLI());
    b.querySelector("#upPl").onclick = () => { U.closeSheet(); location.hash = "#/plans"; };
  }

  // ===================== الاشتراك: شو مفتوح إلك، وثلاث باقات واضحة =====================
  const PL = { g: null, d: null, og: null, oi: [], r1: "" };   // اختيارات الصفحة: صفوف الباقة، صفوف الملفات، صف الخدمة الوحدة وخدماتها
  const wa = () => `https://wa.me/962${String(C.CONTACT_PHONE || "").replace(/^0/, "")}`;
  const payInfo = () => `<ul class="pay-how"><li>${ic("bolt", "sm")}<span>بتدفع من تلفونك عبر CliQ إلى <b dir="ltr">${esc(C.CLIQ || "sahm1990")}</b></span></li><li>${ic("check", "sm")}<span>بنفعّلك أول ما يوصل التحويل</span></li><li>${ic("shield", "sm")}<span>مفتوح على حسابك ${SEM ? "لغاية " + dmy(SEM) : "لآخر الفصل"}، من التلفون أو الكمبيوتر</span></li><li>${ic("chat", "sm")}<span>عندك سؤال؟ <a href="${wa()}" target="_blank" rel="noopener">احكي معنا واتساب</a></span></li></ul>`;
  const itemNames = (items) => { const r = items.filter((i) => i.startsWith("rec:")), L = [];
    if (items.includes("docs")) L.push(ITEMS.docs); if (r.length > 1) L.push("السجلات الثمانية"); else if (r.length) L.push("سجل «" + ((LR.REC.find((x) => "rec:" + x[0] === r[0]) || [])[1] || "") + "»");
    ["ws", "wl", "book"].forEach((k) => { if (items.includes(k)) L.push(ITEMS[k]); }); return L.join(" + "); };
  const ordName = (o) => { if (o.kind === "wl") return "اختبار بترويسة خاصة"; if (o.kind !== "sub" && o.kind !== "book") return "سجلات " + (o.section || ""); const i = o.items || [], g = o.grades || [];
    return !isT() || isAll(i) ? packName(g, i) : itemNames(i) + "، " + gPart(g); };
  const ordList = (ord) => (ord.length ? `<details class="card pad ord-l" ${ord.some((o) => o.status === "pending") ? "open" : ""}><summary>طلباتي واشتراكاتي (${ord.length})</summary>` + ord.map((o) => `<div class="row sp wrap ord-r"><span><b>${o.gift ? "هدية" : "طلب " + o.no}</b> · ${esc(ordName(o))}</span>
      <span class="pill ${o.status === "active" ? "open" : o.status === "pending" ? "soon" : ""}">${o.status === "active" ? "مفعّل حتى " + dmy(o.until) : o.status === "pending" ? "بانتظار التأكيد" : "منتهي"}</span></div>`).join("") + "</details>" : "");
  // خريطة واضحة: كل خدمة سطر، وكل صف عمود. صح = مفتوحة، قفل = مش مشترك فيها، شرطة = لسا ما جهزت لمادته
  function accessMap() {
    const gs = GRADES.map((g) => g[0]);
    const cell = (g, k) => (svOn(g, k) && svReady(g, k) ? `<td class="on"><span title="مفتوح">${ic("check", "sm")}</span><i class="sr">مفتوح</i></td>` : !svOn(g, k) && svPend(g, k) ? `<td class="wt"><span title="بانتظار التأكيد">${ic("clock", "sm")}</span><i class="sr">بانتظار التأكيد</i></td>` : !svOn(g, k) && svReady(g, k) ? `<td class="off"><button type="button" data-want="${k}|${g}" aria-label="${GN(g)}: غير مشترك. اعرض السعر">${ic("lock", "sm")}</button></td>` : `<td class="na"><span title="${svOn(g, k) ? "ضمن اشتراكك، وقيد التجهيز" : "قيد التجهيز"}">—</span><i class="sr">${svOn(g, k) ? "ضمن اشتراكك، وقيد التجهيز" : "قيد التجهيز"}</i></td>`);
    const L = SV.filter(([k]) => gs.some((g) => svOn(g, k) || svReady(g, k)));
    return `<div class="am-w"><table class="am" style="max-width:${430 + gs.length * 72}px"><thead><tr><th scope="col"><span class="sr">الخدمة</span></th>${gs.map((g) => `<th scope="col"><b class="num">${g}</b></th>`).join("")}</tr></thead><tbody>${L.map(([k, i, t]) => `<tr><th scope="row"><span class="am-i">${ic(i, "sm")}</span>${t}</th>${gs.map((g) => cell(g, k)).join("")}</tr>`).join("")}</tbody></table></div>
      ${(() => { const any = (f) => L.some(([k]) => gs.some((g) => !svOn(g, k) && f(g, k))), wt = any(svPend), off = any((g, k) => !svPend(g, k) && svReady(g, k)), na = L.some(([k]) => gs.some((g) => !svReady(g, k) && (svOn(g, k) || !svPend(g, k))));   // المفتاح للعلامات الظاهرة فقط
        return off || na || wt ? `<p class="am-k"><i><span class="on">${ic("check", "sm")}</span>مفتوح إلك</i>${off ? `<i><span class="off">${ic("lock", "sm")}</span>مش مشترك فيه</i>` : ""}${wt ? `<i><span class="wt">${ic("clock", "sm")}</span>بانتظار التأكيد</i>` : ""}${na ? `<i><span class="na">—</span>قيد التجهيز${L.every(([k]) => gs.every((g) => svReady(g, k) || svOn(g, k))) ? "، وبينفتح إلك أول ما ينزل" : ""}</i>` : ""}</p>` : ""; })()}`;
  }
  const gChips = (list, sel, name) => list.length === 1 ? `<p class="pk-1">${ic("layers", "sm")}${GN(list[0])}</p>` : `<div class="pk-g" role="group" aria-label="الصف">${list.map((g) => `<button type="button" data-${name}="${g}" aria-pressed="${sel.includes(g)}"><b class="num">${g}</b><span>${grList([g])}</span></button>`).join("")}</div>`;
  const toggle = (a, v) => (a.includes(v) ? a.filter((x) => x !== v) : a.concat(v));

  // نعيد الرسم ونبقي التركيز على الزر نفسه (لوحة المفاتيح وقارئ الشاشة)
  function keepAt(draw) {
    const a = document.activeElement, k = a && a.getAttributeNames ? a.getAttributeNames().find((n) => /^data-(pg|pd|og|oi|want)$/.test(n)) : "", q = k ? `[${k}="${a.getAttribute(k)}"]` : a && a.id && $("ln").contains(a) ? "#" + a.id : "";
    draw(); const n = q && document.querySelector(q); if (n) n.focus({ preventScroll: true });
  }
  async function plansPage() {
    const live = alive(); await orders(true); if (!live()) return;
    if (!isT()) return studentPlans();
    if (!known()) { $("ln").innerHTML = crumb("الاشتراك", "") + unknown(); wire(); return wireRe(); }
    drawPlans();
  }
  function drawPlans() {
    const ord = LR.O.list.filter((o) => ["sub", "book", "records", "wl"].includes(o.kind)), mine = GRADES.map((g) => g[0]), fin = finG(), dg = docGr(), sg = subGrades(), all = allFull();
    // مبحث لم يجهز منه شيء: لا نبيعه ما ليس موجودًا
    if (!fin.length && !dg.length && !sg.length) { $("ln").innerHTML = crumb("الاشتراك والأسعار", "") + `<div class="card pad soon">${ic("clock", "lg")}<div><h3>مبحثك لسا عم نجهّزه</h3><p>ما بدنا ناخذ منك إشي قبل ما يجهز. أول ما ينزل بتلاقيه هون.</p><a class="btn outline" target="_blank" rel="noopener" href="${waLink("بدي أعرف متى يجهز مبحثي على نتاجاتي: " + ownSubj().join("، ") + ".")}">${ic("chat", "sm")}احكي معنا واتساب</a></div></div>` + ordList(ord); return wire(); }
    // OWN: صاحب المنصة يرى الباقات كما يراها المعلم، بلا أزرار دفع
    const packG = OWN ? mine : restG(), docG = OWN ? dg : dg.filter((g) => !svOn(g, "docs") && !svPend(g, "docs")), oneG = OWN ? [] : fin.filter((g) => oneList(g).length);
    const keep = (a, L) => { const x = (a || []).filter((g) => L.includes(g)); return x.length ? x : L.includes(G) ? [G] : L.slice(0, 1); };
    PL.g = keep(PL.g, packG); PL.d = keep(PL.d, docG); PL.og = keep(PL.og, oneG).slice(0, 1);
    const n = packG.length, pg = price(PL.g, ALLI()).total, pd = price(PL.d, ["docs"]).total, top = price(packG, ALLI()).total, pay = !OWN, till = SEM ? "لغاية " + dmy(SEM) : "طول الفصل";
    let h = crumb(sg.length ? "اشتراكي" : "الاشتراك والأسعار", all || !more() ? "" : `بتدفع مرة وحدة، وبيضل مفتوح إلك ${till}`) + pend().slice(0, 3).map(pendBox).join("");
    if (sg.length) h += `<section class="card pad am-c ${all ? "all" : ""}"><div class="am-h"><span class="am-ok">${ic("check")}</span><div><h2>${!all ? "هاد اللي مفتوح إلك هسا" : soonIn() ? "اشتراكك شامل كل إشي" : "كل إشي مفتوح إلك"}</h2><p>${OWN ? "إنت صاحب المنصة، وما بتحتاج اشتراك." : `${sg.every(isGift) ? "اشتراكك هدية من نتاجاتي، " : "اشتراكك "}لغاية <b>${dmy(until())}</b>${!all ? "." : soonIn() ? ". الجاهز مفتوح إلك هسا، والباقي بينفتح إلك لحاله أول ما ينزل. ومش مطلوب منك إشي." : ". كل خدمات صفوفك ومباحثك، ومش مطلوب منك إشي."}`}</p></div>
        ${all ? `<div class="am-go"><button class="btn primary" data-go="plan">ملفات الخطة والتحضير</button><button class="btn outline" data-go="">كل الخدمات</button></div>` : ""}</div>${accessMap()}</section>`;
    // ثلاث باقات: كل صفوفه، صف واحد، ملفات الخطة والتحليل والتحضير وحدها. كلها لمباحثه هو
    const li = (a) => `<ul>${a.filter(Boolean).map((t) => `<li>${ic(t[0] === "~" ? "clock" : "check", "sm")}<span>${t.replace("~", "")}</span></li>`).join("")}</ul>`, pr = (v, u) => `<p class="pk-p"><b class="num">${jd(v)}</b><span>${unit(v)}<small>${u}</small></span></p>`;
    const btn = (id, on, t, c) => (pay ? `<button class="btn ${c || "primary"} block lg" id="${id}" ${on ? "" : "disabled"}>${t}</button>` : `<p class="pk-on">${ic("check", "sm")}مفتوحة إلك</p>`);
    const part = (a, L) => (a.length < L.length ? " " + grFor(a) : ""), fp = packG.filter((g) => fin.includes(g)), dp = packG.filter((g) => dg.includes(g));
    const two = !OWN && packG.some((g) => ownSubj().filter((s) => teaches(s, g)).length > 1), inPack = [two ? (n > 1 ? "لكل مباحثك، نفس السعر" : "لكل مباحثك في الصف، نفس السعر") : "", dp.length ? "ملفات الخطة والتحليل والتحضير" + part(dp, packG) : "", fp.length ? "السجلات الثمانية، وأوراق العمل، والاختبارات، والملزمة" + part(fp, packG) : "", fp.length ? "" : "~السجلات وأوراق العمل والملزمة لمبحثك قيد التجهيز، وبتنفتح إلك أول ما تنزل"];
    const cards = [], C = top >= PR.capAll ? mine.filter((g) => !gFull(g)) : packG, whole = OWN || mine.every((g) => C.includes(g) || gFull(g));   // C: صفوف الباقة الأولى (عند أعلى سعر كل صفوفه). whole: لا يبقى بعدها صف خارج اشتراكه
    if (n > 1) cards.push(`<article class="pk best">${top < PR.capGrade * n ? '<span class="pk-t">الأوفر إلك</span>' : ""}<h3>كل إشي ${!whole ? grFor(packG) : OWN || !sg.length ? "لكل صفوفك" : "لباقي صفوفك"}</h3>${pr(top, till)}
        ${li([whole ? gPart(C) : ""].concat(inPack, whole ? "" : `~مباحثك ${grFor(mine.filter((g) => !C.includes(g) && !gFull(g)))} قيد التجهيز، وما بتدفع عنها إشي هسا`))}${btn("pkAll", true, `خذ الكل ${jb(top)}`, "gold")}</article>`);
    if (n) cards.push(`<article class="pk"><h3>كل إشي ${n > 1 ? "لصف واحد" : forG(packG[0])}</h3>${pr(PR.capGrade, (n > 1 ? "للصف، " : "") + till)}
        ${li(n > 1 ? ["نفس الخدمات كلها، للصف اللي بتختاره"] : inPack)}
        ${pay && n > 1 ? `<p class="pk-q">أي صف بدك؟ <small>بتقدر تختار أكثر من صف</small></p>` + gChips(packG, PL.g, "pg") : ""}
        ${pay && pg >= top && PL.g.length < n ? `<p class="pk-n">اختيارك وصل ${jd(pg)} ${unit(pg)}، وبنفس السعر بتوخذ كل صفوفك.</p>` : ""}${btn("pkGr", PL.g.length, pg >= top && n > 1 && whole ? `${sg.length ? "خذ باقي صفوفك" : "خذ كل صفوفك"} ${jb(top)}` : `اشترك ${jb(pg)}`)}</article>`);
    if (docG.length) cards[fin.length ? "push" : "unshift"](`<article class="pk docs"><h3>الخطة والتحليل ودفتر التحضير بس</h3><div class="pk-r">${pr(PR.docs, "للصف، " + till)}<span class="pk-fan" aria-hidden="true">${LearnPlan.covers(curSubj()).map((i) => `<img src="assets/covers/${i}.webp?v=1" width="140" height="99" alt="" loading="lazy" decoding="async">`).join("")}</span></div>
        ${li(["3 ملفات كاملة لمبحثك، مكتوبين درس درس", "عليهم اسمك ومدرستك ومديرك ومشرفك", "بتنزّلهم PDF بكبسة وحدة"])}
        ${pay ? (docG.length > 1 ? `<p class="pk-q">أي صف بدك؟</p>` : "") + gChips(docG, PL.d, "pd") : ""}${btn("pkDoc", PL.d.length, `اشترك ${jb(pd)}`)}<button class="pk-s" data-go="plan" data-to="${PL.d[0]}">شوفهم قبل ما تدفع</button>${pay && docG.some((g) => packG.includes(g)) ? '<p class="tiny">ناوي على باقة الصف؟ خذها من الأول، لأنه هذا المبلغ ما بينخصم منها بعدين.</p>' : ""}</article>`);
    const deals = `<div class="pks n${cards.length}">${cards.join("")}</div>`;
    // الجاهز الآن بالضبط (المبحث والصف والفصل)، حتى يعرف ماذا يأخذ اليوم وماذا يأتي لاحقًا
    const rdy = [fin.length ? `خدمات ${FIN}${part(fin, mine)} (${finT()})` : "", dg.length ? `ملفات الخطة والتحليل والتحضير ${grFor(dg)} (${termN(LearnPlan.terms())})` : ""].filter(Boolean).join("، و");
    const now = `<p class="tiny pk-f"><b>الجاهز لمباحثك هسا:</b> ${rdy}. وكل إشي جديد بننزّله لمباحثك في الصف خلال اشتراكك بينفتح إلك بالباقة، بدون ما تدفع زيادة.</p>`;
    if (OWN) h += `<details class="card pad ord-l"><summary>الباقات كما يراها المعلم</summary>${deals}</details>`;
    else if (!all && more()) {
      h += `<h2 class="pk-h">${sg.length ? "بدك تفتح أكثر؟" : "اختار اللي بناسبك"}</h2>` + (cards.length ? deals : "") + now;
      if (oneG.length) { if (!cards.length) PL.open = true; h += oneBox(oneG); }
      h += payInfo() + (sg.length ? "" : cmpTable());
    } else if (sg.length && !all && !pend().length) h += `<p class="tiny pk-f">كل الجاهز لمباحثك مفتوح إلك. الباقي قيد التجهيز، وما بتدفع عنه إشي قبل ما يجهز.</p>`;   // لا نعرض عليه شيئًا للدفع
    $("ln").innerHTML = h + ordList(ord); wire();
    const on = (id, f) => { if ($(id)) $(id).onclick = f; }, qa = (q, f) => document.querySelectorAll(q).forEach(f), again = () => keepAt(drawPlans);
    const done = () => { location.hash = "#/plans"; route(); };
    on("pkAll", () => buy(packG, ALLI(), done)); on("pkGr", () => buy(PL.g, ALLI(), done)); on("pkDoc", () => buy(PL.d, ["docs"], () => { location.hash = "#/plan"; route(); }));
    qa("[data-pg]", (b) => (b.onclick = () => { PL.g = toggle(PL.g, b.dataset.pg); if (!PL.g.length) PL.g = [b.dataset.pg]; again(); }));
    qa("[data-pd]", (b) => (b.onclick = () => { PL.d = toggle(PL.d, b.dataset.pd); if (!PL.d.length) PL.d = [b.dataset.pd]; again(); }));
    // قفل في الخريطة: ينقله للبطاقة المناسبة والصف نفسه مختار
    qa("[data-want]", (b) => (b.onclick = () => { const [k, g] = b.dataset.want.split("|"); if (k === "docs" && docG.includes(g)) PL.d = [g]; else if (oneG.includes(g) && k !== "docs") { PL.og = [g]; PL.oi = [k]; PL.open = true; if (packG.includes(g)) PL.g = [g]; } else PL.g = [g];
      drawPlans(); const t = document.querySelector(k === "docs" && docG.includes(g) ? ".pk.docs" : "#oneB") || document.querySelector(".pks"); if (!t) return;
      t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }); const f = t.querySelector("button:not([disabled]),summary"); if (f) f.focus({ preventScroll: true }); }));
    if (oneG.length && !all) wireOne(again);
  }
  // خدمة وحدها لصف واحد: مطويّة حتى لا تزحم الصفحة
  const oneList = (g) => SV.filter(([k]) => k !== "docs" && !svOn(g, k) && !svPend(g, k)), oneItems = () => PL.oi.flatMap((k) => (k === "rec" ? LR.REC.map((r) => "rec:" + r[0]) : k === "rec1" ? ["rec:" + (PL.r1 || LR.REC[0][0])] : [k]));
  function oneBox(list) {
    const g = PL.og[0], L = oneList(g), D = { rec: ["السجلات الثمانية بأسماء طلابك", PR.recAll], ws: ["أوراق العمل والاختبارات بكل النماذج", PR.ws], wl: ["الأول والنهائي بترويسة مدرستك", PR.wl], book: ["ملزمة الصف كاملة للطباعة", PR.book] };
    PL.oi = PL.oi.filter((k) => k === "rec1" || L.some((x) => x[0] === k)); const it = oneItems(), p = it.length ? price([g], it).total : 0, cap = p >= PR.capGrade;
    const row = (k, t, v) => `<label class="on-i ${PL.oi.includes(k) ? "on" : ""}"><input type="checkbox" data-oi="${k}" ${PL.oi.includes(k) ? "checked" : ""}><span class="grow">${t}</span><b class="num">${jd(v)}</b><small>${unit(v)}</small></label>`;
    return `<details class="card pad ord-l" id="oneB" ${PL.open ? "open" : ""}><summary>بدّي خدمة وحدة بس</summary>${gChips(list, PL.og, "og")}<div class="on-l">${L.map(([k]) => row(k, D[k][0], D[k][1])).join("")}
      ${L.some((x) => x[0] === "rec") && !PL.oi.includes("rec") ? row("rec1", `سجل واحد: <select class="input sm" id="oR1" aria-label="اختر السجل">${LR.REC.filter((r) => !has(g, "rec:" + r[0]) && !pendFor([g], ["rec:" + r[0]])).map((r) => `<option value="${r[0]}" ${PL.r1 === r[0] ? "selected" : ""}>${esc(r[1])}</option>`).join("")}</select>`, PR.rec1) : ""}</div>
      ${cap ? `<p class="pk-n">بنفس السعر بتوخذ كل الخدمات ${forG(g)}.</p>` : ""}<button class="btn primary" id="oGo" ${it.length ? "" : "disabled"}>${cap ? `خذ باقة الصف ${jb(PR.capGrade)}` : it.length ? `اشترك ${jb(p)}` : "اختار خدمة"}</button></details>`;
  }
  function wireOne(again) {
    const d = $("oneB"); if (!d) return; d.ontoggle = () => { PL.open = d.open; };
    d.querySelectorAll("[data-og]").forEach((b) => (b.onclick = () => { PL.og = [b.dataset.og]; again(); }));
    d.querySelectorAll("[data-oi]").forEach((c) => (c.onchange = () => { const k = c.dataset.oi; PL.oi = toggle(PL.oi, k); if (k === "rec") PL.oi = PL.oi.filter((x) => x !== "rec1"); again(); }));
    if ($("oR1")) { $("oR1").onclick = (e) => e.preventDefault(); $("oR1").onchange = (e) => { PL.r1 = e.target.value; if (!PL.oi.includes("rec1")) PL.oi = PL.oi.concat("rec1"); again(); }; }
    $("oGo").onclick = () => { const it = oneItems(), g = PL.og; price(g, it).total >= PR.capGrade ? buy(g, ALLI(), again) : buy(g, it, again); };
  }
  async function studentPlans() {
    const live = alive(); await orders(true); await loadIdx(); if (!live()) return;
    if (!known()) { $("ln").innerHTML = crumb("ملزمتي للطباعة", GN(G)) + unknown(); wire(); return wireRe(); }
    const ok = has(G, "book"), wt = !ok && pendFor([G], ["book"]);
    if (!ok && !wt && !subjList().some(subjOn)) { $("ln").innerHTML = crumb("ملزمتي للطباعة", GN(G)) + `<div class="card pad soon">${ic("clock", "lg")}<div><h3>ملازم موادك قيد التجهيز</h3><p>ستظهر هنا فور جاهزيتها.</p></div></div>`; return wire(); }
    const pv = `<button class="btn ghost sm" id="spV">معاينة مجانية</button>`;
    $("ln").innerHTML = crumb("ملزمتي للطباعة", GN(G)) + `<div class="best-deal"><div><span class="pill gold">ملزمة ${GN(G)}</span><h2>${ok ? "ملزمة صفّك مفتوحة لك" : "اقرأ ملزمة صفّك كاملة واطبعها"}</h2><p>شرح كل دروس ${FIN}، ${finT()}، بالمخططات والخرائط الذهنية والأمثلة، ومسرد المصطلحات، و«أختبر نفسي» بإجاباتها.${ok ? "" : " المجاني أول 10 صفحات، والاشتراك يفتح الباقي على الشاشة وللطباعة."}</p></div>
      <div class="bd-p">${ok ? `<b style="font-size:24px">${isGift(G) ? "هدية من نتاجاتي" : "مفتوحة لك"}</b><span>${until() ? "حتى " + dmy(until()) : ""}</span><button class="btn primary lg" id="spP">اطبع الملزمة</button>`
        : wt ? `<b style="font-size:24px">طلبك رقم ${wt.no}</b><span>بانتظار تأكيد التحويل</span><button class="btn primary lg" data-pn="${wt.id}">تفاصيل الطلب</button>${pv}`
        : `<b class="num">${jd(PR.book)}</b><span>${unit(PR.book)}${SEM ? "، حتى " + dmy(SEM) : " للفصل"}</span><button class="btn gold lg" id="spB">اطلبها الآن</button>${pv}`}</div></div>`;
    wire();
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
    const live = alive(), RO = window.Roster; await loadIdx(); await orders(true); await RO.init();
    await loadMys(); if (!live()) return; const g0 = G, rAll = LR.REC.map((r) => "rec:" + r[0]), wt = pendFor([G], rAll), mine = GRADES.map((x) => x[0]);
    const F = ls.get("nitajati_pub_rec", {}), mNow = new Date(), ym = F.month || (mNow.getFullYear() + "-" + String(mNow.getMonth() + 1).padStart(2, "0"));
    if ((F.names || []).length) { if (!RO.grade(G).list.length) RO.setNames(G, RO.cleanSec(F.section) || "أ", F.names); ["names", "section", "teacher", "school", "directorate"].forEach((k) => delete F[k]); ls.set("nitajati_pub_rec", F); }   // نقل القائمة القديمة مرة واحدة
    if (!RO.grade(G).list.length) RO.setNames(G, "أ", []);
    const sel = F.sel || ["sum"];
    let h = crumb("السجلات الرسمية بأسماء طلابك", GN(G) + " — بنتاجات الكتاب حرفيًّا، فارغة للتعبئة اليدوية، بترويسة مدرستك") + gradeChips(finG()) +
      (svOn(G, "rec") ? "" : !known() ? unknown() : wt ? pendBox(wt) : `<div class="rec-promo">${ic("award", "lg")}<div class="grow"><b>سجلاتك الثمانية ${forG(G)} ${jb(PR.recAll)}، ولكل شعبك</b><span>أو كل خدمات الصف ${jb(PR.capGrade)}. عاين مجانًا بأسماء طلابك، وادفع عند الطباعة فقط.</span></div><button class="btn gold" data-go="plans">شاهد الباقات</button></div>`) + `
      <div class="bd rec-bd" style="margin-top:14px"><aside class="card pad bd-side">
        <div class="lbl">${ic("lock", "sm")} السجل باسمك</div>
        ${idCard()}
        <div class="lbl">${ic("users", "sm")} طلاب ${GN(G)}</div>
        <div id="rSec"></div>
        <textarea class="input" id="rN" rows="9" style="margin-top:8px" placeholder="اكتب الأسماء أو الصقها من Excel — اسم في كل سطر"></textarea>
        <div class="row sp wrap" style="gap:6px;margin-top:4px"><span class="tiny" id="rNc"></span><button class="btn ghost sm" id="rEd">تعديل الشعبة</button></div>
        <div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn outline sm" id="rTp">${ic("file", "sm")}نزّل القالب</button><button class="btn outline sm" id="rIm">${ic("layers", "sm")}استيراد من Excel</button><input type="file" id="rF" accept=".xlsx,.csv,.xls" class="hide"><button class="btn ghost sm hide" id="rEx">نزّل طلابي</button></div>
        <p class="tiny" style="margin:8px 0 12px">أسماء طلابك تُحفظ على هذا الجهاز فقط ولا تُرسل إلينا. لنقلها إلى جهاز آخر، نزّلها هنا واستوردها هناك.</p>
        <label class="field"><span>الفصل والعام</span><input class="input" id="rY" value="${esc(F.term || "الفصل الأول 2026/2027")}"></label>
        <label class="field"><span>شهر كشف الحضور</span><input class="input" type="month" id="rM" value="${ym}"></label>
      </aside><section class="bd-main"><div class="bd-bar"><b id="rSum"></b><span class="grow"></span><button class="btn outline" id="rPrev">${ic("eye", "sm")}معاينة مجانية</button><button class="btn primary" id="rPrint">${ic("printer", "sm")}اطبع</button></div>
        <div class="rec-list">${LR.REC.map(([k, t, d, o]) => `<label class="rec-c ${sel.includes(k) ? "on" : ""}"><input type="checkbox" class="rK" value="${k}" ${sel.includes(k) ? "checked" : ""}>
          <span class="rec-i">${ic(k === "attendance" ? "cal" : k === "daily" ? "bolt" : k === "verbal" ? "award" : "list")}</span><span class="grow"><b>${t}</b><span class="tiny">${d} · ${o === "l" ? "A4 أفقي" : "A4 عمودي"}</span></span><span class="rec-st"></span></label>`).join("")}</div></section></div>`;
    $("ln").innerHTML = h; wire(); wireRe();
    const names = () => LR.parseNames($("rN").value).map(RO.cleanName).filter((x) => x.length >= 3);
    const ctx = () => ({ section: RO.grade(g0).cur, term: $("rY").value.trim(), month: $("rM").value || ym, names: names() });
    const chosen = () => [...document.querySelectorAll(".rK:checked")].map((c) => c.value);
    const unlocked = (k) => has(G, "rec:" + k);   // للعرض فقط — الخادم هو من يقرر عند الطباعة
    const count = (saved) => { const n = names().length; $("rNc").textContent = n ? stN(n) + (saved === false ? " — تعذّر الحفظ على هذا الجهاز" : " · محفوظ ✓") : "لم تُدخل أسماء بعد"; };
    const drawSec = () => { const x = RO.grade(g0);
      $("rSec").innerHTML = `<div class="sc-my" role="group" aria-label="شعبك">${x.list.map((s) => `<button type="button" data-sec="${esc(s)}" aria-pressed="${s === x.cur}" aria-label="شعبة ${esc(s)}، ${stN(x.sec[s].length)}"><b class="${s.length > 2 ? "t" : ""}">${esc(s)}</b><span class="num">${x.sec[s].length}</span></button>`).join("")}<button type="button" class="add" id="rAdd" aria-label="أضف شعبة"><b>+</b><span>شعبة</span></button></div>`;
      document.querySelectorAll("#rSec [data-sec]").forEach((b) => (b.onclick = () => { RO.select(g0, b.dataset.sec); draw(); })); $("rAdd").onclick = addSec;
      $("rEx").classList.toggle("hide", !mine.some((g) => { const y = RO.grade(g); return y.list.some((s) => y.sec[s].length); })); };
    const atSec = () => { const b = document.querySelector('#rSec [aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); };
    const draw = () => { const x = RO.grade(g0); $("rN").value = (x.sec[x.cur] || []).join("\n"); drawSec(); count(); };
    // الشعب أيقونات بحروفها، وفي التوجيهي تحت كل حقل شعبه
    async function addSec() {
      const x = RO.grade(g0); if (x.list.length >= RO.MAXSEC) return toast("وصلت للحد الأعلى من الشعب", true);
      const v = await Tracks.ask({ title: "شعبك في " + GN(g0), note: "اختر شعبة أو أكثر.", grade: g0, multi: true, max: RO.MAXSEC - x.list.length, used: x.list, voc: subjList().includes("التاريخ"), ok: "إضافة" });
      if (!v || v === "del") return; const blank = x.list.length === 1 && !x.sec[x.list[0]].length && x.list[0] === "أ" && String(g0) === "12";   // الشعبة الابتدائية الفارغة تُستبدل بشعب الحقول
      v.map(RO.cleanSec).filter((s) => s && !x.list.includes(s)).forEach((s) => RO.setNames(g0, s, [])); if (blank) RO.remove(g0, "أ"); RO.select(g0, RO.cleanSec(v[0])); draw(); atSec();
    }
    async function editSec() {
      const x = RO.grade(g0), old = x.cur, n = (x.sec[old] || []).length;
      const v = await Tracks.ask({ title: "شعبة " + old, note: "اختر الاسم الجديد لهذه الشعبة.", grade: g0, value: [old], used: x.list.filter((s) => s !== old), voc: subjList().includes("التاريخ"), ok: "حفظ", del: "حذف الشعبة" });
      if (!v) return;
      if (v === "del") { if (n && !(await U.confirmSheet("حذف شعبة " + old + "؟", `ستُحذف الأسماء من هذا الجهاز (${stN(n)}).`, "احذف", true))) return; RO.remove(g0, old); if (!RO.grade(g0).list.length) RO.setNames(g0, "أ", []); }
      else { const s = RO.cleanSec(v[0]); if (s && s !== old) RO.rename(g0, old, s); }
      draw(); atSec();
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
      $("rPrev").lastChild.textContent = need.length || !ks.length ? "معاينة مجانية" : "معاينة";
      $("rSum").textContent = ks.length ? (need.length ? `المختار ${ks.length}` + (!known() ? "" : (pendFor([G], need.map((k) => "rec:" + k)) ? " · الطباعة بعد تأكيد طلبك" : ` · الطباعة ${need.length === 1 ? jb(PR.rec1) : jb(PR.recAll) + " لكل السجلات"} ${forG(G)}`)) : "كل المختار مفعّل — اطبع متى شئت") : "اختر سجلًّا واحدًا على الأقل";
    };
    $("rN").oninput = () => { const ok = RO.setNames(g0, RO.grade(g0).cur, names()); count(ok); drawSec(); };
    ["rY", "rM"].forEach((id) => ($(id).oninput = refresh)); document.querySelectorAll(".rK").forEach((c) => (c.onchange = refresh));
    $("rEd").onclick = editSec;
    $("rTp").onclick = () => { RO.template(); toast("نُزّل القالب: اختر الصف والشعبة والعدد من فوق، واكتب الأسماء، ثم ارفعه من «استيراد من Excel»"); };
    $("rEx").onclick = async () => { const b = $("rEx"); b.disabled = true; try { await RO.exportAll(mine); } catch (e) { toast(e.message, true); } b.disabled = false; };
    $("rIm").onclick = () => $("rF").click(); $("rF").onchange = async (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) await importFile(f); };
    draw(); refresh();
    const valid = () => { const c = ctx(); if (!chosen().length) { toast("اختر سجلًّا واحدًا على الأقل", true); return null; } if (!c.names.length) { toast("أضف أسماء طلابك أولًا", true); return null; } return c; };
    $("rPrev").onclick = () => { const c = valid(); if (!c) return; LR.printRecords(G, chosen(), c, true); };
    $("rPrint").onclick = () => { const c = valid(); if (!c) return; const ks = chosen(), need = ks.filter((k) => !unlocked(k));
      if (!need.length) { LR.printRecords(G, ks, c, false).then((ok) => ok && ping("sheet")); return; }
      buy([G], need.map((k) => "rec:" + k), () => { if (PG() === "records") route(); }); };
  }

  // ===================== الخطة وتحليل المحتوى ودفتر التحضير (plan.js) =====================
  async function planPage() {
    const live = alive(), [, , se] = await Promise.all([orders(true), LearnPlan.load(true), NA.session(), Roster.init()]); if (!live()) return;
    const sections = (g) => { const x = Roster.grade(g); return x.list.filter((s) => x.sec[s].length); };   // شعب فيها طلاب محفوظون على هذا الجهاز
    return LearnPlan.page({ $, G, GN, ls, has, crumb, gradeChips, wire, toast, buy, jt, jb, PR, sections, own: OWN, all: allFull(), subj: curSubj(), subjs: subjList(), pack: restG().includes(G), known, unknown, wireRe, pend: () => { const o = pendFor([G], ["docs"]); return o ? pendBox(o) : ""; }, redraw: route, uid: (se && se.user && se.user.id) || "x", grades: GRADES.map((g) => g[0]) }).catch(() => toast("تعذّر التحميل", true));
  }

  // ===================== الموجّه =====================
  function route() {
    NAV++;
    if (!ME) { $("ln").innerHTML = '<div class="card pad tiny">جارٍ التحميل…</div>'; syncMe().then((ok) => ok && route()); return; }
    header();
    const [k, a] = (location.hash || "").replace("#/", "").split("/");
    if (k && k !== "plans" && !(k === "plan" && isT()) && !ready()) { location.hash = ""; return; }
    if (!isT() && (k === "records" || k === "build")) { location.hash = ""; return; }   // أدوات المعلم ليست للطالب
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
  window.addEventListener("hashchange", () => watchPend());
  $("lnHome").onclick = (e) => { e.preventDefault(); location.hash = ""; route(); };
  $("lnWho").onclick = () => $("lnG").click();
  $("lnG").onclick = () => { const b = U.openSheet(`<h3>${ic("layers", "sm")} ${GRADES.length < 2 ? "صفّك" : "اختر الصف"}</h3>${GRADES.length < 2 ? `<p class="tiny">${GN(G)}</p>` : gradeChips()}${isT() && ME.teach ? `<div class="rw" style="margin-top:14px">${ownSubj().map((s) => `<div class="rw-l"><span>${esc(s)}</span><b>${esc(grList(ME.teach[s] || []))}</b></div>`).join("")}</div>` : ""}<p class="tiny" style="margin-top:12px">${isT() ? "مباحثك وصفوفها ثابتة" : "صفّك ثابت"} حسب ما اخترته عند إنشاء الحساب. إذا اخترت بالخطأ راسلنا على واتساب ونصحّحه لك.</p><a class="btn outline block" style="margin-top:10px" target="_blank" rel="noopener" href="${waLink(isT() ? "أريد تغيير مباحثي أو صفوفي على نتاجاتي." : "أريد تغيير صفّي على نتاجاتي.")}">${ic("chat", "sm")}راسلنا على واتساب</a>`); b.querySelectorAll("[data-grade]").forEach((x) => (x.onclick = () => { U.closeSheet(); setGrade(x.dataset.grade); route(); })); };
  if (ME && ls.get("nitajati_pub_open", "") !== today()) { ls.set("nitajati_pub_open", today()); ping("open"); }
  else if (!ME) ping("open");
  // في كل فتح نحدّث البيانات من الحساب (لو تغيّر الحساب على نفس الجهاز)، ثم نعرض الواجهة المناسبة
  syncMe().then(async (ok) => {
    if (!ok) return;
    try { applyCfg(await Promise.race([window.SETTINGS, new Promise((r) => setTimeout(r, 2500))])); } catch (e) {}
    await Promise.all([LR.loadOrders(VID), isT() ? LearnPlan.load() : null]); header();
    // جاء من إعلان الملفات (files.html): بعد الدخول نفتحها له مباشرة
    try { const go = JSON.parse(localStorage.getItem("nitajati_go") || "null"); localStorage.removeItem("nitajati_go"); if (go && go.to === "plan" && isT() && Date.now() - go.at < 36e5 && !(location.hash || "").replace(/^#\/?/, "")) history.replaceState(null, "", "#/plan"); } catch (e) {}
    route(); watchPend();
  });
})();
