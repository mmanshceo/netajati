// أسئلة البداية: إلزامية مرة واحدة بعد إنشاء الحساب، ولا تتغيّر بعد الحفظ
// كل فحص هنا للراحة فقط — الفحص الحقيقي في الخادم (submit_survey)
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TYPES = ["حكومية", "خاصة", "الأونروا", "الثقافة العسكرية"];
  const GR = [["7", "السابع"], ["8", "الثامن"], ["9", "التاسع"], ["10", "العاشر"], ["11", "الحادي عشر"], ["12", "الثاني عشر"]];
  // أسماء عامة لا تصلح على ملف مطبوع (نفس فحص الخادم _name_bad و_school_bad)
  const flat = (t) => String(t || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[.'-]/g, " ").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const TITLES = "معلم المعلم معلمه المعلمه مدرس المدرس مدرسه المدرسه استاذ الاستاذ استاذه الاستاذه".split(" ");
  const NOTN = "مبحث المبحث ماده الماده مدرسه المدرسه مديريه المديريه وزاره الوزاره تربيه التربيه ثقافه الثقافه ماليه الماليه رياضيات الرياضيات فيزياء الفيزياء كيمياء الكيمياء علوم العلوم حياتيه الحياتيه لغه اللغه انجليزي انجليزيه الانجليزيه عربيه العربيه تاريخ التاريخ جغرافيا الجغرافيا اجتماعيات الاجتماعيات فلسفه الفلسفه حاسوب الحاسوب مهارات المهارات رقميه الرقميه صف الصف اسم الاسم اسمك اسمي مستخدم المستخدم حساب تجربه تجريبي فلان الفلاني مجهول نتاجاتي test teacher name user admin school".split(" ");
  const NOTS = "مدرسه المدرسه مدرستي مدارس المدارس اسم حكوميه الحكوميه خاصه الخاصه ثانويه الثانويه اساسيه الاساسيه مختلطه المختلطه للبنين للبنات بنين بنات الاولي الثانيه".split(" ");
  function nameBad(t) {   // نص الملاحظة، أو فارغ إن كان الاسم صالحًا
    let w = flat(t); while (w.length && TITLES.includes(w[0])) w = w.slice(1);
    if (w.includes("و")) return "اكتب اسمًا واحدًا فقط: اسمك أنت. سيُطبع على كل ملفاتك وسجلاتك.";
    if (w.length > 10) return "الاسم طويل. اكتبه في 10 كلمات على الأكثر.";
    return w.filter((x) => x.length >= 2).length < 2 || w.some((x) => NOTN.includes(x) || /(.)\1\1/.test(x)) ? "اكتب اسمك أنت، من مقطعين على الأقل. سيُطبع على كل ملفاتك وسجلاتك." : ""; }
  const schoolBad = (t) => !flat(t).some((x) => x.length >= 2 && !/(.)\1\1/.test(x) && !NOTS.includes(x));
  const ic = {
    search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    ok: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
    x: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    school: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 10 12 4l9 6v10H3z"/><path d="M9 20v-6h6v6"/></svg>',
    info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg>'
  };
  // بحث عربي متسامح: لا فرق بين أ/ا/إ/آ، ة/ه، ى/ي، ؤ/و، ئ/ي، والتشكيل
  const norm = (s) => String(s || "").toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, " ").trim();
  const match = (hay, q) => { const h = norm(hay); return norm(q).split(" ").every((t) => !t || h.includes(t)); };

  // ---------- الحالة ----------
  const S = { uid: "", role: null, step: 0, name: "", type: null, dir: "", sid: null, sname: "", other: false, sother: "", teach: [], grades: [], heard: null, heardOther: "", tk: { track: null, pick: null } };
  let DATA = null;   // قائمة المدارس (assets/data/schools.json)
  let STEPS = [];

  const STEP_DEFS = {
    teacher: [["who", "اسمك ونوع مدرستك"], ["school", "المديرية والمدرسة"], ["teach", "مباحثك وصفوفها"], ["heard", "كيف عرفت عنّا"]],
    student: [["grade", "صفك ونوع مدرستك"], ["school", "المديرية والمدرسة"], ["heard", "كيف عرفت عنّا"]],
    parent: [["kids", "صفوف أبنائك ونوع المدرسة"], ["school", "المديرية والمدرسة"], ["heard", "كيف عرفت عنّا"]]
  };

  // ---------- صور حقيقية من المنصة تتبدّل وحدها ----------
  const SHOTS = {
    teacher: [["t-home", "كل أدواتك في مكان واحد: سجلات، أوراق عمل، اختبارات، ملازم"], ["t-records", "السجلات الرسمية بأسماء طلابك وبنتاجات الكتاب، بترويسة مدرستك"],
      ["t-build", "مصمّم أوراق العمل والاختبارات بنماذج متعددة ومفتاح إجابة"], ["lesson", "شرح كل درس بالمخططات والخرائط الذهنية"], ["booklet", "ملزمة الصف كاملة جاهزة للطباعة"]],
    student: [["s-home", "منصتك: دروسك وتدريبك وتقدّمك"], ["lesson", "شرح كل درس بالمخططات والأمثلة"], ["s-diag", "اختبر نفسك واعرف مستواك في كل وحدة"],
      ["s-progress", "تابع تقدّمك يومًا بيوم"], ["booklet", "اطبع ملزمة صفّك كاملة"]]
  };
  let shotI = 0, shotT = null, front = "shotA";
  function shotsFor() { return S.role === "teacher" ? SHOTS.teacher : SHOTS.student; }
  function showShot(i) {
    const L = shotsFor(); shotI = (i + L.length) % L.length;
    const [f, cap] = L[shotI], back = front === "shotA" ? "shotB" : "shotA";
    const img = $(back); img.onload = () => { img.style.opacity = 1; $(front).style.opacity = 0; front = back; };
    img.src = "assets/shots/" + f + ".webp?v=2"; img.alt = cap;
    $("shotCap").textContent = cap;
    $("dots").innerHTML = L.map((_, k) => `<span class="${k === shotI ? "on" : ""}"></span>`).join("");
  }
  function startShots() {
    showShot(0); clearInterval(shotT);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    shotT = setInterval(() => { if (!document.hidden) showShot(shotI + 1); }, 4500);
  }

  // ---------- الإطار: الخطوات والتقدّم ----------
  function frame() {
    const n = STEPS.length, i = S.step;
    $("steps").innerHTML = STEPS.map(([, t], k) => `<li class="${k < i ? "done" : k === i ? "on" : ""}" ${k === i ? 'aria-current="step"' : ""}><span class="n">${k < i ? ic.ok : k + 1}</span><span>${t}</span></li>`).join("");
    $("mStep").textContent = "الخطوة " + (i + 1) + " من " + n;
    $("mBars").style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
    $("mBars").innerHTML = STEPS.map((_, k) => `<span class="${k < i ? "done" : k === i ? "on" : ""}"></span>`).join("");
    $("mLabel").textContent = STEPS[i][1];
    $("back").classList.toggle("hide", i === 0);
    $("next").textContent = i === n - 1 ? "احفظ وابدأ" : "التالي";
  }
  function go(i, dir) {
    S.step = i; msg(""); frame(); render();
    const st = $("stage"); st.classList.remove("in-f", "in-b"); void st.offsetWidth; st.classList.add(dir < 0 ? "in-b" : "in-f");
    const r = $("rail"); r.classList.remove("ripple"); void r.offsetWidth; r.classList.add("ripple");
    const first = st.querySelector("input:not([disabled]),button.opt,button.te-s") || st.querySelector("button:not([disabled])"); if (first && innerWidth > 760) first.focus({ preventScroll: true });
    if (innerWidth <= 760) window.scrollTo(0, 0);
  }
  const msg = (t) => ($("msg").textContent = t || "");

  // ---------- عناصر مشتركة ----------
  const opt = (attrs, on, inner, dis) => `<button type="button" class="opt" ${attrs} aria-pressed="${!!on}" ${dis ? "disabled" : ""}><span class="tick">${ic.ok}</span>${inner}</button>`;
  const typeGroup = () => `<div class="grp"><span class="lbl" id="lType">نوع المدرسة</span><div class="seg" role="group" aria-labelledby="lType">${TYPES.map((t) => opt(`data-type="${t}"`, S.type === t, t)).join("")}</div></div>`;
  const gradesGroup = (title, hint, big) => `<div class="grp"><span class="lbl" id="lGr">${title}${hint ? `<small id="grCount">${hint}</small>` : ""}</span>
    <div class="grades ${big ? "big" : ""}" role="group" aria-labelledby="lGr">${GR.map(([g, n]) => opt(`data-g="${g}"`, S.grades.includes(g), big ? `${g}<span>${n}</span>` : n)).join("")}</div></div>`;
  function wireType() {
    document.querySelectorAll("[data-type]").forEach((b) => (b.onclick = () => {
      if (S.type !== b.dataset.type) { S.type = b.dataset.type; S.dir = ""; S.sid = null; S.sname = ""; S.other = false; }
      document.querySelectorAll("[data-type]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    }));
  }
  function wireGrades(single) {
    document.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => {
      const g = b.dataset.g;
      if (single) S.grades = [g]; else S.grades = S.grades.includes(g) ? S.grades.filter((x) => x !== g) : S.grades.concat(g).sort((a, c) => a - c);
      document.querySelectorAll("[data-g]").forEach((x) => x.setAttribute("aria-pressed", S.grades.includes(x.dataset.g)));
      if ($("tkG")) $("tkG").classList.toggle("hide", !in12());
      const c = $("grCount"); if (c && !single) c.textContent = S.grades.length ? "اخترت " + S.grades.length : "اختر صفًا واحدًا أو أكثر";
    }));
  }

  // قائمة منسدلة قابلة للبحث (combobox)
  function combo(o) {
    const inp = $(o.id), list = $(o.id + "L"), box = inp.closest(".field");
    let items = [], act = -1;
    const close = () => { list.classList.add("hide"); inp.setAttribute("aria-expanded", "false"); act = -1; };
    const paint = () => { list.querySelectorAll("li[data-i]").forEach((li) => li.setAttribute("aria-selected", +li.dataset.i === act)); const a = list.querySelector(`li[data-i="${act}"]`); if (a) a.scrollIntoView({ block: "nearest" }); };
    const open = () => {
      items = o.source(inp.value);
      list.innerHTML = items.length ? items.map((it, i) => `<li role="option" id="${o.id}o${i}" data-i="${i}" class="${it.more ? "more" : ""}" aria-selected="false"><span>${it.html}</span>${it.side ? `<small>${esc(it.side)}</small>` : ""}</li>`).join("")
        : `<li class="empty">${esc(o.empty)}</li>`;
      list.classList.remove("hide"); inp.setAttribute("aria-expanded", "true"); act = items.length ? 0 : -1; paint();
    };
    const pick = (i) => { const it = items[i]; if (!it) return; close(); o.onPick(it); };
    inp.addEventListener("input", () => { box.classList.remove("ok"); o.onType && o.onType(); open(); });
    inp.addEventListener("click", open);
    inp.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); if (list.classList.contains("hide")) open(); else { act = Math.min(items.length - 1, act + 1); paint(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); act = Math.max(0, act - 1); paint(); }
      else if (e.key === "Enter") { if (!list.classList.contains("hide") && act >= 0) { e.preventDefault(); pick(act); } }
      else if (e.key === "Escape") close();
    });
    list.addEventListener("mousedown", (e) => { const li = e.target.closest("li[data-i]"); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
    inp.addEventListener("blur", () => setTimeout(close, 120));
  }
  const field = (id, label, val, ph, okv, icon) => `<div class="grp combo"><label class="lbl" for="${id}">${label}</label>
    <div class="field ${okv ? "ok" : ""}">${okv ? ic.ok : icon || ic.search}<input id="${id}" value="${esc(val)}" placeholder="${esc(ph)}" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}L"></div>
    <ul class="list hide" id="${id}L" role="listbox"></ul></div>`;
  function hl(name, q) {
    // تمييز الحروف المطابقة بالأخضر (بعد توحيد الحروف)
    const toks = norm(q).split(" ").filter(Boolean); if (!toks.length) return esc(name);
    const chars = [...name], n = chars.map((c) => norm(c) || c).join("");
    const on = new Array(chars.length).fill(false);
    toks.forEach((t) => { let k = n.indexOf(t); while (k >= 0) { for (let j = k; j < k + t.length; j++) on[j] = true; k = n.indexOf(t, k + t.length); } });
    return chars.map((c, i) => (on[i] ? `<mark>${esc(c)}</mark>` : esc(c))).join("");
  }

  // الصف الثاني عشر: الحقل يحدد المواد، فنسأل عنه تحت الصف مباشرة
  const in12 = () => S.role !== "teacher" && S.grades.includes("12");
  const trackBox = () => `<div class="grp ${in12() ? "" : "hide"}" id="tkG"><span class="lbl">${S.role === "parent" ? "حقل الصف الثاني عشر" : "حقلك في التوجيهي"}<small>المواد تختلف من حقل إلى آخر</small></span><div id="tkBox"></div></div>`;
  function wireTrack() { if ($("tkBox")) Tracks.chooser($("tkBox"), S.tk, () => msg("")); }

  // الاستبانة مرة واحدة: الخادم لا يقبل تغييرها بعد الحفظ
  const subNote = () => `<div class="note">${ic.info}ستظهر لك مواد صفك فقط. تأكّد من اختيارك، لأنه لا يتغيّر بعد الحفظ.</div>`;
  // المعلم يراجع بياناته قبل الحفظ، لأنها تُطبع على ملفاته ولا تتغيّر بعده
  const review = () => `<div class="grp"><span class="lbl">راجع بياناتك<small>لا تتغيّر بعد الحفظ</small></span><div class="te-r">
      <div><span><b>${esc(S.name)}</b><small>يُطبع اسمك على كل ملفاتك وسجلاتك</small></span><button type="button" class="te-l" data-go="0" aria-label="تعديل الاسم">تعديل</button></div>
      <div><span><b>${esc(S.other ? S.sother : S.sname)}</b><small>${esc(S.dir)}</small></span><button type="button" class="te-l" data-go="1" aria-label="تعديل المدرسة">تعديل</button></div>
      ${S.teach.map((x) => `<div><i class="te-i">${Teach.icon(x.s)}</i><span><b>${esc(x.s)}</b><small>${Teach.gText(x.g)}</small></span><button type="button" class="te-l" data-go="2" aria-label="تعديل ${esc(x.s)}">تعديل</button></div>`).join("")}</div></div>`;

  // ---------- الخطوات ----------
  const R = {
    who() {
      return `<h1>أهلًا بك في نتاجاتي</h1><p class="lead">أسئلة قصيرة مرة واحدة، لنجهّز لك المنصة على مقاسك.</p>
        <div class="grp"><label class="lbl" for="nm">اسمك الحقيقي الكامل<small>يُطبع على كل ملفاتك</small></label>
          <div class="field"><input id="nm" value="${esc(S.name)}" placeholder="مثال: سلمى أحمد العمري" autocomplete="name" maxlength="60"></div></div>` + typeGroup();
    },
    grade() {
      return `<h1>في أيّ صف أنت؟</h1><p class="lead">ستظهر لك منصة صفّك ومواده فقط.</p>` + gradesGroup("صفّك", "", true) + trackBox() + typeGroup() + subNote();
    },
    kids() {
      return `<h1>في أيّ صف أبناؤك؟</h1><p class="lead">اختر صف كل ابن أو ابنة — يمكن أكثر من صف.</p>` + gradesGroup("الصفوف", "اختر صفًا واحدًا أو أكثر", true) + trackBox() + typeGroup() + subNote();
    },
    school() {
      const dirs = dirList();
      return `<h1>${S.role === "teacher" ? "أين تدرّس؟" : "في أيّ مدرسة؟"}</h1><p class="lead">ابحث بأي جزء من الاسم.</p>` +
        field("dir", "المديرية", S.dir, "اكتب اسم المديرية… مثل: إربد", !!S.dir) +
        (S.other
          ? `<div class="grp"><label class="lbl" for="sOther">اسم مدرستك<button type="button" class="ghost" id="backList" style="height:36px;padding:0 12px;font-size:.85rem">رجوع للقائمة</button></label>
              <div class="field">${ic.school}<input id="sOther" value="${esc(S.sother)}" placeholder="اكتب اسم المدرسة كما هو" maxlength="120"></div></div>`
          : field("sch", "المدرسة", S.sname, S.dir ? "اكتب جزءًا من اسم مدرستك" : "اختر المديرية أولًا", !!S.sid, ic.school)) +
        (dirs.length ? "" : `<div class="note">${ic.info}لا توجد مديريات لهذا النوع في قائمتنا. ارجع واختر نوعًا آخر.</div>`);
    },
    teach() {
      return `<h1>ماذا تدرّس؟</h1><p class="lead">اختر مبحثك ثم صفوفه. ستظهر لك في المنصة مباحثك وصفوفها فقط.</p><div id="teBox"></div>`;
    },
    heard() {
      const L = [["google", "بحث Google"], ["instagram", "إنستغرام"], ["facebook", "فيسبوك"], ["tiktok", "تيك توك"], ["friend", S.role === "teacher" ? "زميل" : "صديق"]]
        .concat(S.role === "teacher" ? [] : [["teacher", "من المعلّم أو المدرسة"]]).concat([["other", "غير ذلك"]]);
      return `<h1>كيف عرفت عنّا؟</h1><p class="lead">آخر سؤال — يساعدنا نوصل لزملائك.</p>
        <div class="grades" role="group" aria-label="كيف عرفت عنّا">${L.map(([k, t]) => opt(`data-h="${k}"`, S.heard === k, t)).join("")}</div>
        <div class="grp ${S.heard === "other" ? "" : "hide"}" id="hoBox"><label class="lbl" for="ho">من أين؟</label><div class="field"><input id="ho" value="${esc(S.heardOther)}" maxlength="100" placeholder="اكتب باختصار"></div></div>` + (S.role === "teacher" ? review() : "");
    }
  };

  function dirList() {
    if (!DATA || !S.type) return [];
    const t = DATA.t.indexOf(S.type), cnt = {};
    DATA.s.forEach((x) => { if (x[2] === t) cnt[x[1]] = (cnt[x[1]] || 0) + 1; });
    return Object.keys(cnt).map((k) => [DATA.d[k], cnt[k]]);
  }

  function render() {
    const key = STEPS[S.step][0];
    $("stage").innerHTML = R[key]();
    if (key === "who") { $("nm").oninput = (e) => (S.name = e.target.value); wireType(); }
    if (key === "grade" || key === "kids") { wireGrades(key === "grade"); wireType(); wireTrack(); }
    if (key === "school") wireSchool();
    if (key === "teach") Teach.editor($("teBox"), { value: S.teach, onChange: (v) => { S.teach = v; msg(""); } });
    document.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => go(+b.dataset.go, -1)));
    if (key === "heard") document.querySelectorAll("[data-h]").forEach((b) => (b.onclick = () => {
      S.heard = b.dataset.h; document.querySelectorAll("[data-h]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("hoBox").classList.toggle("hide", S.heard !== "other"); if (S.heard === "other") $("ho").focus();
    }));
    if ($("ho")) $("ho").oninput = (e) => (S.heardOther = e.target.value);
  }

  function wireSchool() {
    combo({ id: "dir", empty: "لا توجد مديرية بهذا الاسم.",
      source: (q) => dirList().filter(([d]) => match(d, q)).sort((a, b) => a[0].localeCompare(b[0], "ar")).map(([d, c]) => ({ d, html: hl(d, q), side: c + (c > 10 ? " مدرسة" : " مدارس") })),
      onType: () => { S.dir = ""; S.sid = null; S.sname = ""; },
      onPick: (it) => { S.dir = it.d; S.sid = null; S.sname = ""; render(); setTimeout(() => $("sch") && $("sch").focus(), 0); } });
    if ($("sch")) {
      $("sch").disabled = !S.dir;
      combo({ id: "sch", empty: "لا نتائج.",
        source: (q) => {
          const t = DATA.t.indexOf(S.type), d = DATA.d.indexOf(S.dir);
          const all = DATA.s.filter((x) => x[1] === d && x[2] === t && match(x[3], q));
          return all.slice(0, 40).map((x) => ({ id: x[0], name: x[3], html: hl(x[3], q) }))
            .concat(all.length > 40 ? [{ more: true, skip: true, html: `أكمل الكتابة لتضييق النتائج (${all.length})` }] : [])
            .concat([{ more: true, other: true, html: "لم أجد مدرستي — سأكتب اسمها" }]);
        },
        onType: () => { S.sid = null; S.sname = ""; },
        onPick: (it) => {
          if (it.skip) return;
          if (it.other) { S.other = true; S.sid = null; render(); $("sOther").focus(); return; }
          S.sid = it.id; S.sname = it.name; render(); if (innerWidth > 760) $("next").focus({ preventScroll: true });   // الاختيار تم: Enter ينقله للخطوة التالية
        } });
    }
    if ($("sOther")) $("sOther").oninput = (e) => (S.sother = e.target.value);
    if ($("backList")) $("backList").onclick = () => { S.other = false; S.sother = ""; render(); };
  }

  // ---------- التحقق من كل خطوة ----------
  function check() {
    const key = STEPS[S.step][0];
    if (key === "who") {
      const n = S.name.replace(/\s+/g, " ").trim(); S.name = n;
      if (n.length < 6 || n.split(" ").length < 2 || !/^[\u0600-\u06FFa-zA-Z .'-]+$/.test(n)) return "اكتب اسمك الحقيقي الكامل (اسمان على الأقل) كما سيظهر على السجلات.";
      if (nameBad(n)) return nameBad(n);
      if (!S.type) return "اختر نوع المدرسة.";
    }
    if ((key === "grade" || key === "kids") && in12()) { const m = Tracks.missing(S.tk); if (m) return m; }
    if (key === "grade") { if (S.grades.length !== 1) return "اختر صفّك."; if (!S.type) return "اختر نوع المدرسة."; }
    if (key === "kids") { if (!S.grades.length) return "اختر صفًا واحدًا على الأقل."; if (!S.type) return "اختر نوع المدرسة."; }
    if (key === "school") {
      if (!S.dir) return "اختر المديرية من القائمة.";
      if (S.other) { S.sother = S.sother.replace(/\s+/g, " ").trim(); if (S.sother.length < 3 || schoolBad(S.sother)) return "اكتب اسم مدرستك كما هو."; }
      else if (!S.sid) return "اختر المدرسة من القائمة، أو اضغط «لم أجد مدرستي».";
    }
    if (key === "teach") return Teach.missing(S.teach);
    if (key === "heard") { if (!S.heard) return "اختر إجابة."; if (S.heard === "other" && S.heardOther.trim().length < 2) return "اكتب من أين عرفت عنّا."; }
    return "";
  }

  async function submit() {
    const p = { uid: S.uid, school_type: S.type, directorate: S.dir, heard: S.heard };
    if (S.other) p.school_other = S.sother; else p.school_id = S.sid;
    if (S.heard === "other") p.heard_other = S.heardOther.trim();
    if (S.role === "teacher") { p.real_name = S.name; p.teach = S.teach; } else p.grades = S.grades;
    if (in12()) { p.track = S.tk.track; if (S.tk.pick) p.pick = S.tk.pick; }
    const r = await NA.rpc("submit_survey", { p });
    if (r && r.code === "SWITCHED") return location.reload();   // دخل حساب آخر من تبويب ثانٍ
    if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر الحفظ");
    try { if (S.role !== "teacher") localStorage.setItem("nitajati_hub_g", JSON.stringify(S.grades[0])); localStorage.removeItem("nitajati_pub_me"); } catch (e) {}
    const a = await NA.account();
    location.replace(NA.home(a));
  }

  $("f").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = check(); if (err) return msg(err);
    if (S.step < STEPS.length - 1) return go(S.step + 1, 1);
    const b = $("next"); b.disabled = true; const t = b.textContent; b.textContent = "جارٍ الحفظ…";
    try { await submit(); } catch (ex) { msg(/fetch|network/i.test(ex.message) ? "تحقّق من الإنترنت وأعد المحاولة." : ex.message); b.disabled = false; b.textContent = t; }
  });
  $("back").onclick = () => { if (S.step > 0) go(S.step - 1, -1); };
  $("out").onclick = () => NA.signOut();

  // الوضع الفاتح/الداكن (نفس مفتاح صفحة الدخول)
  const root = document.documentElement;
  let mode = null; try { mode = localStorage.getItem("mode"); } catch (_) {}
  const isDark = () => (mode ? mode === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  $("theme").onclick = () => { mode = isDark() ? "light" : "dark"; try { localStorage.setItem("mode", mode); } catch (_) {} root.classList.toggle("m-dark", mode === "dark"); root.classList.toggle("m-light", mode === "light"); };

  // ---------- البداية ----------
  (async function start() {
    let a = null; try { a = await NA.account(); } catch (e) {}
    if (!a || !a.role) return location.replace("index.html");
    if (a.survey_done || a.owner) return location.replace(NA.home(a));
    S.uid = (((await NA.session()) || {}).user || {}).id;
    S.role = a.role === "teacher" ? "teacher" : a.role === "parent" ? "parent" : "student";
    STEPS = STEP_DEFS[S.role];
    S.name = a.role === "teacher" ? String(a.name || "") : "";
    try { const r = await fetch("assets/data/schools.json?v=1"); DATA = await r.json(); }
    catch (e) { $("busy").textContent = "تعذّر تحميل قائمة المدارس — تحقّق من الإنترنت وأعد تحميل الصفحة."; return; }
    $("busy").classList.add("hide");
    frame(); render(); startShots();
  })();
})();
