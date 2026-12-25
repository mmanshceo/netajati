// الخطة الدراسية وتحليل المحتوى ودفتر تحضير الدروس: محتوى الدروس من الخادم بعد فحص الاشتراك (plan_build)، والترتيب والتواريخ هنا
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DOCS = [
    ["term", "الخطة الدراسية", "لكل وحدة: النتاجات والمواد والاستراتيجيات والتقويم والأنشطة، مع توزيع الدروس على أسابيع الفصل", "cal"],
    ["analysis", "تحليل المحتوى", "لكل درس: المفاهيم، والحقائق، والقيم، والمهارات، والأشكال، والأنشطة وقضايا المناقشة", "layers"],
    ["prep", "دفتر تحضير الدروس", "غلاف، وتحضير كامل لكل درس: التهيئة، والشرح، ودعم التميّز، والواجب، والتأمل الذاتي", "book"]
  ];
  // استراتيجيات التدريس والتقويم المعتمدة
  const ST = ["التدريس المباشر", "حل المشكلات والاستقصاء", "التعلم في مجموعات", "التعلم من خلال النشاط", "التفكير الناقد"];
  const pad = (n) => String(n).padStart(2, "0"), iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()), at = (s) => new Date(s + "T12:00:00"), dm = (d) => d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear();
  const START = "2026-08-23", END = "2026-12-14";   // دوام الفصل الأول 2026/2027 حتى بدء الاختبارات النهائية (يعدّلها المعلم)
  const sunday = (s) => { const d = at(s); d.setDate(d.getDate() - d.getDay()); return d; };
  const weeks = (c) => Math.max(1, Math.floor((at(c.end) - sunday(c.start)) / (7 * 864e5)) + 1);
  // توزيع حصص الفصل على الدروس بحسب عدد صفحات كل درس (مع حصتين للمراجعة إن اتسع الوقت)
  function auto(ls, c) {
    const n = weeks(c) * c.w, tot = Math.max(ls.length, n > ls.length + 4 ? n - 2 : n), out = {}, pg = (l) => l.pages[1] - l.pages[0] + 1; ls.forEach((l) => (out[l.code] = 1));
    for (let k = ls.length; k < tot; k++) { const l = ls.slice().sort((a, b) => pg(b) / out[b.code] - pg(a) / out[a.code])[0]; if (out[l.code] >= 8) break; out[l.code]++; } return out;
  }
  function schedule(ls, c) { let i = 0; const s0 = sunday(c.start), o = {};
    ls.forEach((l) => { const n = c.per[l.code] || 1, a = Math.floor(i / c.w), b = Math.floor((i + n - 1) / c.w), f = new Date(s0), t = new Date(s0); f.setDate(f.getDate() + a * 7); t.setDate(t.getDate() + b * 7 + 4); i += n; if (t > at(c.end) && t - at(c.end) < 5 * 864e5) t.setTime(at(c.end).getTime());
      o[l.code] = { n, a: a + 1, b: b + 1, from: a === 0 && at(c.start) > f ? at(c.start) : f, to: t }; }); return o; }

  // ---------- الصفحة ----------
  async function page(A) {   // A: ما تحتاجه من learn.js
    const { $, G, GN, idx, ls, has, crumb, gradeChips, wire, toast, buy, jt, PR, uid } = A, KEY = "nitajati_plan_" + uid, all = ls.get(KEY, {}), S = all[G] || (all[G] = {});
    const c = Object.assign({ start: START, end: END, w: G === "11" || G === "12" ? 3 : 1, sec: "", man: false, docs: ["term", "analysis", "prep"], codes: null }, S.c || {}); S.ed = S.ed || {};
    if (!c.man || !c.per) c.per = auto(idx.lessons, c); const save = () => { S.c = c; ls.set(KEY, all); };
    const pro = has(G, "rec:sum") && has(G, "rec:det"), sel = new Set(c.codes || idx.lessons.map((l) => l.code));
    const draw = () => {
      const sc = schedule(idx.lessons, c), last = sc[idx.lessons[idx.lessons.length - 1].code].to, over = last > new Date(at(c.end).getTime() + 5 * 864e5), y = window.scrollY;
      $("ln").innerHTML = crumb("الخطة والتحليل ودفتر التحضير", GN(G) + " — " + esc(idx.subject)) + gradeChips() + `
        <div class="rec-promo">${ic("award", "lg")}<div><b>خطتك وتحليلك وتحضيرك لـ${GN(G)} جاهزة للطباعة</b><span>${pro ? "مفعّلة لك. اختر المستندات واطبع، وتستطيع تعديل أي نص قبل الطباعة." : "هدية مع باقة السجلات الثمانية (" + jt(PR.recAll) + " للصف طوال الفصل). عاين أول درس مجانًا."}</span></div></div>
        <div class="rec-list pn-docs">${DOCS.map(([k, t, d, i]) => `<label class="rec-c ${c.docs.includes(k) ? "on" : ""}"><input type="checkbox" class="pnD" value="${k}" ${c.docs.includes(k) ? "checked" : ""}><span class="rec-i">${ic(i)}</span><span class="grow"><b>${t}</b><span class="tiny">${d}</span></span></label>`).join("")}</div>
        <div class="bd-bar pn-bar"><span class="grow tiny">اضغط على أي نص في الصفحة التي تفتح لتعدّله، ويُحفظ تعديلك على هذا الجهاز.</span><button class="btn outline" id="pnV">${ic("eye", "sm")}معاينة${pro ? "" : " مجانية"}</button><button class="btn primary" id="pnP">${ic("printer", "sm")}اطبع</button></div>
        <section class="card pad"><h3 class="pl-h">${ic("cal", "sm")} وزّع الفصل</h3>
          <div class="pn-f"><label class="field"><span>بداية التدريس</span><input class="input" type="date" id="pnS" value="${c.start}"></label><label class="field"><span>آخر يوم تدريس</span><input class="input" type="date" id="pnE" value="${c.end}"></label>
            <label class="field"><span>حصصك في الأسبوع</span><select class="input" id="pnW">${[1, 2, 3, 4, 5].map((n) => `<option ${n === c.w ? "selected" : ""}>${n}</option>`).join("")}</select></label><label class="field"><span>الشعبة (اختياري)</span><input class="input" id="pnC" maxlength="20" value="${esc(c.sec)}" placeholder="أ، ب"></label></div>
          <p class="tiny ${over ? "pn-w" : ""}" id="pnN">${over ? "الدروس تنتهي بعد آخر يوم تدريس. قلّل حصص بعض الدروس، أو اضغط «وزّع تلقائيًا»." : "الدروس تنتهي في " + dm(last) + "."}</p>
          <div class="pn-ls">${idx.units.map((u) => `<div class="pn-u"><label class="check"><input type="checkbox" class="pnU" value="${u.seq}" ${idx.lessons.filter((l) => l.u === u.seq).every((l) => sel.has(l.code)) ? "checked" : ""}> <b>الوحدة ${u.seq}: ${esc(u.title)}</b></label></div>` + idx.lessons.filter((l) => l.u === u.seq).map((l) => { const x = sc[l.code];
            return `<div class="pn-l"><label class="check grow"><input type="checkbox" class="pnL" value="${l.code}" ${sel.has(l.code) ? "checked" : ""}> <span>${l.l}. ${esc(l.title)}<small>الأسبوع ${x.a === x.b ? x.a : x.a + "–" + x.b} · ${dm(x.from)} – ${dm(x.to)}</small></span></label>
              <span class="pn-st"><button type="button" data-st="${l.code}" data-d="-1" aria-label="أقل" ${x.n < 2 ? "disabled" : ""}>−</button><b class="num">${x.n}</b><button type="button" data-st="${l.code}" data-d="1" aria-label="أكثر">+</button><small>${x.n === 1 ? "حصة" : "حصص"}</small></span></div>`; }).join("")).join("")}</div>
          <button class="btn ghost sm" id="pnA" style="margin-top:8px">${ic("refresh", "sm")}وزّع تلقائيًا</button></section>`;
      wire(); window.scrollTo(0, y);
      const re = () => { save(); draw(); }, qa = (q) => [...document.querySelectorAll(q)];
      qa(".pnD").forEach((b) => (b.onchange = () => { c.docs = DOCS.map((d) => d[0]).filter((k) => qa(".pnD:checked").some((x) => x.value === k)); re(); }));
      const codes = () => { c.codes = idx.lessons.map((l) => l.code).filter((k) => sel.has(k)); if (c.codes.length === idx.lessons.length) c.codes = null; re(); };
      qa(".pnL").forEach((b) => (b.onchange = () => { b.checked ? sel.add(b.value) : sel.delete(b.value); codes(); }));
      qa(".pnU").forEach((b) => (b.onchange = () => { idx.lessons.filter((l) => l.u === +b.value).forEach((l) => (b.checked ? sel.add(l.code) : sel.delete(l.code))); codes(); }));
      qa("[data-st]").forEach((b) => (b.onclick = () => { c.man = true; c.per[b.dataset.st] = Math.min(12, Math.max(1, (c.per[b.dataset.st] || 1) + +b.dataset.d)); re(); }));
      const date = (id, k) => ($(id).onchange = (e) => { const v = e.target.value; if (!/^20\d\d-\d\d-\d\d$/.test(v)) return; const n = Object.assign({}, c, { [k]: v }); if (n.end <= n.start) { toast("آخر يوم تدريس يجب أن يكون بعد البداية", true); return draw(); } c[k] = v; if (!c.man) c.per = auto(idx.lessons, c); re(); });
      date("pnS", "start"); date("pnE", "end"); $("pnW").onchange = (e) => { c.w = +e.target.value; c.man = false; c.per = auto(idx.lessons, c); re(); };
      $("pnA").onclick = () => { c.man = false; c.per = auto(idx.lessons, c); re(); }; $("pnC").onchange = (e) => { c.sec = e.target.value.trim(); save(); };
      const go = (pv) => { if (!c.docs.length) return toast("اختر مستندًا واحدًا على الأقل", true); if (!sel.size) return toast("اختر درسًا واحدًا على الأقل", true); c.sec = $("pnC").value.trim(); save(); return print(A, c, S, idx.lessons.map((l) => l.code).filter((k) => sel.has(k)), pv, () => ls.set(KEY, all)); };
      $("pnV").onclick = () => go(true);
      $("pnP").onclick = () => { if (pro) return go(false); if (!c.docs.length || !sel.size) return toast("اختر مستندًا ودرسًا على الأقل", true); buy([G], A.recs, () => page(A)); };
    };
    draw();
  }

  // ---------- المستندات ----------
  const uls = (a) => (a && a.length ? "<ul>" + a.map((x) => `<li>${esc(x)}</li>`).join("") + "</ul>" : "");
  const isKnow = (o) => /^(تعرف|تعرّف|توضيح|بيان|ذكر|فهم|إدراك|تقدير|التعريف)/.test(o.trim());
  function skills(l) { const o = l.outcomes.filter((x) => !isKnow(x)).map((x) => x.replace(/\.$/, "")), f = (l.figs || []).join(" ");
    if (l.calc) o.push("إجراء العمليات الحسابية وتفسير الناتج"); if (/جدول/.test(f)) o.push("قراءة الجداول وتفسيرها"); if (/مقارنة/.test(f)) o.push("المقارنة والتصنيف"); if (/خريطة/.test(f)) o.push("تنظيم المعلومات في خريطة مفاهيم"); return o.slice(0, 7); }
  function strat(l) { const f = (l.figs || []).join(" ") + (l.steps || []).join(" "), a = [ST[0]]; if (l.calc || /مثال|خطوات/.test(f)) a.push(ST[1]); a.push(ST[2]); if (/خريطة|جدول/.test(f)) a.push(ST[3]); if ((l.acts || []).length) a.push(ST[4]); return a; }
  const hw = (l) => (l.check && l.check.length ? l.check[l.check.length - 1] : "حل أسئلة الدرس");
  // حقل قابل للتعديل: المفتاح ثابت لكل درس حتى يرجع تعديل المعلم في كل مرة
  const cell = (ed, k, html, tag, attr) => `<${tag || "td"} ${attr || ""} class="e" data-k="${k}" contenteditable="true" spellcheck="false">${ed[k] != null ? esc(ed[k]).replace(/\n/g, "<br>") : html}</${tag || "td"}>`;

  const head = (t, sub, r, x) => `<div class="rh"><div class="rs">${r.id.directorate ? "مديرية التربية والتعليم " + esc(r.id.directorate) + "<br>" : ""}${esc(r.id.school)}<br>المعلّم/ة: ${esc(r.id.teacher)}</div><div class="rt"><h1>${t}</h1><span>${sub || ""}</span></div><div class="rs l">المبحث: ${esc(r.subject)}<br>الصف: ${esc(x.grade)}${x.sec ? " — الشعبة: " + esc(x.sec) : ""}<br>الفصل الأول 2026/2027</div></div>`;
  const sign = (r) => `<div class="sg"><span>معلّم المبحث: ${esc(r.id.teacher)} ................</span><span>مدير المدرسة: ....................</span><span>المشرف التربوي: ....................</span></div>`;

  function termDoc(r, x, ed) {
    const out = [];
    r.units.forEach((u) => { const L = r.lessons.filter((l) => l.u === u.seq); if (!L.length) return; const a = x.sc[L[0].code], b = x.sc[L[L.length - 1].code], n = L.reduce((s, l) => s + x.sc[l.code].n, 0), k = "t" + u.seq, st = ST.filter((s) => L.some((l) => strat(l).includes(s)));
      out.push(["l", head("الخطة الدراسية", "الوحدة " + u.seq + ": " + esc(u.title), r, x) + `<div class="inf"><span>عدد الدروس: <b>${L.length}</b></span><span>عدد الحصص: <b>${n}</b></span><span>الصفحات: <b>${L[0].pages[0]}–${L[L.length - 1].pages[1]}</b></span><span>الفترة الزمنية: من <b>${dm(a.from)}</b> إلى <b>${dm(b.to)}</b></span></div>
        <table class="t"><thead><tr><th rowspan="2" style="width:31%">النتاجات</th><th rowspan="2">المواد والتجهيزات<small>مصادر التعلّم</small></th><th rowspan="2">استراتيجيات التدريس</th><th colspan="2">التقويم</th><th rowspan="2" style="width:17%">أنشطة مرافقة</th><th rowspan="2" style="width:13%">التأمل الذاتي</th></tr><tr><th>الاستراتيجية</th><th>الأداة</th></tr></thead><tbody><tr>
          ${cell(ed, k + ".o", uls(L.flatMap((l) => l.outcomes)))}${cell(ed, k + ".m", uls(["الكتاب المدرسي", "كتاب التمارين إن وُجد", "السبورة أو جهاز العرض", "أوراق عمل", "أمثلة من الحياة اليومية"]))}${cell(ed, k + ".s", uls(st))}${cell(ed, k + ".a", uls(["الملاحظة", "الورقة والقلم", "التواصل", "المعتمد على الأداء"]))}${cell(ed, k + ".d", uls(["قائمة رصد", "سلم تقدير", "سجل وصف سير التعلم", "اختبار قصير"]))}
          ${cell(ed, k + ".x", uls(["ورقة عمل لكل درس", "اختبار تشخيصي للوحدة"].concat(L.some((l) => l.calc) ? ["تدريبات حسابية إضافية"] : ["تقرير أو لوحة عن أحد دروس الوحدة"])))}${cell(ed, k + ".r", "أشعر بالرضا عن:<br><br>التحديات:<br><br>مقترحات التحسين:<br><br>")}</tr></tbody></table>
        <table class="t sm"><thead><tr><th style="width:36%">الدرس</th><th>الصفحات</th><th>عدد الحصص</th><th>الأسبوع</th><th>من</th><th>إلى</th><th style="width:22%">ملاحظات التنفيذ</th></tr></thead><tbody>${L.map((l) => { const s = x.sc[l.code]; return `<tr><td class="nm">${l.l}. ${esc(l.title)}</td><td>${l.pages[0]}–${l.pages[1]}</td><td>${s.n}</td><td>${s.a === s.b ? s.a : s.a + "–" + s.b}</td><td>${dm(s.from)}</td><td>${dm(s.to)}</td>${cell(ed, "n" + l.code, "")}</tr>`; }).join("")}</tbody></table>` + sign(r)]); });
    return out;
  }
  function analysisDoc(r, x, ed) {
    return r.lessons.map((l) => { const u = r.units.find((z) => z.seq === l.u) || {}, k = "a" + l.code;
      return ["l", head("تحليل المحتوى", "الوحدة " + l.u + ": " + esc(u.title), r, x) + `<div class="inf"><span>الدرس ${l.l}: <b>${esc(l.title)}</b></span><span>الصفحات: <b>${l.pages[0]}–${l.pages[1]}</b></span><span>عدد الحصص: <b>${x.sc[l.code].n}</b></span></div>
        <table class="t"><thead><tr><th>المفردات والمفاهيم والمصطلحات</th><th style="width:27%">الحقائق والأفكار والتعميمات</th><th>القيم والاتجاهات</th><th>المهارات</th><th>الرسومات والصور والأشكال التوضيحية</th><th style="width:19%">الأنشطة والأسئلة وقضايا المناقشة</th></tr></thead><tbody><tr>
        ${cell(ed, k + ".t", uls(l.terms))}${cell(ed, k + ".f", uls(l.facts))}${cell(ed, k + ".v", uls(l.values))}${cell(ed, k + ".s", uls(skills(l)))}${cell(ed, k + ".g", uls((l.figs || []).slice(0, 7)))}${cell(ed, k + ".q", uls((l.acts || []).slice(0, 4).concat((l.check || []).slice(0, 2))))}</tr></tbody></table>` + sign(r)]; });
  }
  function prepDoc(r, x, ed) {
    const out = [["p", `<div class="cov"><p>المملكة الأردنية الهاشمية<br>وزارة التربية والتعليم وتنمية الموارد البشرية${r.id.directorate ? "<br>مديرية التربية والتعليم " + esc(r.id.directorate) : ""}</p><h1>دفتر تحضير الدروس</h1><table><tr><td>المعلّم/ة</td><td>${esc(r.id.teacher)}</td></tr><tr><td>المدرسة</td><td>${esc(r.id.school)}</td></tr><tr><td>المبحث</td><td>${esc(r.subject)}</td></tr><tr><td>الصف</td><td>${esc(x.grade)}${x.sec ? " — " + esc(x.sec) : ""}</td></tr><tr><td>العام الدراسي</td><td>2026/2027 — الفصل الأول</td></tr></table></div>`]];
    r.lessons.forEach((l) => { const u = r.units.find((z) => z.seq === l.u) || {}, s = x.sc[l.code], k = "p" + l.code, N = s.n, gi = x.all.findIndex((z) => z.code === l.code), prev = x.all[gi - 1], st = (l.steps || []).slice(0, 16).map((t) => t.replace(/: \d+\. /, ": ").replace("مثالًا: مثال:", "مثالًا:")), per = Math.ceil(st.length / N) || 1;
      const mid = N === 1 ? uls(st) : Array.from({ length: N }, (_, i) => { const p = st.slice(i * per, i * per + per); return `<p class="h">الحصة ${i + 1}</p>` + uls(p.length ? p : ["تدريبات وتطبيقات على ما سبق", "حل أسئلة الدرس ومناقشتها"]); }).join("");
      out.push(["p", head("خطة درس", "الوحدة " + l.u + ": " + esc(u.title), r, x) + `<div class="inf"><span>الدرس ${l.l}: <b>${esc(l.title)}</b></span><span>الصفحات: <b>${l.pages[0]}–${l.pages[1]}</b></span><span>الحصص: <b>${N}</b></span><span>من <b>${dm(s.from)}</b> إلى <b>${dm(s.to)}</b></span></div>
        <table class="t kv"><tbody><tr><th>النتاجات الخاصة</th>${cell(ed, k + ".o", uls(l.outcomes))}<th>المفاهيم</th>${cell(ed, k + ".t", esc((l.terms || []).slice(0, 8).join("، ")))}</tr>
          <tr><th>التعلّم القبلي</th>${cell(ed, k + ".b", prev ? esc("درس «" + prev.title + "»") : "خبرات الطلبة اليومية")}<th>المواد والأدوات</th>${cell(ed, k + ".m", "الكتاب المدرسي، السبورة أو جهاز العرض، ورقة عمل")}</tr>
          <tr><th>التكامل الأفقي</th>${cell(ed, k + ".h", l.calc ? "الرياضيات: العمليات الحسابية والنسب" : "........................")}<th>التكامل الرأسي</th>${cell(ed, k + ".v", "........................")}</tr>
          <tr><th>استراتيجيات التدريس</th>${cell(ed, k + ".s", esc(strat(l).join("، ")))}<th>التقويم وأدواته</th>${cell(ed, k + ".a", "الملاحظة (قائمة رصد)، الورقة والقلم (اختبار قصير)، التواصل (أسئلة وأجوبة)")}</tr></tbody></table>
        <table class="t"><thead><tr><th style="width:15%">مرحلة الدرس</th><th>دور المعلّم</th><th style="width:29%">دور الطالب</th><th style="width:9%">الزمن<small>دقيقة</small></th></tr></thead><tbody>
          <tr><th>التهيئة والاندماج</th>${cell(ed, k + ".1", (l.hook ? "يطرح سؤال التهيئة: " + esc(l.hook) + "<br>" : "") + "يعرض نتاجات الدرس.")}${cell(ed, k + ".1s", uls(["يفكّر ويجيب عن سؤال التهيئة", "يربط الدرس بخبرته السابقة"]))}${cell(ed, k + ".1t", String(5 * N))}</tr>
          <tr><th>الشرح والتفسير</th>${cell(ed, k + ".2", mid)}${cell(ed, k + ".2s", uls(["يشارك في المناقشة ويدوّن المفاهيم", "يقرأ الجداول والمخططات ويفسّرها"].concat(l.calc ? ["يحلّ الأمثلة الحسابية على دفتره"] : ["يعطي أمثلة من حياته اليومية"], ["يعمل مع مجموعته ويعرض النتائج"])))}${cell(ed, k + ".2t", String(28 * N))}</tr>
          <tr><th>التوسّع ودعم التميّز</th>${cell(ed, k + ".3", (l.acts && l.acts[0] ? "<b>للمتميّزين:</b> " + esc(l.acts[0]) + "<br>" : "") + "<b>للدعم:</b> ورقة عمل بأسئلة متدرّجة مع متابعة فردية.<br><b>الخاتمة:</b> يلخّص الدرس ويسأل: " + esc((l.check || [])[0] || ""))}${cell(ed, k + ".3s", uls(["يجيب عن سؤال التفكير", "يحلّ ورقة العمل", "يلخّص ما تعلّمه"]))}${cell(ed, k + ".3t", String(12 * N))}</tr></tbody></table>
        <table class="t kv"><tbody><tr><th>الواجب البيتي</th>${cell(ed, k + ".w", esc(hw(l)), "td", 'colspan="3"')}</tr></tbody></table>
        <table class="t rf"><tbody><tr><th>التأمل الذاتي</th>${cell(ed, k + ".r1", "أشعر بالرضا عن: ")}${cell(ed, k + ".r2", "تحديات واجهتني: ")}${cell(ed, k + ".r3", "مقترحات للتحسين: ")}</tr></tbody></table>
        <table class="t sm"><thead><tr><th>اليوم والتاريخ</th><th>الشعبة</th><th>الحصة</th><th style="width:30%">النتاجات المتحققة</th><th style="width:28%">الواجب البيتي</th></tr></thead><tbody>${"<tr><td></td><td></td><td></td><td></td><td></td></tr>".repeat(3)}</tbody></table>` + sign(r)]); });
    return out;
  }

  const CSS = `@page{size:A4;margin:8mm}@page land{size:A4 landscape;margin:7mm}*{box-sizing:border-box}body{margin:0;background:#e6e8de;font-family:Tajawal,Tahoma,sans-serif;color:#141a0c;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .tb{position:sticky;top:0;z-index:9;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding:10px 16px;background:#06402a;color:#fff;font-size:15px}.tb button{background:#d6ab3c;color:#1d1a08;border:0;border-radius:10px;padding:10px 16px;font:700 15px Tajawal,Tahoma;cursor:pointer}.tb .g{background:transparent;color:#fff;border:1px solid rgba(255,255,255,.5)}.tb .lk{background:#fff3d6;color:#5a3d00;border-radius:8px;padding:6px 10px;font-weight:700}
    .pg{background:#fff;margin:14px auto;padding:8mm;box-shadow:0 10px 30px -18px rgba(0,0,0,.4);width:210mm}.pg.l{width:297mm;padding:7mm}
    @media print{body{background:#fff}.tb{display:none}.pg,.pg.l{margin:0;padding:0;box-shadow:none;width:auto;break-after:page}.pg.l{page:land}.pg:last-child{break-after:auto}}
    .rh{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;border-bottom:2.5px solid #06402a;padding-bottom:6px;margin-bottom:7px}.rs{font-size:11.5px;font-weight:600;line-height:1.7}.rs.l{text-align:left}.rt{text-align:center}.rt h1{font-size:22px;margin:0;color:#06402a}.rt span{font-size:12.5px;color:#7a5410;font-weight:700}
    .inf{display:flex;flex-wrap:wrap;gap:4px 22px;font-size:12.5px;margin:0 0 7px}table.t{border-collapse:collapse;width:100%;font-size:12px;margin-bottom:7px;line-height:1.55}.t th,.t td{border:1px solid #6e7660;padding:5px 7px;vertical-align:top;text-align:right}
    .t thead th{background:#06402a;color:#fff;text-align:center;vertical-align:middle;font-weight:700}.t thead small{display:block;font-weight:400}.t tbody th{background:#eef2ea;color:#06402a;font-weight:700;vertical-align:middle;text-align:center;width:13%}.kv td{width:37%}.rf{table-layout:fixed}.rf td{height:44px}.pi{padding:0 1px}.t.sm{font-size:11.5px}.t.sm td{text-align:center;height:22px}.t.sm td.nm{text-align:right;font-weight:600}
    ul{margin:0;padding-inline-start:15px}li{margin:0 0 2px}.h{margin:3px 0 1px;font-weight:700;color:#7a5410}.sg{display:flex;justify-content:space-around;margin-top:12px;font-weight:700;font-size:12.5px}
    .cov{min-height:262mm;display:flex;flex-direction:column;align-items:center;justify-content:space-around;text-align:center;border:3px double #06402a;padding:14mm}.cov p{font-size:17px;line-height:2;margin:0}.cov h1{font-size:46px;color:#06402a;margin:0}.cov table{border-collapse:collapse;font-size:18px;min-width:120mm}.cov td{border:1px solid #6e7660;padding:10px 16px;text-align:right}.cov td:first-child{background:#eef2ea;font-weight:700;color:#06402a}
    @media screen{.e{cursor:text}.e:hover{background:#fffbe9}.e:focus{outline:2px solid #d6ab3c;background:#fffbe9}}`;
  const LOCK = `@media print{body *{display:none!important}body:after{content:'نسخة معاينة — الطباعة للمشتركين';display:block;font:700 22px sans-serif;text-align:center;margin-top:40mm}}.lockwm{position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:50}.lockwm span{font:800 70px sans-serif;color:rgba(168,119,31,.2);transform:rotate(-26deg)}`;

  // كل مستند في صفحة واحدة بأكبر خط يتسع، ولا ينزل عن حد مقروء
  function fitAll(d) { const mm = 96 / 25.4; d.querySelectorAll(".pg").forEach((pg) => { const pi = pg.querySelector(".pi"), land = pg.classList.contains("l"), max = (land ? 194 : 279) * mm * 0.97, padY = 2 * (land ? 7 : 8) * mm;
    for (let z = 1; z >= 0.62; z -= 0.02) { pi.style.zoom = z.toFixed(2); if (pg.getBoundingClientRect().height - padY <= max) break; } }); }
  async function print(A, c, S, codes, pv, persist) {
    const { G, GN, idx, toast } = A, w = window.open("", "_blank"); if (!w) { toast("اسمح للمتصفح بفتح نافذة جديدة للطباعة", true); return false; }
    w.document.write('<p dir="rtl" style="font:16px Tahoma,sans-serif;padding:30px">جارٍ التجهيز…</p>');
    const x = { sc: schedule(idx.lessons, c), sec: c.sec, grade: GN(G).replace("الصف ", ""), all: idx.lessons }, pages = []; let locked = false;
    try { for (const k of c.docs) { const r = await U.rpcFetch("plan_build", { p_grade: G, p_kind: k, p_codes: codes }); if (!r || !r.ok) throw new Error((r && r.error) || "تعذّر التجهيز"); locked = locked || r.locked; pages.push(...(k === "term" ? termDoc : k === "analysis" ? analysisDoc : prepDoc)(r, x, S.ed)); } }
    catch (e) { w.close(); toast(e.message, true); return false; }
    const lk = locked ? "معاينة أول درس — باقي الدروس والطباعة لمشتركي السجلات" : "";
    w.document.open(); w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>الخطة والتحليل والتحضير — ${esc(GN(G))}</title><link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet"><style>${CSS}${locked ? LOCK : ""}</style></head><body>
      <div class="tb"><span>${pages.length} ${pages.length > 2 && pages.length < 11 ? "صفحات" : "صفحة"} · اضغط على أي نص لتعدّله</span>${lk ? `<span class="lk">${lk}</span>` : `<span><button class="g" id="rst">أرجع النص الأصلي</button> <button id="prt">طباعة / حفظ PDF</button></span>`}</div>${locked ? '<div class="lockwm"><span>نسخة معاينة</span></div>' : ""}${pages.map(([o, h]) => `<section class="pg ${o === "l" ? "l" : ""}"><div class="pi">${h}</div></section>`).join("")}</body></html>`); w.document.close();
    const d = w.document, fit = () => fitAll(d); fit(); try { d.fonts.ready.then(fit); } catch (e) {}
    d.querySelectorAll(".e").forEach((el) => { const t0 = el.innerText; el.onpaste = (e) => { e.preventDefault(); d.execCommand("insertText", false, (e.clipboardData || w.clipboardData).getData("text/plain")); }; el.onblur = () => { const t = el.innerText.replace(/\n{3,}/g, "\n\n").trim(); if (t !== t0.trim()) { S.ed[el.dataset.k] = t.slice(0, 3000); persist(); fit(); } }; });
    if (!locked) { const p = () => { if (d.activeElement) d.activeElement.blur(); fit(); w.focus(); w.print(); }; d.getElementById("prt").onclick = p;
      d.getElementById("rst").onclick = () => { if (!w.confirm("نحذف كل تعديلاتك ونرجع النص الأصلي؟")) return; S.ed = {}; persist(); w.close(); toast("رجع النص الأصلي"); }; if (!pv) setTimeout(p, 900); }
    return !locked;
  }
  window.LearnPlan = { page, DOCS, auto, schedule };
})();
